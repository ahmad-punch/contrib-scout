import { findRecordedPolicy, type PolicyDataset } from "../policy-dataset.ts";
import type {
  AiPolicy,
  AiStance,
  PrPolicy,
  RecordedPolicy,
  RecordedPolicyStatus,
  RecordedStance,
  RepoRef,
} from "../types.ts";

/** File-based stances that count as agreeing with each recorded stance. */
const AGREES_WITH: Record<RecordedStance, readonly AiStance[]> = {
  ban: ["ban"],
  restricted: ["ban", "disclose-required"],
  "disclose-required": ["disclose-required"],
  "disclose-encouraged": ["disclose-encouraged"],
  neutral: ["neutral", "unknown"],
  encouraged: ["neutral", "unknown"],
  "no-policy": ["neutral", "unknown"],
};

/** Recorded gates that mean an outsider's PR will not be looked at, whatever the AI rules say. */
const BLOCKING_GATE =
  /\b(?:limited to collaborators|collaborators only|external PRs (?:are )?(?:paused|not accepted|closed)|not accepting (?:external|outside))\b/i;

export function resolveRecordedPolicy(
  dataset: PolicyDataset | null,
  repo: RepoRef,
  ai: AiPolicy,
): RecordedPolicyStatus {
  if (!dataset) return { status: "skipped" };
  if (dataset.status === "unavailable") return { status: "unavailable", reason: dataset.reason };
  const match = findRecordedPolicy(dataset.entries, repo);
  if (!match) return { status: "not-listed" };
  return {
    status: "found",
    scope: match.scope,
    entry: match.entry,
    disagreement: describeDisagreement(match.entry, ai),
  };
}

function describeDisagreement(entry: RecordedPolicy, ai: AiPolicy): string | null {
  const parts: string[] = [];
  if (!AGREES_WITH[entry.stance].includes(ai.stance)) {
    parts.push(
      `the files read suggest "${ai.stance}" but the recorded entry says "${entry.stance}"`,
    );
  }
  if (entry.gates.length === 0 && ai.gates.length > 0) {
    parts.push(`the files suggest gates the recorded entry does not list`);
  }
  return parts.length > 0
    ? `${parts.join("; ")}. Check the source link before relying on either.`
    : null;
}

/** The recorded entry that applies to scoring, or null. */
export function recordedEntry(recorded: RecordedPolicyStatus | undefined): RecordedPolicy | null {
  return recorded?.status === "found" ? recorded.entry : null;
}

/** Why the recorded entry says an outsider PR cannot be opened or will be ignored, if it does. */
export function recordedBlockReason(entry: RecordedPolicy | null, pr: PrPolicy): string | null {
  if (!entry) return null;
  const gate = entry.gates.find((text) => BLOCKING_GATE.test(text));
  if (gate) return `its recorded policy says "${gate}" (verified ${entry.lastVerified})`;
  // The live GitHub setting wins over the dataset whenever the API reports one.
  if (entry.prCreationPolicy === "collaborators_only" && pr.creationPolicy === null) {
    return `its recorded policy limits pull requests to collaborators (verified ${entry.lastVerified})`;
  }
  return null;
}

/** Recorded gates that are process hurdles, not outright blocks. */
export function recordedHurdles(entry: RecordedPolicy | null): number {
  return entry ? entry.gates.filter((text) => !BLOCKING_GATE.test(text)).length : 0;
}
