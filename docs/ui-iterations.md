# UI iterations

Rubric and loop: App Studio `ui-quality-loop.md` (Q1–Q9, 1–5). Critics are AI reviewers that saw only screenshots;
no real-user test has been run.

## Iteration 1 — 2026-12-04 (commit 2979e95 screenshots `artifacts/screens/build-*`)

Independent critic scores: Q1 4 · Q2 2 · Q3 3 · Q4 3 · Q5 2 · Q6 3 · Q7 3 · Q8 3 · Q9 3 (mean 2.9).
Must-fix items reported and the change made:

| Finding | Change |
|---|---|
| Replay decision showed "Ready" and the order panel looked live | New `replay` state "No order — recorded replay"; execution pill says "No execution for this decision" |
| "Owner pays (reserved) 50" shown on held/review pages next to "Reserved 0" | Order panel collapses to one line unless an order can exist or exists |
| Held banner named only one failed clause | Banner: "3 of 5 required clauses not met (C2, C4, C5). …" (computed in the UI from clause statuses) |
| "Not active on-chain" was 12 px grey | Warning chip with icon next to the order heading |
| Limits only in footer / tiny text | Body-size line under the verdict: "Reads the saved documents only: not a prediction…, not proof the news is true." |
| Same long quote repeated across clauses | Later clauses show "Same passage as C1 ↗"; reasons for met clauses behind "Why?" |
| Inactive step bars and budget track 1.15:1 | `--step-idle` #8693a3 (≥ 3:1 on white) for idle steps and the track border; cap tick "Cap 120" |
| Footer misaligned; press-release cards used dates as headlines; grey "Not evaluated" chip without icon | Footer centred; `storyHeadline()` skips mastheads/dates; clock icon on "Not evaluated yet" |
| 320 px overflow from a long pill | Pills and chips can wrap |

Not yet re-scored by a second critic (stop rule needs two consecutive critiques with all ≥ 4 and mean ≥ 4.5).
Open: dark-mode review, 200 % zoom, screen-reader pass, loading/refresh states, type-size count (still > 3).
