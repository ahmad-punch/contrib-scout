import { describe, expect, it } from "vitest";
import { resolveRecordedPolicy } from "../src/checks/recorded-policy.ts";
import {
  findRecordedPolicy,
  loadPolicyDataset,
  POLICY_DATASET_URL,
  parseDataset,
} from "../src/policy-dataset.ts";
import type { AiPolicy } from "../src/types.ts";
import { datasetEntry, fakeGitHub, json } from "./helpers.ts";

const guess: AiPolicy = { stance: "neutral", evidence: [], filesFound: [], gates: [] };

function entries(...raw: Record<string, unknown>[]) {
  return parseDataset(raw) ?? [];
}

describe("parseDataset", () => {
  it("maps entries and drops malformed ones", () => {
    const parsed = parseDataset([
      datasetEntry({ gates: ["issue first"], pr_creation_policy: "all" }),
      datasetEntry({ repo: "bad/stance", stance: "whatever" }),
      "nonsense",
    ]);
    expect(parsed).toHaveLength(1);
    expect(parsed?.[0]).toMatchObject({
      repo: "acme/widget",
      gates: ["issue first"],
      prCreationPolicy: "all",
      lastVerified: "2026-12-01",
    });
  });

  it("rejects a payload that is not an array", () => {
    expect(parseDataset({ message: "Not Found" })).toBeNull();
  });
});

describe("findRecordedPolicy", () => {
  const list = entries(
    datasetEntry({ repo: "Acme/Widget" }),
    datasetEntry({ repo: "kubeflow", project: "Kubeflow" }),
  );

  it("matches owner/repo case-insensitively", () => {
    const hit = findRecordedPolicy(list, { owner: "acme", name: "WIDGET" });
    expect(hit?.scope).toBe("repo");
  });

  it("falls back to an organisation-wide entry", () => {
    const hit = findRecordedPolicy(list, { owner: "kubeflow", name: "pipelines" });
    expect(hit?.scope).toBe("org");
    expect(hit?.entry.project).toBe("Kubeflow");
  });

  it("returns null for an unlisted repo", () => {
    expect(findRecordedPolicy(list, { owner: "other", name: "thing" })).toBeNull();
  });
});

describe("loadPolicyDataset", () => {
  it("sends no credentials and stores the payload in the cache", async () => {
    const seen: RequestInit[] = [];
    const store = new Map<string, unknown>();
    const cache = {
      get: async (key: string) => store.get(key),
      set: async (key: string, value: unknown) => void store.set(key, value),
    };
    const fetch = async (_url: string, init?: RequestInit) => {
      seen.push(init ?? {});
      return json([datasetEntry()]);
    };
    const first = await loadPolicyDataset(fetch, cache);
    expect(first.status).toBe("ok");
    expect(JSON.stringify(seen[0]?.headers)).not.toMatch(/authorization/i);

    const second = await loadPolicyDataset(async () => json({}, 500), cache);
    expect(second.status).toBe("ok");
    expect(store.size).toBe(1);
  });

  it("reports unavailable on HTTP errors, bad payloads and network failures", async () => {
    const notFound = await loadPolicyDataset(async () => json({}, 404), null);
    expect(notFound).toEqual({ status: "unavailable", reason: "HTTP 404" });
    const bad = await loadPolicyDataset(async () => json({ nope: true }), null);
    expect(bad.status).toBe("unavailable");
    const offline = await loadPolicyDataset(async () => {
      throw new Error("getaddrinfo ENOTFOUND");
    }, null);
    expect(offline).toEqual({ status: "unavailable", reason: "getaddrinfo ENOTFOUND" });
  });

  it("uses the public raw URL by default", async () => {
    const fetch = fakeGitHub({ dataset: [datasetEntry()] });
    await loadPolicyDataset(fetch, null);
    expect(fetch.calls).toEqual(["GET policy-dataset"]);
    expect(POLICY_DATASET_URL).toMatch(/^https:\/\/raw\.githubusercontent\.com\//);
  });
});

describe("resolveRecordedPolicy", () => {
  const repo = { owner: "acme", name: "widget" };
  const dataset = (...raw: Record<string, unknown>[]) => ({
    status: "ok" as const,
    entries: entries(...raw),
  });

  it("is skipped when no dataset was requested", () => {
    expect(resolveRecordedPolicy(null, repo, guess)).toEqual({ status: "skipped" });
  });

  it("flags a disagreement between the files and the recorded stance", () => {
    const result = resolveRecordedPolicy(dataset(datasetEntry({ stance: "ban" })), repo, guess);
    expect(result).toMatchObject({ status: "found", scope: "repo" });
    expect(result.status === "found" && result.disagreement).toContain(
      'suggest "neutral" but the recorded entry says "ban"',
    );
  });

  it("reports no disagreement when they match", () => {
    const result = resolveRecordedPolicy(dataset(datasetEntry()), repo, guess);
    expect(result.status === "found" && result.disagreement).toBeNull();
  });
});
