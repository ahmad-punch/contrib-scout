# Design

The main decision in contrib-scout is to classify AI policies and contribution gates with
transparent regular expressions over sentences from the repo's own `CONTRIBUTING.md`,
`AI_POLICY.md`, `AGENTS.md` and PR template, rather than with a language model or a hand-curated
list of repos. Rules are applied in a fixed order (any ban sentence wins, then disclosure without a
softening word, then softened disclosure, otherwise neutral), and every label is printed next to
the exact sentences that produced it, so a user can verify the call in a few seconds and a
maintainer can see why their repo was labelled the way it was. This keeps the tool free, offline
for everything except the GitHub API, deterministic and easy to test with fixture strings. The
trade-off is recall and nuance: policies phrased in unusual ways, written in another language, or
spread across a linked website are missed or labelled `neutral`, and a sentence that both
discourages and permits AI use can be misread. That is why the AI policy and gates together carry
only 20 of the 100 points, while the measurable signals from the API (PR creation policy, fork
merge share, merge speed and recency) carry the rest.

The file-based guess is no longer the only source for the AI policy. contrib-scout also reads a
hand-verified, versioned dataset (awesome-ai-contribution-policies) so that the same facts are
recorded once and shared with the other tools that need them. When a repo has a recorded entry, the
entry is what the score uses and the file scan is kept as a cross-check: both are printed and any
disagreement is stated, because either can be wrong (the dataset can lag a policy change, the regexes
can misread prose). A recorded stance replaces the guess for the AI policy points, except
`no-policy`, which only means nothing was found when the entry was verified. A recorded ban caps the
score at 69 because the repo can still be contributed to by hand, but it should not read as `Open`
for someone who plans to use AI. A recorded pause on external PRs or collaborators-only rule makes
the repo `Blocked`, the same as the live GitHub setting, but the live setting wins when the API
reports one. Other recorded gates cost the same 4 points as detected ones, counted once. The
trade-off is a dependency on a file that is fetched over the network and may be out of date, so the
fetch is cached for a day, never sends the GitHub token, and any failure falls back to the old
behaviour with one note line.
