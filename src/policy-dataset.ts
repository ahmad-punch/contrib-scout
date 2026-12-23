import type { ResponseCache } from "./cache.ts";
import type { FetchLike } from "./github.ts";
import type { RecordedPolicy, RecordedStance, RepoRef } from "./types.ts";

export const POLICY_DATASET_URL =
  "https://raw.githubusercontent.com/ahmad-punch/awesome-ai-contribution-policies/main/policies.json";

/** The dataset changes a few times a week at most, so it is cached longer than GitHub data. */
export const POLICY_DATASET_TTL_HOURS = 24;

const STANCES: ReadonlySet<string> = new Set<RecordedStance>([
  "ban",
  "restricted",
  "disclose-required",
  "disclose-encouraged",
  "neutral",
  "encouraged",
  "no-policy",
]);

export type PolicyDataset =
  | { status: "ok"; entries: RecordedPolicy[] }
  | { status: "unavailable"; reason: string };

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

/** Keeps entries that have the fields the scorecard needs and drops anything else. */
function toEntry(raw: unknown): RecordedPolicy | null {
  if (typeof raw !== "object" || raw === null) return null;
  const e = raw as Record<string, unknown>;
  const stance = str(e.stance);
  if (!str(e.repo) || !STANCES.has(stance)) return null;
  return {
    project: str(e.project, str(e.repo)),
    repo: str(e.repo),
    stance: stance as RecordedStance,
    agentsAllowed: str(e.agents_allowed, "unknown"),
    disclosureFormat: str(e.disclosure_format, "none"),
    coAuthorTrailerForAi: str(e.co_author_trailer_for_ai, "unspecified"),
    gates: Array.isArray(e.gates)
      ? e.gates.filter((gate): gate is string => typeof gate === "string")
      : [],
    prCreationPolicy: typeof e.pr_creation_policy === "string" ? e.pr_creation_policy : null,
    quote: str(e.quote),
    quoteKind: str(e.quote_kind, "summary"),
    sourceUrl: str(e.source_url),
    lastVerified: str(e.last_verified),
  };
}

export function parseDataset(payload: unknown): RecordedPolicy[] | null {
  if (!Array.isArray(payload)) return null;
  return payload.map(toEntry).filter((entry): entry is RecordedPolicy => entry !== null);
}

/**
 * Loads the dataset over HTTPS, through the same injected fetch and on-disk cache as the
 * GitHub calls. No token is sent: the file is public and the cache key has no token in it.
 * Any failure becomes an `unavailable` result so a scout run never fails because of it.
 */
export async function loadPolicyDataset(
  fetchImpl: FetchLike,
  cache: ResponseCache | null,
  url: string = POLICY_DATASET_URL,
): Promise<PolicyDataset> {
  const key = `policy-dataset\n${url}`;
  const hit = await cache?.get(key);
  const cached = hit === undefined ? null : parseDataset(hit);
  if (cached) return { status: "ok", entries: cached };
  try {
    const response = await fetchImpl(url, {
      headers: { accept: "application/json", "user-agent": "contrib-scout" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload: unknown = await response.json();
    const entries = parseDataset(payload);
    if (!entries) throw new Error("unexpected format");
    await cache?.set(key, payload);
    return { status: "ok", entries };
  } catch (error) {
    return {
      status: "unavailable",
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Same rule as the dataset's own `getPolicy`: match `owner/repo` case-insensitively, then fall
 * back to an organisation-wide entry keyed by `owner` alone.
 */
export function findRecordedPolicy(
  entries: RecordedPolicy[],
  repo: RepoRef,
): { entry: RecordedPolicy; scope: "repo" | "org" } | null {
  const byKey = new Map(entries.map((entry) => [entry.repo.toLowerCase(), entry]));
  const exact = byKey.get(`${repo.owner}/${repo.name}`.toLowerCase());
  if (exact) return { entry: exact, scope: "repo" };
  const org = byKey.get(repo.owner.toLowerCase());
  return org ? { entry: org, scope: "org" } : null;
}
