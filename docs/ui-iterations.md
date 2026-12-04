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

Re-scored in iteration 2 below.
Open: dark-mode review, 200 % zoom, screen-reader pass, loading/refresh states, type-size count (still > 3).

## Iteration 2 — 2026-12-04 (screenshots `artifacts/screens/r2-*`, 20 shots: 390/1440 × light/dark × 5 pages)

Two independent AI critics on the same screenshots (no source code, no builder opinion). New benchmark file
`docs/ui-benchmark.md` (written from prior knowledge; pages not re-read).

| | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 2 | 2 | 3 | 3 | 2 | 3 | 3 | 3 | 3 | 2.67 |
| Critic B | 2 | 2 | 3 | 3 | 2 | 3 | 3 | 3 | 3 | 2.67 |
| Lower of two | 2 | 2 | 3 | 3 | 2 | 3 | 3 | 3 | 3 | **2.67** |

The mean is lower than iteration 1 (2.9, one critic, light mode only) because dark mode and the check page were
scored for the first time and both critics found the same honesty defect.

Must-fix findings (both critics) and the change made:

| Finding | Change |
|---|---|
| **Honesty:** an expired decision was headed "Needs review" (a live verdict name); the unknown case read "Needs review / Was 'Needs review'" | Stale gets its own state: grey dashed box, clock, "Stale — re-run needed", "Was '…' when checked; now … A stale decision can never place an order." |
| **Honesty:** clause chips kept full green/red colour under a stale decision | Stale decisions show outlined grey "was Met / was Not met" chips and grey dashed row borders; E2E asserts no `.chip.satisfied` on a stale page |
| **Honesty:** order panel said "held by the trigger check" / "needs review" for stale decisions | Stale is checked first: every stale decision shows "No order — decision is stale" |
| **Honesty:** "chain 31337" unlabelled next to a Hedera claim | Chain named in words: "Local test chain (chain 31337), not Hedera" / "Hedera testnet (chain 296)"; the read is labelled "Live chain read"; block/epoch moved into "Limits and contract" |
| Home cards: no picture, no data mode | Each card: verdict chip + 5-cell clause strip ("was 2 met · 3 not met") + "Recorded replay · time" |
| One clock icon meant three states | Clock = stale only; hollow circle = not checked; dashed "?" = can't tell |
| No summary line (GitHub-checks pattern) | Clause strip with counts inside the verdict box |
| Long clause text on the main surface | Clause title up to the first ":" or sentence end; the rest behind "… more" |
| Phone page 3,857 px tall; full article inline | On ≤ 900 px the news/rule viewer is behind "Show full news and rule text" (opens automatically when a quote is tapped) |
| No primary action | Home "Paste rule and news" filled; case page operator button "Re-run Live AI check"; visitors get the sign-in reason next to the box |
| Check page: disabled button with the reason far away; select clipped; placeholder looked like a value | Button reads "Sign in to run the check" with the reason under it; short strategy labels; placeholder "e.g. …" in italic muted |
| Field borders 1.3:1 (fails 1.4.11); budget track ~2.7:1 | `--field-line` #7d8899 light / #6f7f96 dark; `--step-idle` #6f7b8c / #7c8aa0 |
| "Why?" and "↗ news" targets 16–18 px | Disclosure and quote buttons ≥ 32 px tall |
| 7+ type sizes | 12/12.5/13.5/14.5 merged into 13/14; h3 16 |
| Header 3 rows on phones | One row with "Test assets only" (full text on wider screens); wraps only under 370 px |
| Disabled primary button at 3.1:1 | Disabled buttons use surface-2 background with muted text |

Tests after the change: vitest 36 passed (10 chain tests skipped without `CG_LOCAL_CHAIN`), Playwright 9/9.

## Iteration 3 — 2026-12-04 (screenshots `artifacts/screens/r3-*`)

| | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 2 | 2 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2.78 |
| Critic B | 3 | 2 | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 3.00 |
| Lower of two | 2 | 2 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | **2.78** |

+0.11 over iteration 2: below the plateau threshold (+0.2), so iteration 4 is a structural change (plateau rule
option a), not more tweaks. Findings and changes:

| Finding | Change |
|---|---|
| Old verdicts only distinguishable by a 12 px glyph; every card had the same clock chip | Old verdict drawn as its own shape (✓ / ✗ / ?) in grey with a clock badge; chip "Recorded: Held" / "Stale: was Matched" (2–3 words) |
| An expired replay and a rule-invalidated decision both called "Stale" | Two names: **Recorded** (replay that only expired: history) and **Stale** (strategy / rule / news changed) |
| **Honesty:** home said "order on Hedera testnet" while this server runs a local chain | Mode strip under the header on every page: test assets · synthetic scenarios · "Results marked Recorded or Live" · "Chain: Local test chain (chain 31337), not Hedera"; home step 3 says "Built for Hedera testnet; this server: …" |
| **Honesty:** "Contract: accepting orders" and "active on-chain" next to an expired replay | Budget is folded ("On-chain budget now · 50 of 120 spent") unless an order can exist; inside, "Contract: not paused" and "This is the contract now, separate from the decision above"; "Spending stops at the cap even if more is deposited" |
| **Honesty:** exception clause read "was Not met" (double negative) | Exception clauses say "No exclusion" / "Exclusion applies" |
| Stale sentence repeated three times; sign-in note repeated | One sentence in the verdict box; order panel one line; sign-in note removed (header button) |
| Check page gate at the bottom on a disabled button | Gate above the form with an active "Operator sign-in" button that opens the sign-in box |
| 6 px horizontal overflow at 390 px (header) — confirmed by measurement | Header holds logo + Operator only; E2E now asserts no element sticks out at 320 and 390 px on three pages; screenshot script checks element edges |
| Grid left a quarter-width gap; monospace clause tags; dashed borders overused; 7 type sizes | Fixed 3/2/1-column grid; body-font tags; dashed only for the stale verdict box and "can't tell"; sizes 28 / 20 / 16 / 14 |
| "↗ news" looked like an external link; small targets | "Show in news" / "Show in rule"; "← All scenarios" and disclosures ≥ 32 px |

Not changed (recorded honestly): critic B noted dev-A-unknown C3 marked Met from a weekday — this is the known
model-output finding already in `docs/evaluation.md` (spot check), not a UI defect.
Tests: Playwright 9/9 (phone test extended to 320 and 390 px).

Screenshots: each round captures 20 shots locally (`artifacts/screens/rN-*`, git-ignored to keep the repo small);
two per round are committed: `rN-1440-light-case_dev-A-mismatch.png` and `rN-390-dark-case_dev-A-mismatch.png`.
