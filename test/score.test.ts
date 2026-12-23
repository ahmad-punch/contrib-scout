import { describe, expect, it } from "vitest";
import { toPrPolicy } from "../src/checks/pr-policy.ts";
import { buildVerdict, scoreBreakdown, speedFactor, totalScore } from "../src/score.ts";
import type { AiPolicy, MergeStats, RecordedPolicy, RecordedPolicyStatus } from "../src/types.ts";
import { repoResponse } from "./helpers.ts";

const busy: MergeStats = {
  sampleSize: 100,
  forkPrs: 60,
  forkShare: 0.6,
  botPrs: 5,
  medianHoursToMerge: 12,
  distinctForkAuthors: 30,
  forkMergedLast60Days: 25,
  firstTimeForkAuthors: 12,
  returningForkAuthors: 18,
};

const neutral: AiPolicy = { stance: "neutral", evidence: [], filesFound: [], gates: [] };

describe("speedFactor", () => {
  it("is 1 within a day, 0 at a month and in between otherwise", () => {
    expect(speedFactor(5)).toBe(1);
    expect(speedFactor(30 * 24)).toBe(0);
    expect(speedFactor(null)).toBe(0);
    const week = speedFactor(7 * 24);
    expect(week).toBeGreaterThan(0.3);
    expect(week).toBeLessThan(0.7);
  });
});

describe("scoring", () => {
  it("gives a busy, open repo the full 100", () => {
    const pr = toPrPolicy(repoResponse());
    expect(totalScore(pr, scoreBreakdown(busy, neutral))).toBe(100);
  });

  it("subtracts for an AI ban and gates", () => {
    const ai: AiPolicy = {
      ...neutral,
      stance: "ban",
      gates: [{ kind: "assignment", evidence: { file: "CONTRIBUTING.md", text: "x" } }],
    };
    const breakdown = scoreBreakdown(busy, ai);
    expect(breakdown.aiPolicy).toBe(0);
    expect(breakdown.gates).toBe(6);
    expect(totalScore(toPrPolicy(repoResponse()), breakdown)).toBe(86);
  });

  it("scores 0 and blocks when PRs are limited to collaborators", () => {
    const pr = toPrPolicy(repoResponse({ pull_request_creation_policy: "collaborators_only" }));
    expect(pr.externalPrsAllowed).toBe(false);
    expect(totalScore(pr, scoreBreakdown(busy, neutral))).toBe(0);
    expect(buildVerdict(pr, busy, neutral, 0)).toEqual({
      level: "blocked",
      summary:
        "Blocked: pull requests are limited to collaborators (collaborators_only). Open an issue instead.",
    });
  });

  it("blocks archived repos and points to forks", () => {
    const pr = toPrPolicy(repoResponse({ archived: true }));
    expect(buildVerdict(pr, busy, neutral, 0).summary).toMatch(/archived.*active fork/);
  });

  it("adds AI and gate advice to the verdict", () => {
    const ai: AiPolicy = { ...neutral, stance: "disclose-required" };
    const verdict = buildVerdict(toPrPolicy(repoResponse()), busy, ai, 93);
    expect(verdict.summary).toBe(
      "Open: 60% outsider merges, median 12 hours. Disclose AI use in PR body.",
    );
  });
});

describe("scoring with a recorded policy", () => {
  const open = toPrPolicy(repoResponse());
  const found = (overrides: Partial<RecordedPolicy>): RecordedPolicyStatus => ({
    status: "found",
    scope: "repo",
    disagreement: null,
    entry: {
      project: "Widget",
      repo: "acme/widget",
      stance: "neutral",
      agentsAllowed: "unknown",
      disclosureFormat: "none",
      coAuthorTrailerForAi: "unspecified",
      gates: [],
      prCreationPolicy: null,
      quote: "q",
      quoteKind: "verbatim",
      sourceUrl: "https://example.com",
      lastVerified: "2026-12-01",
      ...overrides,
    },
  });

  it("uses the recorded stance over the file guess", () => {
    const recorded = found({ stance: "disclose-required" });
    expect(scoreBreakdown(busy, neutral, recorded).aiPolicy).toBe(7);
  });

  it("keeps the file guess when the entry only says no policy was found", () => {
    const guessed: AiPolicy = { ...neutral, stance: "disclose-required" };
    const recorded = found({ stance: "no-policy" });
    expect(scoreBreakdown(busy, guessed, recorded).aiPolicy).toBe(7);
  });

  it("caps a recorded ban below the Open band", () => {
    const recorded = found({ stance: "ban" });
    const breakdown = scoreBreakdown(busy, neutral, recorded);
    expect(breakdown.aiPolicy).toBe(0);
    const score = totalScore(open, breakdown, recorded);
    expect(score).toBe(69);
    expect(buildVerdict(open, busy, neutral, score, recorded)).toEqual({
      level: "worth-a-try",
      summary: "Worth a try: 60% outsider merges, median 12 hours. Do not submit AI-assisted work.",
    });
  });

  it("counts a recorded blocking gate as Blocked with a score of 0", () => {
    const recorded = found({ gates: ["external PRs paused; trusted contributors only"] });
    const score = totalScore(open, scoreBreakdown(busy, neutral, recorded), recorded);
    expect(score).toBe(0);
    const verdict = buildVerdict(open, busy, neutral, score, recorded);
    expect(verdict.level).toBe("blocked");
    expect(verdict.summary).toContain("external PRs paused");
    expect(verdict.summary).toContain("verified 2026-12-01");
  });

  it("charges for recorded process gates without double counting detected ones", () => {
    const recorded = found({ gates: ["assigned to a maintainer-approved issue"] });
    expect(scoreBreakdown(busy, neutral, recorded).gates).toBe(6);
    const detected: AiPolicy = {
      ...neutral,
      gates: [{ kind: "assignment", evidence: { file: "CONTRIBUTING.md", text: "x" } }],
    };
    expect(scoreBreakdown(busy, detected, recorded).gates).toBe(6);
  });

  it("lets the live GitHub setting win over a recorded collaborators_only", () => {
    const recorded = found({ prCreationPolicy: "collaborators_only" });
    expect(totalScore(open, scoreBreakdown(busy, neutral, recorded), recorded)).toBe(100);
  });
});
