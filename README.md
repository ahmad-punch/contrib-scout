# contrib-scout

Should I open a PR here? A one-command scorecard for any GitHub repo before you spend a weekend on a contribution.

[![CI](https://github.com/ahmad-punch/contrib-scout/actions/workflows/ci.yml/badge.svg)](https://github.com/ahmad-punch/contrib-scout/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](package.json)

## Demo

Real output, captured on 2026-12-23:

```console
$ contrib-scout nestjs/nest
nestjs/nest  https://github.com/nestjs/nest
Score 97/100  Open: 46% outsider merges, median 11.9 hours.

PR policy         all (anyone can open PRs)
Repo status       active
AI policy         neutral (no AI rules found)
                  read: CONTRIBUTING.md, .github/PULL_REQUEST_TEMPLATE.md
Recorded policy   no-policy (last verified 2026-10-21)
                  disclosure: none; AI co-author trailer: unspecified; agents allowed: unknown
                  gates: none recorded
                  "No AI contribution policy found in CONTRIBUTING, AGENTS.md or the PR template." (summary)
                  source: https://github.com/nestjs/nest
Gates             none detected
Outsider merges   46% (46 of last 100 merged PRs came from forks)
                  median 11.9 hours to merge, 24 distinct authors, 46 merged in the last 60 days
                  authors: 15 first-time, 9 returning (15 of 46 fork PRs were the author's first merge here)
                  51 bot PRs excluded
Starter issues    none open (good first issue 👍, type: help wanted :slightly_smiling_face:)
Score breakdown   outsider share 36.8/40, merge speed 15/15, recent activity 15/15, author diversity 10/10, AI policy 10/10, gates 10/10
```

```console
$ contrib-scout godotengine/godot
godotengine/godot  https://github.com/godotengine/godot
Score 69/100  Worth a try: 100% outsider merges, median 25.2 days. Do not submit AI-assisted work. Recorded gate: contributors with 3 or fewer merged PRs need permission for features and refactors.

PR policy         all (anyone can open PRs)
Repo status       active
AI policy         disclose-required (state AI use in the PR)
                  "If for some reason you end up submitting a pull request anyway, even though it is against Godot's policies, you must start your pull request or issue title with '🤖', and you must disclose that it was written by AI." (CONTRIBUTING.md)
                  read: CONTRIBUTING.md, .github/PULL_REQUEST_TEMPLATE.md
Recorded policy   ban (last verified 2026-10-21)
                  disclosure: PR description; AI co-author trailer: unspecified; agents allowed: no
                  gates: contributors with 3 or fewer merged PRs need permission for features and refactors
                  "No agents or vibe coding; AI limited to menial tasks and must be disclosed in the PR; no AI-written text in human communication." (summary)
                  source: https://godotengine.org/article/contribution-policy-2026/
                  DISAGREES with the file scan: the files read suggest "disclose-required" but the recorded entry says "ban". Check the source link before relying on either.
Gates             none detected
Outsider merges   100% (100 of last 100 merged PRs came from forks)
                  median 25.2 days to merge, 59 distinct authors, 94 merged in the last 60 days
                  authors: 8 first-time, 51 returning (8 of 100 fork PRs were the author's first merge here)
Starter issues    no good-first-issue or help-wanted labels
Score breakdown   outsider share 40/40, merge speed 0.8/15, recent activity 15/15, author diversity 10/10, AI policy 0/10, gates 6/10
```

```console
$ contrib-scout documenso/documenso
documenso/documenso  https://github.com/documenso/documenso
Score 0/100  Blocked: its recorded policy says "external PRs paused; trusted contributors only" (verified 2026-12-16). Open an issue instead.

PR policy         all (anyone can open PRs)
Repo status       active
AI policy         neutral (no AI rules found)
                  "AI-Assisted Development with OpenCode" (CONTRIBUTING.md)
                  "We use OpenCode for AI-assisted development." (CONTRIBUTING.md)
                  read: CONTRIBUTING.md, AGENTS.md, .github/PULL_REQUEST_TEMPLATE.md
Recorded policy   neutral (last verified 2026-12-16)
                  disclosure: none; AI co-author trailer: unspecified; agents allowed: unknown
                  gates: external PRs paused; trusted contributors only
                  "Contributors who submit AI-generated code without proper review will be blocked from the repository. External PRs are also paused." (summary)
                  source: https://github.com/documenso/documenso/blob/main/CONTRIBUTING.md
Gates             none detected
Outsider merges   14% (14 of last 100 merged PRs came from forks)
                  median 17.7 days to merge, 11 distinct authors, 7 merged in the last 60 days
                  authors: 9 first-time, 2 returning (9 of 14 fork PRs were the author's first merge here)
                  2 bot PRs excluded
Starter issues    none open (good first issue)
Score breakdown   outsider share 11.2/40, merge speed 2.3/15, recent activity 10.5/15, author diversity 7.3/10, AI policy 10/10, gates 10/10
```

Godot's own files only mention disclosure, but the recorded entry says AI-assisted code is banned,
so the scorecard shows both, says they disagree, and scores the recorded stance. Documenso's
repository setting still allows PRs, but its recorded policy says external PRs are paused, so the
repo is `Blocked`.

Compare several repos at once:

```console
$ contrib-scout nestjs/nest honojs/hono
Repo         Score  Verdict  PR policy           AI policy  Gates          Outsider %  Median merge  Fork PRs 60d  Free starter issues
nestjs/nest  96     Open     all                 neutral    none detected  46%         10.6 hours    46            0/0
honojs/hono  0      Blocked  collaborators_only  neutral    none detected  39%         25.1 days     37            0/0

nestjs/nest: Open: 46% outsider merges, median 10.6 hours.
honojs/hono: Blocked: pull requests are limited to collaborators (collaborators_only). Open an issue instead.
```

## Why

Choosing where to contribute is mostly guesswork. A repo can look welcoming and still
block outside PRs, quietly require you to be assigned first, ban AI-assisted code, or
take a month to merge anything from a fork. All of that is discoverable from the GitHub
API and a few markdown files, so contrib-scout reads them and gives you one number and
one sentence of advice.

## Install

Requires Node 20 or newer and a GitHub token (any token works, no scopes needed).

```sh
git clone https://github.com/ahmad-punch/contrib-scout.git
cd contrib-scout
pnpm install
pnpm build
node dist/cli.js nestjs/nest
```

To put `contrib-scout` on your PATH, run `pnpm link --global` from the repo.

The token is read from, in order: `--token`, `GITHUB_TOKEN`, `GH_TOKEN`, then `gh auth token`.
If you use the GitHub CLI and are logged in, there is nothing to configure.

## Usage

```text
contrib-scout <repos...> [options]

  <repos...>        owner/repo or a GitHub URL; pass several to get a comparison table
  --json            print the full report as JSON
  --markdown        print a markdown table to paste into an issue or notes
  --no-issues       skip the good-first-issue check (fewer API calls)
  --no-policy-dataset  skip the recorded AI-policy lookup (no request to raw.githubusercontent.com)
  --token <token>   GitHub token
  --cache-ttl <h>   reuse cached GitHub responses for this many hours (default 6)
  --no-cache        always call the GitHub API and leave the cache untouched
  --no-color        disable coloured output
```

Exit codes: `0` success, `1` a repo could not be scouted (not found, auth, rate limit), `2` bad arguments.

## How it works

Each repo costs one REST call and four GraphQL queries (two with `--no-issues`), plus one
search query per 25 distinct fork authors for the first-time contributor split. On a repeat run
within the cache TTL it costs nothing.

1. **PR policy.** `GET /repos/{owner}/{repo}` gives `pull_request_creation_policy`, `archived`
   and `disabled`. If outsiders cannot open PRs, the score is 0 and the verdict is `Blocked`.
2. **AI policy.** One GraphQL query fetches `AI_POLICY.md`, `CONTRIBUTING.md`, `AGENTS.md` and the
   PR template from the root, `.github/` and `docs/`. Sentences that mention AI tooling are
   classified as `ban`, `disclose-required`, `disclose-encouraged` or `neutral` (`unknown` when no
   files exist), and the matching sentences are printed as evidence. The same text is scanned for
   gates: assignment required, prior approval, ready-for-work labels, vouching and issue-first rules.
3. **Outsider merge rate.** The last 100 merged PRs, using `isCrossRepository` to find fork PRs.
   Bots (GitHub Apps, `[bot]`, `-bot`, dependabot, renovate) are excluded from the outsider count.
   Reports share of fork PRs, median hours from open to merge, distinct fork authors and fork
   merges in the last 60 days.
   Fork authors are then split into first-time and returning contributors. GitHub reports
   `authorAssociation` as of query time, so every merged author already reads `CONTRIBUTOR` and
   the field cannot tell them apart. Instead, one GraphQL query with an aliased
   `search(query: "repo:... is:pr is:merged author:... merged:<...")` per author counts their
   merged PRs from before their earliest merge in the sample (about 1 rate-limit point per 25
   authors). Zero means a first-time contributor. If that search fails, the split shows as
   unavailable and the rest of the report is unaffected. The split is shown for context and does
   not change the score.
4. **Starter issue health.** Finds `good first issue` and `help wanted` labels (including variants
   like `type: help wanted`), then checks up to 20 open issues for linked open or merged PRs via
   cross-referenced timeline events, and for assignees. An issue with either is counted as taken.

5. **Recorded policy.** The file-based AI guess is only a guess, so contrib-scout also looks the
   repo up in [awesome-ai-contribution-policies](https://github.com/ahmad-punch/awesome-ai-contribution-policies),
   a hand-verified dataset of project AI policies. It downloads `policies.json` from
   `raw.githubusercontent.com` (no token is sent), caches it for 24 hours and matches
   `owner/repo` case-insensitively, falling back to an organisation-wide entry such as `kubeflow`.
   A match is shown as the recorded policy: stance, disclosure format, AI co-author trailer rule,
   gates, `last_verified` date and source link. When the file scan and the entry disagree, the
   scorecard says so instead of picking one silently. If the dataset cannot be fetched the run
   continues with the file-based guess and one note line. `--no-policy-dataset` skips the lookup.
   The recorded policy is in the `recordedPolicy` field of `--json` and a `Recorded policy` row of
   `--markdown`.

### Score (0 to 100)

| Component | Points | Full points when |
| --- | --- | --- |
| Outsider share | 40 | at least 50% of recent merged PRs came from human forks (linear below) |
| Merge speed | 15 | median fork PR merges within 24 hours; 0 at 30 days, log-scaled between |
| Recent activity | 15 | 10 or more fork PRs merged in the last 60 days (linear below) |
| Author diversity | 10 | 15 or more distinct fork authors (linear below) |
| AI policy | 10 | neutral/unknown 10, disclose-encouraged 9, disclose-required 7, ban 0 |
| Gates | 10 | minus 4 per detected gate, floor 0 |

A verified entry overrides the guess for the AI policy points (`restricted` scores 3; `no-policy`
changes nothing, since it only means nothing was found). Recorded gates cost the same 4 points each
and are not double counted with detected ones. A recorded ban caps the total at 69, so the repo
cannot read `Open`.

The total is rounded and forced to 0 when the repo is archived, disabled, has PRs turned off, or
limits PR creation to collaborators, or its recorded policy says external PRs are paused or limited
to collaborators. Verdicts: `Open` at 70 or more, `Worth a try` at 40 to 69,
`Long shot` below 40, `Blocked` when PRs cannot be opened.

### Cache

Successful responses are cached on disk for 6 hours (`--cache-ttl` to change, `--no-cache` to
bypass; the policy dataset is cached for 24 hours), so scoring a long list a second time, or adding one repo to a comparison, only spends
rate limit on what is new. Each entry is a JSON file named by a SHA-256 of the token and the
request, so neither ends up on disk in clear text, and errors are never cached. The cache lives in
`$CONTRIB_SCOUT_CACHE_DIR` if set, otherwise `$XDG_CACHE_HOME/contrib-scout`,
`~/Library/Caches/contrib-scout` on macOS, `%LOCALAPPDATA%\contrib-scout\Cache` on Windows or
`~/.cache/contrib-scout` elsewhere. Delete that folder to clear it.

The AI and gate detection is pattern matching over prose, so read the quoted evidence before
trusting the label. See [docs/DESIGN.md](docs/DESIGN.md) for why it works this way.

## Roadmap

- Read `CODEOWNERS` and branch protection to estimate review latency per area.
- Fold the first-time contributor share into the score once it has been checked against more repos.
- Add the first-time/returning split to the multi-repo comparison table behind a `--wide` flag.

## Contributing

Issues and PRs are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md).
Run `pnpm lint && pnpm test` before opening a PR. Tests never touch the network.

## License

[MIT](LICENSE)
