import { formatDuration, levelLabel, WEIGHTS } from "../score.ts";
import type { AiStance, GateKind, IssueHealth, Report } from "../types.ts";

/** Plain-language fragments shared by the text, markdown and compare renderers. */

export function describePrPolicy(report: Report): string {
  const { creationPolicy, externalPrsAllowed, pullRequestsEnabled } = report.prPolicy;
  if (!pullRequestsEnabled) return "pull requests disabled";
  const value = creationPolicy ?? "not reported";
  return externalPrsAllowed ? `${value} (anyone can open PRs)` : `${value} (outsiders blocked)`;
}

export function describeStatus(report: Report): string {
  const { archived, disabled, isFork } = report.prPolicy;
  if (archived) return "archived (read-only)";
  if (disabled) return "disabled";
  return isFork ? "active (this repo is itself a fork)" : "active";
}

const STANCE_TEXT: Record<AiStance, string> = {
  ban: "ban (AI-assisted contributions not accepted)",
  "disclose-required": "disclose-required (state AI use in the PR)",
  "disclose-encouraged": "disclose-encouraged",
  neutral: "neutral (no AI rules found)",
  unknown: "unknown (no policy files found)",
};

export function describeStance(stance: AiStance): string {
  return STANCE_TEXT[stance];
}

const GATE_TEXT: Record<GateKind, string> = {
  assignment: "assignment required",
  "prior-approval": "prior approval",
  "ready-label": "ready-for-work label",
  vouch: "vouching",
  "linked-issue": "issue first",
};

export function describeGate(kind: GateKind): string {
  return GATE_TEXT[kind];
}

export function describeGates(report: Report): string {
  const { gates } = report.aiPolicy;
  return gates.length === 0 ? "none detected" : gates.map((g) => describeGate(g.kind)).join(", ");
}

export function describeOutsiderShare(report: Report): string {
  const { forkPrs, sampleSize, forkShare } = report.merges;
  if (sampleSize === 0) return "no merged PRs found";
  return `${Math.round(forkShare * 100)}% (${forkPrs} of last ${sampleSize} merged PRs came from forks)`;
}

export function describeMedian(report: Report): string {
  const { medianHoursToMerge } = report.merges;
  return medianHoursToMerge === null ? "n/a" : formatDuration(medianHoursToMerge);
}

export function describeFirstTimers(report: Report): string {
  const { forkPrs, firstTimeForkAuthors, returningForkAuthors } = report.merges;
  if (forkPrs === 0) return "n/a (no fork PRs merged)";
  if (firstTimeForkAuthors === null || returningForkAuthors === null) {
    return "unavailable (the GitHub search for earlier merges failed)";
  }
  return `${firstTimeForkAuthors} first-time, ${returningForkAuthors} returning (${firstTimeForkAuthors} of ${forkPrs} fork PRs were the author's first merge here)`;
}

export function describeIssues(issues: IssueHealth | null): string {
  if (!issues) return "skipped (--no-issues)";
  if (issues.labels.length === 0) return "no good-first-issue or help-wanted labels";
  if (issues.totalOpen === 0) return `none open (${issues.labels.join(", ")})`;
  return `${issues.totalOpen} open; ${issues.taken} of ${issues.sampled} checked already taken`;
}

export function freeIssues(issues: IssueHealth | null): string {
  if (!issues) return "-";
  return `${issues.sampled - issues.taken}/${issues.sampled}`;
}

export function describeBreakdown(report: Report): string {
  const b = report.breakdown;
  return [
    `outsider share ${b.outsiderShare}/${WEIGHTS.outsiderShare}`,
    `merge speed ${b.mergeSpeed}/${WEIGHTS.mergeSpeed}`,
    `recent activity ${b.recentActivity}/${WEIGHTS.recentActivity}`,
    `author diversity ${b.authorDiversity}/${WEIGHTS.authorDiversity}`,
    `AI policy ${b.aiPolicy}/${WEIGHTS.aiPolicy}`,
    `gates ${b.gates}/${WEIGHTS.gates}`,
  ].join(", ");
}

export function describeLevel(report: Report): string {
  return levelLabel(report.verdict.level);
}

/**
 * The recorded-policy section as plain lines: a headline, then details. An empty array means the
 * dataset was switched off with --no-policy-dataset.
 */
export function describeRecordedPolicy(report: Report): string[] {
  const recorded = report.recordedPolicy;
  switch (recorded.status) {
    case "skipped":
      return [];
    case "unavailable":
      return [
        `unavailable (${recorded.reason}); showing the file-based guess only. Retry later or use --no-policy-dataset`,
      ];
    case "not-listed":
      return ["not in the dataset; showing the file-based guess only"];
    case "found": {
      const { entry, scope, disagreement } = recorded;
      const where = scope === "org" ? `organisation-wide entry for ${entry.repo}, ` : "";
      const lines = [`${entry.stance} (${where}last verified ${entry.lastVerified})`];
      lines.push(
        `disclosure: ${entry.disclosureFormat}; AI co-author trailer: ${entry.coAuthorTrailerForAi}; agents allowed: ${entry.agentsAllowed}`,
      );
      lines.push(`gates: ${entry.gates.length > 0 ? entry.gates.join("; ") : "none recorded"}`);
      lines.push(`"${entry.quote}" (${entry.quoteKind})`);
      lines.push(`source: ${entry.sourceUrl}`);
      if (disagreement) lines.push(`DISAGREES with the file scan: ${disagreement}`);
      return lines;
    }
  }
}
