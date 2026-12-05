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

## Iteration 4 — 2026-12-04 (screenshots `artifacts/screens/r4-*`, after the structural change)

| | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 3 | 3 | 3.11 |
| Critic B | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 3 | 3 | 3.11 |
| Lower of two | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 3 | 3 | **3.11** |

+0.33 over iteration 3 (the structural change worked; no plateau). Findings and changes:

| Finding | Change |
|---|---|
| **Honesty:** the history row called the shown decision "Stale" while the verdict box said "Recorded" | History rows use the same naming function as the verdict box; E2E asserts the shown row and the box agree |
| **Honesty:** C3 "time" marked Met although the news gives no publication date (relative "Thursday") | Deterministic note under any met time clause when the news has no stated date: "Publication date not stated in the news: the date was inferred." (the recorded model output itself is unchanged; the finding stays in `docs/evaluation.md`) |
| **Honesty:** budget summary did not name the chain; "Results marked Recorded or Live" where nothing is live | "Budget on the local test chain · 50 of 120 cgUSD-T spent by earlier test orders"; strip item removed |
| Two names for the pass verdict ("Matched" / "Trigger matched") | "Trigger matched" everywhere |
| Strategy and replay line repeated on every home card | Strategy once under each section heading; card line "Replay · time" |
| "was No exclusion" chips; full-width bordered chips looked like inputs | Chips are content-width; "was" dropped from each chip, one "Results as recorded" label above the list |
| Provenance labels 3.6:1 | Label opacity removed (≈ 4.7:1) |
| Judge pill broke inside the model name; "← shown" orphan | Model name only in the decision record; "· shown above" inline |
| Mobile: verdict icon alone on a row; strip 3 lines | Icon inline (scaled), strip shortened on phones |
| Check page: placeholder was the only format hint; "Live" ambiguous | Visible helper "UTC, like 2026-12-03T14:00Z"; button "Run AI check (live model)" |
| Superscript clause refs low contrast on highlight | Ink colour, 12 px bold |

## Iteration 5 — 2026-12-04 (screenshots `artifacts/screens/r5-*`)

| | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 3 | 3 | 3 | 3 | 4 | 3 | 3 | 3.11 |
| Critic B | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3.22 |
| Lower of two | 3 | 3 | 3 | 3 | 3 | 3 | 4 | 3 | 3 | **3.11** |

No gain over iteration 4 (3.11): **plateau rule triggered**. Iteration 6 is a second structural change (option a):
the case page becomes a checks list. If that does not lift the lower-of-two mean by ≥ 0.2, the loop stops and the
plateau is reported to the human (option c).

| Finding (both critics unless noted) | Change in iteration 6 |
|---|---|
| **Honesty:** C3 still a plain "Met" (and counted in "3 met") although the date was inferred | New **Inferred** state: dashed check, chip "Met (inferred)", counted separately ("2 met · 1 inferred · 2 can't tell"); E2E guards it |
| **Honesty:** Stale history row gave no reason | Stale rows list their reasons (e.g. "market rule text changed") |
| **Honesty:** budget figure without a time | "· read <time> UTC" plus a mini bar in the folded budget line |
| **Honesty:** on phones the per-clause chips lost the "as recorded" marker once the label scrolled away | Past clause chips carry the clock badge (and "(as recorded)" for screen readers) |
| ✓ / ✗ / ? differ only by a tiny glyph in one grey | Past "not met" is a hollow octagon (vs filled circle); strip cells labelled C1…C5 |
| Long transcript, no summary of what failed (GitHub / Radar pattern) | Verdict box lists each clause that did not pass ("C2 event stage: can't tell"), linked to its row |
| Every clause expanded | Met clauses fold to one line (chip · id · title); not met / can't tell / inferred stay open |
| Three provenance pills | One quiet line: "Source: … · Judge: … · Execution: …" |
| Mobile strip lost "not redeemable"; lone toggle button | "Test assets; not redeemable"; the full-text toggle is a disclosure row |
| Check page: labels misaligned; sign-in not primary | Row aligned to top; sign-in is the primary button |

## Iteration 6 — 2026-12-04 (screenshots `artifacts/screens/r6-*`, second structural change: checks list)

| | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 3 | 3 | 3.11 |
| Critic B | 3 | 3 | 4 | 3 | 3 | 3 | 4 | 3 | 3 | 3.22 |
| Lower of two | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 3 | 3 | **3.11** |

**Loop stopped: plateau.** Lower-of-two mean over the last three iterations: 3.11 → 3.11 → 3.11, after two
structural changes. Following the plateau rule (option c), the plateau is reported to the human with the
remaining defects. The confirmed honesty / accessibility defects from this round were still fixed (iteration 7
below, not re-scored).

### Iteration 7 fixes (not re-scored; screenshots `artifacts/screens/r7-*`)

| Confirmed finding | Fix |
|---|---|
| **Honesty:** home card counted the inferred C3 as "met" while the case page said "inferred" | Home cards use the same `inferredClauses` rule; E2E asserts home and case both say "1 inferred" |
| **Honesty:** an expired fixture decision was called "Stale" (reason "decision expired") | Naming no longer depends on origin: expired-only = "Recorded", any strategy / rule / news change = "Stale" |
| **Honesty:** phone banner dropped "no market resolution" | Full text on every width (wraps) |
| **Honesty:** check page showed no mode for its own result | Mode line: "Source: Your pasted text (saved snapshot) · Judge: Live AI model · Execution: No order from this page" |
| Limit line small grey on grey | Body size, ink colour inside the verdict box |
| Two names for sign-in; back link 16 px; "sign-/in" break | Header button reads "Operator sign-in"; back link 44 px; non-breaking hyphen |
| Strip captions too small | 12 px |

### Plateau report — what is still below 5 (from the two critics, round 6)

- Q1 (3): recorded verdicts on home cards are grey by design (history must not use pass colour); critics want
  larger verdict shapes (32–40 px) at the card's left edge.
- Q2 / Q9 (3): the case page still carries clause definitions and reasons on the main surface for open rows;
  the home page keeps a three-card explainer above results.
- Q4 (3): critics count 5–6 type sizes (28/20/16/14/12 + superscripts).
- Q6 (3): no loading / progress states captured; on phones "Show in news" opens the evidence panel below the
  clause list instead of a bottom sheet.
- Q8 (3): mixed timestamp formats (ISO in the source header vs "10:00 UTC"); lone card rows on desktop home.
- All scores come from AI critics working from screenshots. **No real-user test has been run.**

Options for the human: (a) ship the UI as is and move to the Hedera run / Verify; (b) a 5-person real-user test
(needs approval: recruiting is an external action); (c) a further structural redesign (e.g. bottom-sheet evidence,
verdict-first home grid) in the Verify phase.

## Lessons check from CashRun (2026-12-04, shared by the CashRun session)

Checked ClauseGuard against the CashRun UI lessons. Already in place: one state vocabulary with E2E guards
(Recorded / Stale / Inferred), unknown never in pass colour, data mode always labelled, 320/390 px reflow test,
two critics + lower score + plateau rule, AI-only scores labelled. Measured now:
- Status-colour contrast from the CSS tokens: all pass in light and dark (lowest text pair 4.7:1; graphics ≥ 3:1).
- Targets: history date buttons and the check page's back link were 22 px tall, and the skip link stayed invisible
  on focus → fixed (32 px / 44 px; skip link visible on focus) and guarded by an E2E check (no non-inline control
  under 24 px at 320 / 390 px).
Not applicable: CashRun's default TTS narration — this hackathon's official rules forbid TTS / AI voice
(`docs/official-rules.md`). Open: loading skeletons with result geometry (no loading states yet; Verify phase).

## Iteration 8 — 2026-12-04: visual-first redesign (human's instruction on D3)

Human (D3): research the best apps thoroughly, show only what is needed, use icons and illustrations instead of
text, and keep improving until world-class. Work done before the critique:
- Research: `docs/research/visual-patterns.md` (19 products, URLs opened) and `docs/research/visual-rules.md`
  (≈35 primary sources: NN/g, Apple HIG, Material 3, Carbon, Primer, GOV.UK, WCAG 2.2).
- State → picture table first: `docs/ui-visual-language.md` (one shape / colour / word per state).
- Own icon set (`src/components/icons.tsx`, 24 px grid, 2 px stroke, no third-party paths).
- **Metaphor**: a padlock "guard" that opens only on a match (open / closed / dashed-?; grey + clock when recorded).
- Clause rows and the verdict use **clause-kind pictograms** (Who / Stage / When / Source / Exclusions) with a status
  mark; home cards lead with the padlock and the five pictogram cells; "how it works" is a 4-icon flow.
- Mode chips with icons (Replay, Live AI, Fixture, Local chain / Hedera testnet); the mode strip uses icons.
- Order: "You pay → You receive" with an arrow, a bullet price bar with the owner's max tick, budget as a bar on a
  fixed 0 → cap scale (research: length beats angle; no Activity-ring look-alikes).
- Metrics now measured by capture (first-screen words / pictures / small targets). Phone first-screen words:
  home 116 → 85; case pages ≈ 115 → ≈ 110–125 (the verdict box got shorter, so more clause rows enter the first
  screen); pictures on the first screen: 9–11 → 25–29.

| Iteration 8 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 2 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 2.8 |
| Critic B | 3 | 3 | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 2 | 3.0 |
| Lower of two | 3 | 2 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | **2.8** |

New Q10 (visual-first) is the strictest criterion. Both critics, judging icons cold, found **icons with two meanings**
(closed padlock = Held and "No order"; chain = Local chain and "No order"; dashed-? padlock = Needs review and Not
checked; eye = "saved text only" and "show in news"), an open padlock on an expired match (reads as "order may
pass"), "No order" four times, unflagged injected instructions, 10 px status marks, a 1.34:1 dashed border.

## Iteration 9 — 2026-12-04 (fixes from iteration 8)

| Finding | Change |
|---|---|
| Icons with two meanings | Padlocks only for verdicts; hollow circle = not checked; new receipt icon = order; token icon = test assets; target icon = your strategy; info icon = limits; eye only for "show in news" |
| Weak clause pictograms (flag, rosette implied "verified", prohibition clashed with fail) | Stage = steps, Source = megaphone (announcement, not "verified"), Exclusions = list with minus |
| **Honesty:** open padlock on an expired match | History always shows a **closed** grey padlock; the old result rides along as a badge (check / hollow × / dashed ?) |
| "No order" ×4; order never shown | One order preview, dashed and labelled "Not placed": pay at most → receive, void after N min; state pill "Not placed — needs a current match" |
| **Honesty:** injected instructions shown raw | Amber note in the verdict box and above the news text: "Instruction-like text found … treated as data, never as instructions" |
| Inferred mark looked like a faint pass | Hollow (unfilled) check circle, amber |
| Status marks ≈ 10 px | ≥ 16 px on cells and padlocks |
| Dashed border 1.34:1; 4 date formats; mixed disclosure glyphs | Border on the step-idle token (≥ 3:1); one date format ("4 Dec 10:30 UTC"); one chevron for every disclosure |
| Long clause wording on open rows | Behind "Full clause"; open rows show quote and reason only |
| Phone header 3 lines; how-it-works 2×2 | "Test assets only" on phones (full sentence on wider screens and in the footer); 4 icons in one row |

| Iteration 9 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 2 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 2.8 |
| Critic B | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 2.9 |
| Lower of two | 2 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | **2.8** |

Flat at 2.8. Both critics: the grey padlock looked the same for every recorded verdict (only a small badge
differed); "Not checked" still had a sparkle icon in the judge chip; a clause kind (`additional_condition`) had no
icon or word ("C3"); "Receive 80" without "if filled"; "needs a current match" on Held implied a re-run would trade;
all evidence highlighted in one colour; home time read as expiry.

## Iteration 10 — 2026-12-04 (structural: the verdict redrawn)

| Finding | Change |
|---|---|
| Verdicts indistinguishable in grey | Each verdict is its own padlock **silhouette with the glyph inside the lock body**: open + ✓, closed + ✕, dashed + ?; history = the same silhouette in grey with a clock badge |
| Sparkle on "Not checked" | Hollow circle everywhere |
| "C3" label; weak Stage / Strategy / token icons | Condition = funnel + "Condition"; Stage = rocket; strategy = lightning bolt (trigger); test assets = coin with T |
| **Honesty:** "Receive 80"; "needs a current match" on Held | "Receive if filled 80 · limit 0.625 ≤ 0.70"; tags "Not placed — held / needs review / match expired / stale"; on Held and Review the preview is folded ("What a current match would order") |
| **Honesty:** one highlight colour for supporting and contradicting quotes | Evidence marks are teal (supports a met clause), rose (contradicts), amber (unclear) |
| **Honesty:** "4 Dec 10:00 · expired" read as expiry time | "decided 4 Dec 10:00 UTC · expired 10:30 UTC" |
| Duplicated "was N met" line | Kept for screen readers only; the five labelled cells carry it visually |
| "= C1" pointer instead of evidence | The quote is shown in every row that uses it, with a news / rule icon link |
| Exclusions requirement read as a contradiction | Title prefixed "Needs:"; chip "Excluded type found" / "No excluded type" |
| Pills looked like buttons; dashed border overused | Flat tags; dashed only for "can't tell" / review |
| Phone banner lost "no market resolution" | Full sentence on every width again (honesty over words) |
| Metric over-counted folded text | `capture` now skips closed `<details>` and clipped lines; phone case first screen ≈ 82–103 visible words |

| Iteration 10 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 2.9 |
| Critic B | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3.0 |
| Lower of two | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | **2.9** |

+0.1 (below the +0.2 plateau threshold) → third structural change (iteration 11).

## Iteration 11 — 2026-12-04 (structural: result card and commitment card)

| Finding (both critics) | Change |
|---|---|
| Clause pictograms drawn twice (result box + rows) | Result box: big padlock (64 px) + a count line "2 of 5 met · 1 inferred · 2 can't tell"; the pictograms live only in the rows (and on home cards) |
| Grey dashed result box looked disabled | White card with a 6 px left rule in the verdict colour (dashed only for review) |
| **Honesty:** clause wording read as fact next to "Not met" | Every clause title starts with "Needs:" |
| **Honesty:** expired match showed a live-looking order preview | Every non-current decision folds the preview: "Would have ordered (expired)" / "What a current match would order" |
| **Honesty:** budget left out this order's 50 | Budget bar draws spent (solid) + what a match would add (hatched) + a cap tick; note "a match would add 50 → 100 of 120" |
| Order numbers not drawn; "≤ 0.70" unlabelled | Price bullet bar in the preview: limit 0.625 with the owner's cap 0.70 tick, labelled |
| **Honesty:** green / red evidence on recorded decisions | Evidence marks on history are neutral grey |
| **Honesty:** injection paragraph shown raw | The instruction-like paragraph is boxed in place with "Screened: data only" |
| Fixture history chip looked like a second confirmation | History chips name the judge ("· fixture", "· replay") |
| Two disclosure patterns | One: chevron on the right, down when closed, up when open |
| Inferred looked like a pass on home | Inferred keeps its amber dashed tile even on history |
| Badges ≈ 10 px | Status marks ≥ 18 px |
| Check page meta wrapped into orphan bullets | Stacked on phones |

| Iteration 11 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 2 | 3.0 |
| Critic B | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 2.9 |
| Lower of two | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | **2.9** |

**Plateau after three structural changes** (iterations 8, 10, 11 on the Q1–Q10 rubric: 2.8 → 2.8 → 2.9 → 2.9).
Following the loop rule, a decision card goes to the human (D4) while honesty / accessibility findings keep being
fixed. What still holds Q10 at 2: the phone case page's first screen is ≈ 90–105 visible words (the data-mode
banner, the "not proof" line and open failing rows are kept on purpose for honesty), and no real-user recognition
test exists (Q10 = 5 needs one).

## Iteration 12 — 2026-12-04 (confirmed honesty / accessibility fixes only; not re-scored)

| Finding | Change |
|---|---|
| **Honesty:** "Met (inferred)" with a check glyph signalled a pass | "Inferred: date not stated" with its own glyph (dashed ring with ≈), no check |
| **Honesty:** evidence number wrapped onto the next sentence | The number is glued to the last word of its quote |
| **Honesty:** home injection card had no warning | "Instruction-like text inside: screened as data" with a warning glyph on the card |
| **Honesty:** fixture history row looked like a decision | "Test fixture (not a model decision)" |
| Cap tick in failure red | Neutral ink tick |
| Striped screened box hurt text contrast | Solid amber-soft fill with an amber left bar |
| Home primary button led visitors to a form they cannot run | Secondary button with a key icon: "Paste rule and news (operator)" |
| Grey chip text at 4.7:1 | Grey token darkened (#56606d, ≈ 5.6:1 on its chip) |

## Iteration 13 — 2026-12-05 ("Can't it be simpler?" — the human)

Structural simplification, words first-screen (phone, visible, measured by capture): home 89 → 69, case pages
89–112 → 58–64.
- Header: three icon chips "Test assets · Synthetic · Local chain"; the full limit sentence stays in the footer on
  every page, in the chip's title and for screen readers. "Sign in" with a key icon.
- Case page: back arrow only (named for screen readers); strategy moved into the trigger section's fold.
- Result card: padlock + "Recorded: Held" + "2/5 met" + expiry + "Not proof the news is true" — nothing else.
- Clause rows: every row starts folded (pictogram + kind + status); the "Needs:" wording, quote and reason open on tap.
- Home: no lead paragraph and no publisher line; card count "2/5 met"; meta "Replay · expired".
Not re-scored by critics yet. E2E 10/10 (header test now checks the short chip and the full footer sentence).

| Iteration 13 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Mean | First-5-s impact |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3.1 | 2 |
| Critic B | 3 | 3 | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 3 | 3.1 | 2 |
| Lower of two | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | **3.0** | **2** |

Simplification lifted Q10 to 3. Both critics: aesthetic impact 2/5 — no focal point (all-grey recorded cards),
too many tiny icon tiles, no colour or depth moment, generic layout with dead space on desktop.

## Iteration 14 — 2026-12-05 (human: "research world-class apps and design literature; keep improving until that
level; icons and illustrations over text; only what is needed; overwhelming at first sight")

Research added: `docs/research/aesthetics.md` (first-impression and aesthetics literature: Lindgaard 2006, Tuch 2012,
Reinecke & Gajos 2014, aesthetic-usability effect, Rams, Laws of UX, Refactoring UI, Apple HIG, Material 3
Expressive) and `docs/research/visual-craft.md` (17 products: Linear, Stripe, Geist, Apple Wallet/HIG, Apple Design
Awards, Wise, Monzo, Robinhood, Duolingo, Airbnb, Raycast, Phantom, Family). Skill: rubric Q11 "Aesthetic impact
(first 5 s)" with anchors, caps and a 7-step critic procedure (`visual-first.md` §5).

Structural change — **visual identity v2**:
- One hero object: a 2.5D padlock (face, side extrusion, highlight band, floor shadow; shape carries the verdict;
  colour only when current; greyscale + clock badge for history) at 168 px, verdict word in display type.
- Verdict and order side by side (hero row) on desktop; clauses and evidence below.
- Wallet-style order card: "Max spend 50" as the primary field, receive / void after, limit-vs-cap bullet bar,
  stamped "Example · nothing pending" whenever no current match exists.
- Segmented clause bar (met / unclear / not met, labels outside, shapes differ in history) replaces 25 tiny tiles on
  home cards and the count text in the verdict.
- Inter + Inter Tight + JetBrains Mono (Google Fonts via next/font); palette refined to brand + 4 semantic hues at
  matched lightness (measured AA); cards 16 px radius + one soft shadow; clauses as rows in one container.
- Home hero: brand-coloured padlock illustration + 4-step flow; cards: small 2.5D padlock, verdict word, headline,
  segmented bar.
- Mode bar is page-aware ("Your text · Live model" on the check page).
- Phone first-screen words: 52–57 on home and case pages (was 58–69).

| Iteration 14 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 2* | 3* | 3.0 |
| Critic B | 3 | 3 | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 2* | 3* | 3.0 |
| Lower of two | 3 | 3 | 3 | 3 | 4 | 3 | 3 | 3 | 3 | 2 | 3 | **3.0** |

\* capped by non-text contrast failures (met vs not-met bar segments ≈ 1.5:1; evidence highlight vs card ≈ 1.1–1.3:1).
Q5 reached 4 in both. Q11 (new) uncapped ≈ 3; best crop to share: the phone verdict (padlock + bar).

## Iteration 15 — 2026-12-05 (one focal point; contrast caps removed)

| Finding (both critics) | Change |
|---|---|
| Contrast caps: bar segments ≈ 1.5:1, evidence ≈ 1.1:1, bar tracks ≈ 1.1:1 | "Not met" segment hatched + outline; history segments differ by pattern, not shade; evidence marked by a 2 px rule; tracks outlined 1.5 px |
| Two focal masses on desktop (verdict vs a full order card with "50") | Answer column (verdict + one-line order) sticky on the left, details (clauses, evidence) on the right; order collapses to "Cap 50 cgUSD-T · limit ≤ 0.70 · 60 min" with the example card behind it |
| **Honesty:** the brand image was an open, checked padlock (the success state) and "Guard" was tinted pass-teal | Brand padlock is closed with a keyhole; "Guard" step uses the brand colour |
| **Honesty:** news headline set as a large fact | Shown as a quoted headline with a news icon ("News headline:" for screen readers) |
| **Honesty:** home cards dropped "Recorded" | "Held · RECORDED" with the clock-badged padlock; verdict word above the (muted, full) headline |
| Status pills identical shapes | Pills carry their glyph again (✓ / ✕ / ? / ≈) |
| Check page: no picture, editable form a visitor cannot run | 3-step picture (Sign in → Paste → Check) and a sign-in card; the form appears only after sign-in; one back-link style |
| Hero stripe clashed with radius; off-palette dark padlock | Stripe drawn inside the radius; dark-mode brand padlock uses palette blues |

| Iteration 15 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 2 | 3 | 3.09 |
| Critic B | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.18 |
| Lower of two | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 2 | 3 | **3.09** |

Contrast caps cleared (lowest measured: text 5.31:1, non-text 3.3:1). Q7 rose to 4. Q10 held at 2 by critic A because
padlock shapes still appeared outside verdicts (stepper "Guard", check-page "Check").

## Iteration 16 — 2026-12-05

| Finding | Change |
|---|---|
| Padlock used outside verdicts | Stepper "Guard" = shield; check-page "Check" = magnifier; padlocks only for verdicts and the closed brand mark |
| "History" said 5–6 times | Kept: clock badge, "Recorded: …", "Expired …", the Replay mode chip. Removed: "AS RECORDED" tag, clock badges inside pills, card meta line; order tag "Not placed — expired" |
| Budget bar ambiguous | "Spent 50 of 120 test tokens (earlier orders)" |
| Limit not next to home verdicts | Each section line: strategy · "not proof the news is true" |
| 6+ type sizes, mono codes, tight tracking | Inter only (tabular figures for codes); tracking −0.01 em on display only |
| Single-card section left a hole; uneven card heights | Single card spans the row (max 720 px); cards align to top |
| Two sign-in buttons on the check page | Header button hidden there |
| Mode chips wrapped onto a lone line | One line (scrolls), wraps only under 380 px; check-page chip "Your text" |

| Iteration 16 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.27 |
| Critic B | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.18 |
| Lower of two | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | **3.18** |

Rising for three rounds (3.00 → 3.09 → 3.18 on Q1–Q11); no contrast failures measured (lowest text 5.53:1, evidence
rule 4.3:1). Next (iteration 17, both critics): the home brand image must not be a padlock (padlocks = verdicts only);
desktop case pages need one dominant mass (full-width verdict band, details below); three type sizes; equal-height
home cards with bars pinned to the bottom; one word per state ("can't tell" vs "unclear"); a visible marker for
evidence quoted from the market rule (C5 on the held case); recorded "inferred" in greyscale.

## Iteration 17 — 2026-12-05 (fixes agreed by both critics in round 16)

| Finding | Change |
|---|---|
| Brand image was a padlock (padlocks = verdicts) | Brand illustration is a 2.5D shield guarding three clause lines; no stepper highlight |
| Desktop case page had three equal masses and an empty left column | Full-width answer band: padlock + verdict + bar + limit (left, 7/11) and the one-line order (right); clauses and evidence below |
| Six type sizes | Three: 34 display / 16 body / 14 meta (28 display on phones) |
| Unequal home cards | Equal height, bar pinned to the bottom, headline ≤ 3 lines |
| "unclear" vs "Can't tell" | Bar segments and labels: met / inferred / can't tell / not met (inferred has its own pattern) |
| Two status glyphs per clause row | Row icon shows the clause kind only; status lives in the pill |
| Recorded "inferred" was amber | History is fully greyscale (shape and word keep the meaning) |
| Verdict title wrapped as a sentence | Title = verdict word; second line "Recorded · expired 4 Dec 10:30 UTC" (or "was … · reason · re-run to use" when stale) |
| Order reason differed between recorded cases | Tag "Not placed" for every non-live decision |
| Held case looked like C5 had no evidence | News panel notes "C5 quoted from the market rule: open rule" |
| History chip icon unreadable | Plain clock |

| Iteration 17 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 4 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 2 | 3 | 3.18 |
| Critic B | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 2 | 3 | 3.09 |
| Lower of two | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 2 | 3 | **3.09** |

Regression from 3.18: the legend drew "inferred", "can't tell" and "not checked" all as a hollow ○ — one icon,
three meanings (caps Q10 at 2). Lesson: every legend swatch must be the state's own glyph.

## Iteration 18 — 2026-12-05

| Finding | Change |
|---|---|
| ○ meant three things in the legend | Legend entries use the chips' own glyphs (✓ / ≈ / ? / ×); hollow ring only for "Not checked" |
| Three names for the unchecked state | "Not checked" everywhere |
| Evidence underline read as links; boxed C-tags jumped the line height | Dotted annotation underline in the state colour; clause numbers as plain superscripts |
| Two different column splits on desktop | One 7/5 split for the answer band and the details; evidence panel capped at 440 px with its own scroll |
| Home hero carried no answer (brand shield) | Hero shows the vocabulary itself: three padlocks — Matched ✓ / Held ✕ / Needs review ? — each labelled; one "not proof" line under it |
| Budget tick unlabelled; "read …" unclear | "cap 120" on the bar; "balance checked …" |
| History rows missing on held / review | History shown for every decided case |
| "Your text" used the broadcast icon | Document icon |
| Desktop grid leaked to phones (found by the stronger E2E) | Two-column rules scoped to ≥ 901 px; the phone test now names any element wider than the viewport |

| Iteration 18 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.27 |
| Critic B | 3 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 3.36 |
| Lower of two | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | **3.18** |

Back to the best so far (3.18; critic B's own mean 3.36 is its highest). Both critics: case pages would score 4 on
Q11 on their own; the home page holds Q1 / Q11 at 3 because its hero is a key (legend), not an answer.
Next structural change (both critics): **home led by data** — one featured case or a dense scenario list (padlock,
headline, clause bar) under a small legend; one name for the matched state ("Matched" vs "Trigger matched"); the
per-order cap and the total budget named differently ("Per order ≤ 50 · Budget 50 / 120 used"); history said once;
trigger sentence as the heading of the clause list (fills the desktop gap, fixes the orphaned phone row); distinct
icons for Paste (clipboard) and Order; inferred as a half-filled circle.

**Loop stopped by the human after iteration 18 ("Stop here", 2026-12-05).** UI frozen at commit 3fec4ca; the planned iteration 19 (data-led home) was not started.

**Loop resumed by the human ("やっぱり、19回目を進んで", 2026-12-05).**

| Iteration 19 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.36 |
| Critic B | 3 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 3.36 |
| Lower of two | 3 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | **3.27** |

New best. Data-led home (dense rows) lifted Q3 to 4 in both critics.

## Iteration 20 — 2026-12-05 (human: "don't stop until world-class"; loop runs without asking)

| Finding (both critics) | Change |
|---|---|
| **Honesty:** expired replay hero showed "Trigger matched" at display size with no "Recorded" | Eyebrow tag above the verdict: "RECORDED · CAN'T PLACE ORDERS" (or "STALE · …") |
| Home hero colour was a key, not an answer | Answer strip: "6 recorded · 0 live · 1 not checked" with icons; the three padlocks shrink to a one-line key |
| Not met vs can't tell differed only by hatch direction | Not met = cross-hatch, can't tell = dots, inferred = vertical lines; every segment outlined; tracks 2 px outline |
| Unlabelled order numbers | "≤ 50 cgUSD-T per order · price ≤ 0.70 · expires in 60 min"; "Budget 50 / 120 cgUSD-T used by earlier orders"; chevron at the right edge |
| "Not checked" ×3; history row echoing the hero | Judge chip hidden when nothing is checked; history list only when there is more than the shown decision |
| Unchecked clause rows had no shape | Hollow ring mark on each |
| Desktop: empty left column | History & details moved under the clauses |
| Gap after the screened injection block; link and chevron styles mixed | Gap removed; one back-link style; disclosure chevrons on the right everywhere |
| Phone home first screen ≈ 80 words | Section strategy sub-lines hidden on phones |

| Iteration 20 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.27 |
| Critic B | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.18 |
| Lower of two | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | **3.18** |

Critic B: the coloured key showed live colours that appear nowhere on a page where everything is recorded (Q3 4 → 3).
Both: the replay order card still said "expires in 60 min" in present tense (honesty).

## Iteration 21 — 2026-12-05

| Finding | Change |
|---|---|
| Home focal element was a slogan + a key | One drawn summary as the focal mass: a segmented bar of all scenarios (matched / held / needs review / not checked) in history greys with their padlock shapes and counts; "6 recorded (expired) · 0 live · not proof the news is true" |
| **Honesty:** replay order card in present tense ("expires in 60 min") | Folded stub "What a current match would have ordered"; inside: "Max spend per order", "Would void after" |
| Budget numbers ambiguous; balance time unexplained | "Budget: 50 of 120 cgUSD-T used by earlier orders"; "live balance, read …" |
| History shown for one case only | History list for every decided case |
| **Honesty:** phone home hid the trigger line | Trigger line shown on every width again |
| Unchecked clause badge collided with the tile | Dashed tile, no badge |
| News panel clipped mid-sentence on desktop | Panel grows to full height |

| Iteration 21 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.27 |
| Critic B | 4 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.36 |
| Lower of two | 3 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | **3.27** |

## Iteration 22 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Summary bar too thin; slogan still the focal mass; decorative icon strip | 48 px bar with the counts inside the segments; slogan becomes a small brand-coloured eyebrow; icon strip removed |
| **Honesty:** Held / Review showed "What a current match would have ordered" | Drawn "No order: trigger not met" / "No order: needs a person's review"; matches that expired keep "Would have ordered (expired)" |
| Phone: order card pushed clauses below the fold | Phone order: verdict → clauses → order → evidence |
| "Recorded" said up to four times | Case: one tag ("Replay · can't order") + "Expired …"; home: one "Recorded" tag per section instead of per row |
| **Honesty:** empty history on the unchecked case | "No recorded decision yet." |
| Headlines cut mid-word; four-dot ellipsis; orphan words | Full headlines on home; trailing period trimmed; "not proof the news is true" kept on one line |
| Budget bar 95 px in a 340 px card | Bar grows with the summary row; "Budget 50 / 120 cgUSD-T used" |

| Iteration 22 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.27 |
| Critic B | 4 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.36 |
| Lower of two | 3 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | **3.27** |

Flat for three rounds at ≈ 3.27. Both critics: Q6 / Q7 cannot be judged from still screens (no interaction, focus or
320 px evidence); type sizes still counted at ~6.

## Iteration 23 — 2026-12-05 (structural: evidence for Q6/Q7, enforced type scale, one focal mass)

- Capture now also shoots **320 px**, an **opened clause** (click) and **keyboard focus** (Tab ×4), and records the
  **distinct type sizes** of visible text per screen. Result after the fixes: every screen uses exactly three sizes
  (34 or 28 / 16 / 14).
- Desktop case page: the verdict is one full-width hero; the order sits under it as a short card.
- History padlocks draw a **dashed shackle** (neither open nor shut) so a recorded match never reads as "unlocked".
- Home summary leads with "**0** can place orders now" (closed padlock); the bar tiles carry padlock shapes and the only
  counts; words under the bar without numbers.
- Budget shown only where an order is or was possible ("Budget used by earlier test orders: 50 / 120 cgUSD-T").
- Unchecked case: order tag "No order"; one injection warning in the hero plus the screened block (banner removed).
- Stage pictogram: a three-step progress line. Phone: hero full width, chevron spacing, chips wrap.

| Iteration 23 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.27 |
| Critic B | 4 | 3 | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.36 |
| Lower of two | 4 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | **3.27** |

Q1 rose to 4 (one focal mass on case pages). Both critics, consistent findings: summary tiles lose glyphs and labels
on phones (label wraps under the wrong tile at 320); Stage dots read as an overflow "⋯" menu; the near-black budget bar
is a second focal mass on a replay page; 1440 hero right half empty; chevrons and "now" orphaned at 320; all-grey
history makes matched / held / review indistinguishable at a blur; dark-mode history shackle 2.81:1; repeated
"Recorded" / "not proof" lines; tagline adds nothing.

## Iteration 24 — 2026-12-05 (structural: tiles carry their words, history keeps a hint of its hue)

| Finding (both critics) | Change |
|---|---|
| Summary tiles lose glyphs on phones; label wraps under the wrong tile at 320 | One tile per answer: padlock + count + word inside the tile; 2 × 2 on phones, 4 across on desktop |
| Home: tagline adds nothing; "Recorded" said three times | Tagline removed; the h1 is "**0** can place orders now" beside the brand padlock; one line "6 recorded · all expired"; per-section tags removed; trigger line hidden on phones |
| All-grey history: matched / held / review differ only by a tiny glyph at a blur | History padlocks keep 45 % of their verdict hue (still clock badge + dashed shackle; current verdicts stay full colour) |
| Dark-mode history shackle 2.81:1; dashes looked like aliasing | Shackle drawn in the face colour (≥ 3:1 both schemes) with real butt-capped dashes |
| Stage pictogram (●●○) read as an overflow menu | Stage = stairs pictogram |
| Near-black budget bar competed with the verdict | Budget bar neutral grey |
| 1440 hero right half empty | Desktop hero: padlock left, answer right |
| Chevrons and words orphaned at 320; Order / "Show full news" shrink-wrapped | Chevrons pinned right and centred; phone order: verdict → order → clauses → evidence, every card full width |
| Opened clause: body under the icon column; third disclosure level; tight focus ring | Body starts at the label column; full clause shown inline; focus ring offset 3 px (inside rows −4 px) |
| History said "replay" twice | Chip "Recorded: Trigger matched", detail "Replay data" |

Gate: E2E 10/10; every screen 3 type sizes, 0 small targets, no overflow; phone home 57 words at 320.

| Iteration 24 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 3 | 4 | 3 | 4 | 3 | 4 | 2 | 2 | 3 | 2 | 3.09 |
| Critic B | 3 | 4 | 3 | 3 | 4 | 4 | 4 | 2 | 3 | 2 | 2 | 3.09 |
| Lower of two | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 2 | 2 | 2 | 2 | **2.82** |

**Regression, my miss:** an old rule (`.home-hero .herolock { width: 176px }`) blew the new tile padlocks up to ~130 px
on desktop, covering every tile's count and label. I only eyeballed the 390 px shot. The automated gate could not see
it (no overflow, sizes fine). → New capture metric **collisions** (text that spills out of its own box or sits under a
picture); it flags this bug plus two more (a chip at 320 px, evidence badges outside their marks). Gate: collisions = 0.
Other consensus findings: the home "0 can order" lock reused the Held ✕ glyph (one icon, two meanings); dashing meant
four things; recorded clause chips looked live; "can't order" said four times; dark recorded padlocks too bright; the
desktop hero bar stops mid-card.

## Iteration 25 — 2026-12-05 (fix the regression, one meaning per mark, prune dead CSS)

| Finding (round 24) | Change |
|---|---|
| Desktop tiles: padlocks ~130 px covered counts and labels | Tile padlocks 44 px (36 on phone), hero padlock 88 px; tile row on the content column. Root cause removed: **64 dead CSS rules pruned** (`scripts/prune-dead-css.mjs`, keeps runtime-built class prefixes) |
| "0 can place orders" used the Held ✕ padlock | Brand padlock with a keyhole only (no verdict glyph) |
| Dashing meant four things | Dashes = recorded only (history shackle). Review and Not checked bodies solid; Not checked tile and clause boxes solid outline |
| Recorded clause chips looked live | Past chips carry the clock-badged glyph |
| Dark recorded padlocks too bright / pastel | Dark: 28 % hue on a darker grey base |
| "Can't order" said four times; live budget on a replay page | "Would have ordered" (no "(expired)"); budget shown only while an order can exist |
| Chip text spilled at 320; evidence badges outside marks | Chips wrap; badges sit inside the highlight |
| Hero bar stopped mid-card; mapping fold floated; scenario note looked like a fold body; back-link focus ring tight | Bar spans the answer column; fold styled as a card; note moved under the history heading; 8 px under the back link |

Gate: E2E 10/10; every screen 3 type sizes, 0 small targets, no overflow, **0 collisions** (new metric).

| Iteration 25 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.27 |
| Critic B | 4 | 3 | 3 | 3 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.45 |
| Lower of two | 4 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | **3.27** |

Regression repaired (back to the plateau; critic B's 3.45 is the best single score so far). Consensus: the history hero
headline is the loudest word and reads as current; a padlock still means several things (brand, order card); four
tiles compete with the hero; "no order" said three times; micro clock badges on 16 px chips are smudges; chips wrap.

## Iteration 26 — 2026-12-05 (history named where it is loudest; one brand mark; one home mass)

| Finding | Change |
|---|---|
| Hero "Trigger matched" read as current | Hero says **"Recorded: Trigger matched"** in muted ink; replay tag fitted to its words |
| Padlock = brand, held, not checked and "no order" | Header logo = the brand keyhole padlock (the "verified" shield is gone); order line uses a receipt-with-slash pictogram |
| Four tiles as heavy as the hero; tile numerals as big as "0" | One strip under the hero: "All recorded, expired" + small padlock, count and word per answer; hero padlock 112 px |
| "Can't order" three times on held / review | Order card is one line, "No order: trigger not met" (header and pill hidden from sight, kept for screen readers) |
| Micro clock badges; chips wrapping; pictograms in boxes looked like buttons | Recorded chips: dashed outline (dashes = recorded), plain grey glyph; "Inferred", "None excluded" / "Excluded"; pictograms unboxed |
| Opening a clause changed nothing in the source panel | Opening a clause lights its evidence in the panel (no scroll jump) |
| Stretched desktop; dark held vs review history too similar; tight focus; stepper dots | Content width 1080 px; dark history hue 38 %; quote focus offset 4 px; 44 px sign-in; solid stepper connectors; footer shortened; rule line back on phone rows (honesty) |

Gate: E2E 10/10; all 48 shots 3 type sizes, 0 small targets, no overflow, 0 collisions. Phone home 63–70 words
(over 60: the rule line per group is back because a critic flagged hiding it as an honesty gap).

| Iteration 26 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 3 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | 3.27 |
| Critic B | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.64 |
| Lower of two | 3 | 3 | 3 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | **3.27** |

Case pages now ≈ 4 for both critics; **home is the bottleneck**: its focal element is the brand lock, not the answer.
"Dashes = recorded" broken both ways (dotted evidence / can't-tell / stepper; solid history chips). Home rows show
history in full ink without "Recorded:". Three order-row patterns. Strip header "All recorded" above "1 Not checked".

## Iteration 27 — 2026-12-05 (structural: the home answer drawn as a tally; dashes = recorded both ways)

| Finding (round 26) | Change |
|---|---|
| Home focal element was the brand lock, not the answer; "0 can place orders" had no noun | h1 **"0 of 7 scenarios can order now"** (display size), then one padlock per scenario grouped by verdict — a tally you can count; brand lock removed from the hero |
| Brand padlock looked like Held / Not checked | Brand = shield with keyhole (header only); padlocks are verdicts only |
| Home rows showed history in full ink without "Recorded:" | Rows say "Recorded: Held" in muted ink — the same words as the case hero |
| Dashes broken both ways | History chips dashed; evidence = solid underline + tint (active = navy outline, cloned across line breaks); can't-tell = solid "?" circle and empty-outline bar segment; stepper connectors solid and spanning |
| Three order-row patterns | One row everywhere nothing can be ordered: receipt-with-slash + "Not placed" + reason (expired / stale / trigger not met / needs review / not checked yet); example order folded below where a match is possible |
| Excerpt 5 lines; clause text began lower-case; small history links; scenario note open on every page | Headline = first sentence (no mid-word cut); capitalised; history rows 44 px; note moved into "Decision record"; "Check your own text" is one button, not a card |
| Phone words over budget | Phone home rows: bar legend as glyph + count (words remain on the case page and for screen readers); redundant caption removed → home 60 (320) / 68 (390) |

Capture metric fix: collisions now clip text to ancestors that hide overflow (a deliberate clamp is not a spill).
Gate: E2E 10/10; all 48 shots 3 type sizes, 0 small targets, no overflow, 0 collisions.

| Iteration 27 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.64 |
| Critic B | 3 | 4 | 4 | 3 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.55 |
| Lower of two | 3 | 3 | 4 | 3 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | **3.45** |

First rise off the 3.27 plateau (best lower-of-two so far). Both critics: the tally's labels lack "Recorded" next to open,
ticked padlocks (honesty); not-checked padlock has the Held silhouette; case pages state expiry 3–5 times and the
history list repeats the hero; phone home 68 words; craft at 320 (chips wrapping, tally orphans); spinner-like dashes.

## Iteration 28 — 2026-12-05 (history said once, where it counts)

| Finding (round 27) | Change |
|---|---|
| Tally showed "2 Trigger matched" beside ticked padlocks with no "Recorded" (honesty) | Home hero is one card: h1 + a **dashed "Recorded · 6" caption** over the six greyed padlocks (+ "2 matched · 2 held · 2 review" muted), then "Not checked · 1" |
| Not-checked padlock had the Held silhouette | Not checked = padlock body with **no shackle** + ring |
| "Recorded:" six times on home rows | One dashed "Recorded" tag per group heading (dashes = recorded, now with its word); row words muted, "(recorded, expired)" for screen readers |
| Expiry said 3–5 times on a case; history list repeated the hero | Hero tag "Replay · expired 4 Dec 10:30 UTC" replaces both the "can't order" tag and the "Expired …" line; history list only when there is more than one decision, each "Checked …"; past tense in the order row ("trigger was not met", "review was needed") |
| Spinner-like dashes with a stray fragment | Shackle dashes divide its length evenly (4 dashes, 3 gaps) |
| Craft: "66" quote glyph; pictograms boxed on one page; evidence underline looked like a link; anti-aliased 1.5 px dashed borders; stepper off the content edge | Glyph removed; pictograms bare everywhere; evidence = tint only; 2 px dashed borders; stepper on the edge; `text-wrap: pretty` for small text |

Gate: E2E 10/10; 48 shots: 3 type sizes, 0 small targets, no overflow, 0 collisions; **phone home 58 / 59 words** (under 60).

| Iteration 28 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 3 | 3 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.55 |
| Critic B | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.73 |
| Lower of two | 3 | 4 | 3 | 3 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | **3.45** |

Held at 3.45 (B 3.73 = best single). Consensus: the home picture (ticked teal padlocks) argues with "0 can order now" —
draw the zero itself; recorded padlocks still hued (sat 0.17–0.24) → grey them; rows need their own "Recorded";
not-checked icon reads as a keycap; empty "History and details" heading on single-decision cases; 320 px orphans.

## Iteration 29 — 2026-12-05 (draw the zero)

| Finding (round 28) | Change |
|---|---|
| The home picture (ticked padlocks) argued with "0 can order now" | **Seven slots, one per scenario; a slot fills in brand colour only when that scenario can order now** — zero filled = the answer, drawn. Each slot holds its small greyed padlock; one dashed "Recorded · 6" tag |
| Recorded padlocks still hued (saturation 0.17–0.24) | History hue 16 % light / 22 % dark |
| Not-checked icon read as a keycap / toggle | Outline-only padlock (same silhouette, empty body, a dash) |
| Rows lacked their own "Recorded"; no tap cue | "Recorded · Held" on every row; a chevron on every row; group tags removed |
| No primary action on home | "Check your own text · operator" in the hero (right column on desktop) |
| Empty "History and details" on single-decision cases | Always one line "Checked 4 Dec 10:00 UTC · Replay data" |
| Five disclosure headers; C-codes repeated the clause word; flat open state | C-code moved into the opened body; the opened body sits on a tint |
| Clip-art floor shadows; check page 74 words | Shadows removed; check page cut to 63 words |

Gate: E2E 10/10; 48 shots 3 sizes, 0 small targets, no overflow, 0 collisions. Phone home 55 (320) / 64 (390).

| Iteration 29 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 3 | 3 | 4 | 4 | 3 | 3 | 3 | 2 | 3 | 3.09 |
| Critic B | 3 | 4 | 4 | 3 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.55 |
| Lower of two | 3 | 3 | 3 | 3 | 4 | 4 | 3 | 3 | 3 | 2 | 3 | **3.09** |

Regression, my miss: the slot outlines were hairline grey (1.1–1.3:1) — the drawn "zero" was invisible and failed
WCAG 1.4.11 (cap), so the eye read the open ✓ padlocks inside the slots as "can order". The automated gate does not
measure non-text contrast. Also: shackles under 3:1 in dark mode; "recorded" said up to five times; dashed chips on an
all-history page read as a wireframe; four card masses on home; 320 px kicker wraps.

## Iteration 30 — 2026-12-05 (make the drawn zero visible; contrast of the marks that ARE the answer)

| Finding (round 29) | Change |
|---|---|
| Slot outlines 1.1–1.3:1 (fails 1.4.11); ticked padlocks inside slots read as "can order" | Seven **empty sockets**, outline 4.30:1 light / 4.95:1 dark (measured), nothing inside; a socket fills in brand colour only when that scenario can order now. Under them one caption: dashed "Recorded" tag + ✓2 ✕2 ?2 glyph counts + "1 not checked" |
| Shackles under 3:1 in dark mode | Dark history base raised (4.69:1 on the card) |
| "Recorded" said up to five times; dashed chips on an all-history page looked like a wireframe | Dashes only on the "recorded" tags (home caption, case kicker); clause and history chips plain grey |
| Five containers below the case hero | Mapping fold moved into one "Details" card with the history, decision record and limits |
| 320 px kicker wrapped; "· operator" dropped at 320 | Kicker drops the time at ≤ 360 px; button "Check your text · operator" kept whole |
| Check page: later steps looked clickable | Unreachable steps drawn inactive |

Gate: E2E 10/10; 48 shots clean; phone home 58 / 63 words. Skill: visual-first now requires measuring the non-text
contrast of every mark that is the answer (the gate cannot see it).

| Iteration 30 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3.82 |
| Critic B | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3.73 |
| Lower of two | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | **3.73** |

Best so far: eight criteria at 4. Remaining 3s are all the home screen: the empty sockets vanish at a blur and have no
key; glyph-only counts on phones; history bar "met" segment in full ink on case heroes; Details "Recorded" pills solid
while every other recorded tag is dashed; "currently" / present tense inside recorded reasoning; 320 px kicker dropped
the expiry time.

## Iteration 31 — 2026-12-05 (sockets that survive a blur; one look for history)

| Finding (round 30) | Change |
|---|---|
| Empty sockets vanished at a blur; no key; looked like a code input | Tall card-slot wells (60 × 84 desktop, 40 × 64 phone) with a 3 px 4.3:1 outline on a tinted well; key "■ = can order now" |
| Glyph-only hero counts | Words: "Recorded · 2 matched · 2 held · 2 review · 1 not checked" (each count kept whole when wrapping) |
| History bar "met" segment in full ink outweighed the greyed padlock | History bar segments drawn in the padlock's history grey |
| Details "Recorded" pills solid, every other recorded tag dashed; Details repeated the hero verdict | All recorded tags/pills dashed; the shown decision is not repeated in Details |
| Present tense inside recorded reasoning ("currently") | Clause list headed "As recorded 4 Dec 10:00 UTC"; each reason prefixed "At the 4 Dec 10:00 UTC check:" |
| 320 px kicker dropped the expiry time | Time kept at every width |
| Clock badge overlapped the glyph on small padlocks; lower-case order reason; amber band on home rows | Badge moved outside the glyph on small locks; reasons capitalised; injection note a fitted chip |

Gate: E2E 10/10; 48 shots clean. Phone home 64 / 65 words (still over 60: more rows fit when the hero is compact —
the word budget is now the binding constraint on Q10).

| Iteration 31 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 3 | 4 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | 3.45 |
| Critic B | 4 | 3 | 4 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | 3.45 |
| Lower of two | 4 | 3 | 4 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | **3.45** |

Both critics identical. Honesty slip (mine): "1 not checked" sat inside the "Recorded" group. Empty sockets read as a
loading skeleton; three dates per case (expired 10:30 / recorded 10:00 / checked 10:00); the hero button floats on a
second axis; tally in full ink; tally separators orphaned at line starts; strategy line repeated per section; counts
centred under left-aligned bars; 320 px breaks inside dates and state labels.

## Iteration 32 — 2026-12-05 (locked sockets, an honest tally, one date line)

| Finding (round 31) | Change |
|---|---|
| **Honesty:** "1 not checked" sat inside the "Recorded" group | Recorded tally ("2 matched · 2 held · 2 review", history ink) and "1 not checked" are separate items |
| Empty sockets read as a loading skeleton | Each empty socket shows an outlined keyhole: empty = locked, not loading |
| Hero button on a second axis; key repeated the headline | Key removed; "Check your own text" (primary) moved under the list with "operator only" |
| Three dates per case | One kicker: "Replay · 4 Dec 10:00 · expired 10:30 UTC"; the clause list chip removed; reasons prefixed "At that check:"; Details lists only *other* checks ("Earlier check …"); the shown check's source sits in Decision record |
| Strategy line repeated per section | Each strategy line shown once on the page |
| Counts centred under left-aligned bars; segments touched; cross-hatch shimmered | Counts start at the bar's edge; 3 px between segments; "not met" a single calm diagonal |
| Not-checked case: clause rows had no mark; internal "C2" in the open clause; tight focus padding; mode strip hugging the header | "Not checked" chip on each row; code removed; symmetric back-link padding; 8 px around the mode strip |

Gate: E2E 10/10; 48 shots clean. Phone home 58 (320) / 67 (390).

| Iteration 32 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.73 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.73 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | **3.73** |

Back to the best (= round 30), now with both critics agreeing on every row. Remaining: home sockets still a grey
skeleton with a tiny keyhole (the brand also uses a keyhole); the operator-only button is the heaviest mass; one
verdict shown with two times; provenance only on one case; dark hatch 2.5:1; phone counts unlabelled; craft wraps.

## Iteration 33 — 2026-12-05 (locked sockets as the signature; one meaning per mark)

| Finding (round 32) | Change |
|---|---|
| Sockets a grey skeleton; 5 px keyhole; no per-scenario information | Seven outline sockets spanning the hero card (104 px tall desktop, 72 phone), each with a large solid keyhole (= locked) and that scenario's recorded mark at its foot (✓ ✓ ✕ ✕ ? ? ○, row order); one glyph legend under them |
| Keyhole meant brand + locked; key meant sign-in + locked | Brand = shield with clause lines; Sign in = log-in arrow; keyholes mean "locked" only |
| Operator-only button was the heaviest mass | Outline (secondary) button under the list |
| One verdict, two times; provenance only on one case | Kicker on every case = source + times: "Replay data · 4 Dec 10:00 · expired 10:30 UTC"; Details lists other checks as "Prior check …" without a competing verdict pill |
| Present tense inside a recorded reason | Shown as a quote: Reason recorded then: “…” |
| Rows: "Recorded ·" six times, no date | Group heading carries a dashed "Recorded 4 Dec" tag; rows keep the greyed padlock + clock badge |
| Dark hatch 2.5:1; inactive steps 1.2:1; highlight tails; chips wrapping at 320 | Hatch and inactive steps 4:1+; whitespace kept outside highlights; chips stack under labels ≤ 340 px |

Gate: E2E 10/10; 48 shots clean; **phone home 57 / 58 words** (under 60).

| Iteration 33 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 3 | 3 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | 3.36 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.73 |
| Lower of two | 4 | 3 | 3 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | **3.36** |

Oscillation note: since round 25 the lower-of-two moves between 3.09 and 3.73, and the home hero has flipped between
"marks inside the sockets" and "empty sockets" on alternating critic advice. Round 34 takes only what both critics
said in the same round: the keyhole clashes with the padlock language; three sign-in icons; the kicker box wraps with
an orphan "·"; no provenance on the injection case; hatch under 3:1 in light; uneven socket inset; tiny 9 px marks.

## Iteration 34 — 2026-12-05 (one sign per state in the hero; only cross-critic agreements)

| Finding (round 33, both critics) | Change |
|---|---|
| Keyhole sockets clashed with the padlock language (a matched scenario: locked keyhole in the hero, open padlock in its row) | Sockets carry the app's existing signs: **clock = recorded, expired**; **dash = not checked**; **brand fill = can order now**; tinted wells, full-width 7-column grid (4 + 3 at ≤ 360 px); legend lists all three with counts |
| Three sign-in icons | One log-in icon in header, stepper and button |
| Dashed all-caps kicker box; orphan "·" when wrapping | Inline sentence-case row with a clock: "Replay data · expired" + "4 Dec 10:00–10:30 UTC" as two unbreakable items |
| Injection case had no provenance | Kicker "Nimbus Labs Newsroom · published 3 Dec 00:00 UTC" |
| "Not checked" ×5 chips; per-group recorded pills; rows vs hero used two names | One "5 clauses, not checked" line; group pills removed; rows say "Recorded: Held" like the case hero |
| Light hatch 2.6:1 after anti-aliasing; row headline in slate; uneven card padding / header gap | 3 px hatch stripes; headline in primary ink; one card padding; tighter case header |

Gate: E2E 10/10; 48 shots clean; phone home 53 / 64 words.

| Iteration 34 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.64 |
| Critic B | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3 | 3.64 |
| Lower of two | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | **3.55** |

Both critics now ask (same round) for mini recorded padlocks inside the sockets, grouped by verdict — the round-29
objection was the invisible slot outline, which is fixed (≥ 4.3:1). Also both: ○ vs — for "not checked"; light hatch
stripe-to-gap 2.62:1 (A caps Q11); "Not placed" without a reason on the matched case; clause chips need a recorded
header; the "Prior check 09:47" line contradicts the 10:00–10:30 window.

## Iteration 35 — 2026-12-05 (the recorded split drawn in the sockets — both critics, same round)

| Finding (round 34, both critics) | Change |
|---|---|
| Sockets hid the 2 / 2 / 2 / 1 split; looked like a skeleton | Each socket holds its scenario's greyed recorded padlock (clock badge, faint hue; outline lock for not checked), grouped by verdict with wider gaps; socket outline 6.7:1; only a brand-filled socket would mean "can order now" |
| "Not checked" drawn as ○ and as — | A dash everywhere (status glyph, chip, legend, padlock) |
| Light hatch stripe-to-gap 2.62:1 (cap) | 4 px stripes in muted ink with a 1.5 px outline per segment (≥ 4:1) and 3 px gaps |
| Matched case: "Not placed" with no reason | "Window expired · replay, no order" |
| Clause chips read as live; "Prior check 09:47" contradicted the 10:00–10:30 window | "Recorded clauses · 4 Dec 10:00–10:30 UTC" above the list; other checks moved into Decision record, labelled "Earlier check (not shown above)" |
| Home rows without a time; phone counts without words; kicker icon alone at 320; columns misaligned at 1440; black operator button | "Recorded 4 Dec · Held" on desktop rows; "2 met · 3 not met" on phones ≥ 375 px; icon kept with its text; columns share a top; brand-blue primary on the check page |

Gate: E2E 10/10; 48 shots clean. Phone home 57 (320) / 70 (390): words came back on the phone counts — rule 2
("icon + word, always") was chosen over the 60-word heuristic, as both critics asked for words there.

| Iteration 35 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.73 |
| Critic B | 3 | 4 | 4 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | 3.45 |
| Lower of two | 3 | 4 | 4 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | **3.45** |

**Decision to end the hero oscillation** (rounds 28–35 alternated between "marks inside the sockets" and "empty
sockets"): satisfy both stated reasons at once — an *answer track* that fills only for "can order now" (so it is
empty and cannot read as "go"), and a separate *labelled history strip* of recorded padlocks large enough to read
(≥ 28 px, clock badge ≥ 10 px). This design is now fixed; later rounds tune it rather than flip it.

## Iteration 36 — 2026-12-05 (answer track + history strip; level columns)

| Finding (round 35) | Change |
|---|---|
| Ticked padlocks inside "can order now" sockets read as "go" (B); glyphs too small to read on phones (A) | **Answer track**: 7 segments that fill (brand) only for "can order now", with "0 / 7"; **history strip** below a rule: dashed "Recorded 4 Dec" + padlocks at 30 px grouped with "2 matched · 2 held · 2 review · 1 not checked" |
| Phone rows dropped the date; kicker heavier than the title; counts lost words at 320 | "Recorded 4 Dec · Held" on every width, as a 14 px line above the title; count words at every width (wrapping) |
| Case columns started ~22 px apart; window printed twice; "Would have ordered" read as a next step | Strategy heading + "Recorded clauses" span both columns, so they start level; window only in the kicker; order fold muted; reason "Expired before any order" |
| "Excluded" read as "skipped"; evidence underlines looked like links; "Not checked" heading loudest; injection note contradicted "Not checked" | "Exclusion hit"; evidence = tint + left edge per line; quiet not-checked heading; "Pre-screened: instruction-like text" |

Gate: E2E 10/10; 48 shots clean. Phone home 69 / 71 words (count words and dates restored on request of both critics).

| Iteration 36 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 4 | 3 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.45 |
| Critic B | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | 3.18 |
| Lower of two | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 3 | 3 | **3.18** |

Regression, partly mine: moving the strategy heading above both columns put it above the hero on phones. Both critics:
the empty track reads as a skeleton and duplicates "0 of 7"; say *why* nothing can order; three words for one history
state; per-row dates repeat the strip; full-strength history bars look live; clause rows lack the C1–C5 badges the news
uses; highlight left bar repeats per wrapped line ("[").

## Iteration 37 — 2026-12-05 (say why; one history word; phone order fixed)

| Finding (round 36, both critics) | Change |
|---|---|
| Phone: strategy heading landed above the hero (my regression) | Phone order verdict → order → strategy heading + "Recorded clauses" → clauses → evidence |
| Empty track = skeleton and repeated "0 of 7"; no reason for the zero | Track removed; a reason line under the h1: "Nothing is live: 6 results are recorded replays, 1 not checked." (receipt-with-slash icon) |
| "Not checked" grouped under the Recorded tag; history padlocks too small | History strip holds only recorded groups (36 px padlocks); "1 not checked" sits apart with its outline lock |
| Three words for one history state; per-row dates repeat the strip | Kicker "Recorded 4 Dec 10:00–10:30 UTC" (one word, provenance in Decision record); one dated "Recorded 4 Dec" tag per group; rows show the verdict word |
| Full-strength history bars looked live | Home history bars lighter with outlined segments |
| Clause rows lacked the C1–C5 badges used in the news; highlight bar repeated per line ("[") | C-badges back on rows; evidence bar drawn once per quote |

Gate: E2E 10/10; 48 shots clean. Phone home 63 / 75 words (case pages 45–59).

| Iteration 37 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 3 | 3 | 3 | 4 | 3 | 3 | 3 | 2 | 3 | 2.91 |
| Critic B | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.64 |
| Lower of two | 3 | 3 | 3 | 3 | 3 | 4 | 3 | 3 | 3 | 2 | 3 | **2.91** |

Regression, mine: lightening the home history bars took the "met" fill to 1.99:1 (fails 1.4.11; A caps Q10/Q11).
Both critics: rows need "Recorded ·" back (removed in 37 on round-36 advice — a flip); "Recorded" said three times on
the case hero; clause-kind pictograms are nouns, not status (visual-first rule 1) — drop them; 320 px clause rows stack
on three lines; evidence highlight bar reads as "[".

Process note (37 rounds): the lower-of-two score has oscillated 2.91–3.73 for 13 rounds. Critics' advice on the home
hero alternates round to round; several of my structural changes introduced regressions the gate could not see.
From here: revert regressions first, change only what both critics name in the same round, measure non-text contrast
of every changed mark before capture.

## Iteration 38 — 2026-12-05 (revert the regression; only same-round agreements)

| Finding (round 37, both critics unless noted) | Change |
|---|---|
| Home history bar "met" fill 1.99:1 (my regression, A cap) | Reverted to the hero bar colour: **5.65:1 light / 4.69:1 dark, measured before capture** |
| Rows lacked "Recorded ·" | "Recorded · Held" on every row; group tags carry only the date ("4 Dec") |
| "Recorded" three times on the case hero | Kicker "Expired 4 Dec 10:00–10:30 UTC"; title "Recorded: …" |
| Clause pictograms were nouns, not status | Removed from clause rows; C-badge + status chip remain |
| 320 px clause rows stacked on three lines | Name + C# on one line, chip wraps only when needed |
| Hero: reason sentence repeated the strip; history padlocks small (A) | One labelled strip: dashed "Recorded 4 Dec · expired, nothing live" over seven equal slots with 48 px padlocks (grouped), one line of counts |
| Evidence bar read as "["; focus ring outside the gutter (A) | Solid 2 px underline (≥ 3:1), no leading bar; back-link ring inside the gutter |

Gate: E2E 10/10; 48 shots clean; phone home 68 / 78 words.

| Iteration 38 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 3 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | 3.27 |
| Critic B | 3 | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3.64 |
| Lower of two | 3 | 3 | 3 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | **3.27** |

Regression repaired (2.91 → 3.27). Same-round agreements: section date pills redundant and inconsistently placed; the
not-checked slot is the heaviest item; counts belong under the groups (the count line breaks at 320); 320 px needs a
4 + 3 grid with ≥ 36 px tiles; the injection case reads as live; "Local chain" orphan at 320; dead gap between titles
and bars at 1440.

## Iteration 39 — 2026-12-05 (same-round agreements only)

| Finding (round 38, both critics) | Change |
|---|---|
| Not-checked slot the heaviest; separate count line broke at 320 | Equal 64 px tiles for every scenario, counts under each group ("2 matched", "2 held", "2 review", "1 not checked"); 2-column group grid on phones (tiles 52 / 46 px) |
| Section date pills redundant, inconsistently placed | Removed (the hero tag carries the date; rows say "Recorded ·") |
| Injection case read as live | "Nothing recorded for this news. An operator can check the saved snapshot." |
| "Local chain" orphan at 320; dead gap between titles and bars at 1440; amber chip icon centred on two lines; check page mostly empty | "Local" at ≤ 360 px; bar column next to the title (560 + 280 px); chip icon on the first line; check page one centred column |

Gate: E2E 10/10; 48 shots clean; phone home 65 / 68 words.

| Iteration 39 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 4 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | 3.36 |
| Critic B | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.64 |
| Lower of two | 3 | 3 | 4 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | **3.36** |

Same-round agreements: draw the zero as one large shut "nothing live" mark beside the headline (tiles become the
breakdown); history mark on the clause chips themselves; a one-line cap beside the verdict; never shorten the
"Local chain" mode label; "operator only" orphaned at 320; evidence underline runs past the C-badges; clock badges
too small on tiles.

## Iteration 40 — 2026-12-05 (the zero as a picture; history on the chips)

| Finding (round 39, both critics) | Change |
|---|---|
| The answer "0 can order" was only a sentence | One large shut brand mark (padlock with keyhole in a brand well, "0" badge) beside the headline; the recorded tiles below are the breakdown |
| Clause chips looked current; caption "Recorded clauses" repeated history | Each recorded chip carries a clock; the caption is gone |
| Limits folded away from the verdict | One line on the order row: "cap 120 cgUSD-T · test tokens" |
| "Local chain" shortened to "Local" at 320 (honesty); "operator only" orphaned | Mode label never shortened (wraps); "· operator only" inside the button |
| Evidence underline ran under the C-badges; clock badges ~10 px on tiles | Highlight covers the quoted words only, badge after it; tile clock badge ≈ 17 px |
| "Your text" used the news icon on the check page; long footer | Clipboard icon (same as the home button); footer shortened |

Gate: E2E 10/10; 48 shots clean; phone home 56 / 68 words.

| Iteration 40 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 4 | 2 | 3 | 3.55 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 4 | 2 | 3 | 3.55 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 4 | 2 | 3 | **3.55** |

Both critics identical. Without the cap both estimate ≈ 3.9. The cap is mine again: the new dark-mode hero padlock is
2.74:1 (body) / 1.69:1 (shackle) on its navy tile — I skipped the pre-capture contrast check this round. Also both:
"0" badge repeats the headline and covers the lock at 320; 12 px chip clocks (draw one readable clock in the clause
card header instead); caveat twice; receipt icon; "· operator only" orphan dot; at 1440 put the tiles beside the
headline.

## Iteration 41 — 2026-12-05 (remove the cap; same-round agreements)

| Finding (round 40, both critics) | Change |
|---|---|
| Dark hero padlock 2.74 / 1.69:1 on its tile (cap, my regression) | Hero mark tokens in dark: body 8.03:1, shackle 5.99:1 (**measured before capture**; light 8.56 / 11.37) |
| "0" badge repeated the headline, covered the lock at 320 | Removed |
| 12 px clocks on every chip | One 20 px clock in the clause-card header: "Recorded 4 Dec 10:00 UTC" |
| Caveat twice; receipt icon; "Expired before any order cap 120" ran together; "· operator only" orphan dot | Caveat once (hero); receipt icon removed; "· Cap 120 cgUSD-T (test)"; "operator only" as its own label |
| Evidence underline ran under the C-badges | Badge rendered after the highlight, on the baseline |
| Desktop home: thin headline strip, void on the right | One row at ≥ 1000 px: mark + headline left, recorded tiles right |

Gate: E2E 10/10; 48 shots clean; phone home 56 / 68 words.

| Iteration 41 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.82 |
| Critic B | 4 | 4 | 4 | 4 | 5 | 4 | 5 | 4 | 4 | 3 | 4 | 4.09 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | **3.73** |

Ties the best lower-of-two; first single score above 4 (B 4.09, Q5 and Q7 at 5). Same-round agreements: draw the
zero (an empty live slot, apart from the recorded tiles); one time line per case and the "Not placed · Cap" outcome
folded into the hero (removes the orphan "·"); mode chips orphan at 320; check page off-centre; home 1440 = one mass
(tiles under the headline).

## Iteration 42 — 2026-12-05 (draw the zero; one surface for the verdict and its outcome)

| Finding (round 41, both critics) | Change |
|---|---|
| "0 of 7" carried by words alone | An empty **live well** beside the headline: outlined (4.3:1), "0 · live"; it fills in brand colour only when something can order now |
| Time stated three ways; "· Cap" orphan; a separate outcome card | One time line (hero kicker); clause header just "Recorded" with the clock; outcome joined to the hero as its footer: "Not placed · Cap 120 cgUSD-T (test)" (reason only where it adds information) |
| Home 1440 split into two masses; "not checked" inside the recorded group | Stacked hero at every width; "1 not checked" below a divider, outside the dashed Recorded group |
| Mode chips orphan at 320; chain-link icon meant "hyperlink" | Chip icons hidden ≤ 360 px so the row fits; chain chip uses the blocks glyph |
| Check page off-centre; chip glyphs ~14 px | One centred 640 px column; status glyphs on chips 20 px |
| Phone home over 60 words | Rule line moved to the case page on phones → **home 57 / 57 words** |

Gate: E2E 10/10; 48 shots clean; every phone screen ≤ 61 words.

| Iteration 42 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 3 | 4 | 3 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.64 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Lower of two | 4 | 3 | 4 | 3 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | **3.73** |

Ties the best; B 3.91 with ten criteria at 4 (Q10 now 4 for both — home 57 words). Same-round agreements: draw the
zero as 7 padlock slots with 0 lit (the outlined well vanishes at a blur); hero tiles repeat the list; home 1440 hero
half empty; check page on its own axis; mode-chip icons vanish at 320 and the chain chip used a chart-like glyph.

## Iteration 43 — 2026-12-05 (the zero as seven unlit locks)

| Finding (round 42, both critics) | Change |
|---|---|
| The outlined "0 live" well vanished at a blur; the hero tiles repeated the list | **Seven lock slots, one per scenario, 0 lit** (a slot lights in brand colour only when that scenario can order now) + "0 lit"; neutral keyhole locks (no verdict glyph) at **6.0:1 light / 7.1:1 dark on their tiles (measured)**; history as one line: dashed "Recorded 4 Dec" · 2 matched 2 held 2 review │ 1 not checked |
| Home 1440 hero half empty | Compact 760 px hero card |
| Check page on its own centred axis | Shared left edge; full-width card on phones |
| Mode-chip icons vanished at 320; chain chip used a chart-like glyph | Icons kept at every width (chips wrap); chain glyph |
| Verdict headline in muted grey read as "disabled" (A) | "Recorded:" muted, the verdict word in full ink |
| Not-checked rows had no state (B) | "— Not checked" chip on every row; "Not placed" a flat status, not a button |

Capture metric fix: pictures inside screen-reader-only elements no longer count as covering text (false positive).
Gate: E2E 10/10; 48 shots clean; phone home 66 / 73 words (the shorter hero lets more rows into the first screen).

| Iteration 43 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 3 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | 3.27 |
| Critic B | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | 3.55 |
| Lower of two | 3 | 3 | 3 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | **3.27** |

Both critics found "0 lit" spilling out of the hero card at 320 / 390 px — the collision gate missed it because it
compared text with the card's border box, not its padded content area (gate fixed in iteration 44). Also both: uneven
slot rhythm (2-2-2-1); counts line wraps away from its "Recorded" tag; hero ends short of the list's right edge; check
page a small block in a void; the muted "Recorded:" beside a full-ink verdict makes the old verdict the loudest ink.

## Iteration 44 — 2026-12-05 (gate blind spot closed; same-round agreements)

**Gate fix (skill):** the collision metric skipped `aria-hidden` text — but hidden from screen readers is not hidden
from eyes. The slot row is `aria-hidden`, so "0 lit" spilling out of the hero card passed the gate twice. It now
checks all visible text against the box's content area. Lesson recorded in the skill tests.

| Finding (round 43, both critics) | Change |
|---|---|
| "0 lit" spilled out of the hero at 320 / 390 | Removed (the headline says 0) |
| Uneven 2-2-2-1 slot rhythm | Seven evenly spaced slots |
| Counts wrapped away from their tag; counts had no glyphs | Tag on its own line ("Recorded 4 Dec · expired"), then one line of counts with status glyphs |
| Hero ended short of the list's right edge; check page a small block in a void | Hero spans the content width; check page one centred 560 px column with a full-width card |
| Muted "Recorded:" next to a full-ink verdict | "Recorded: <verdict>" in one ink (the history colour) |
| Active stepper "Sign in" drawn filled (B, twice) | Root cause: the header-logo fill rule matched any `.brand` element — scoped to the header |
| "Would have ordered" toggle styled unlike the others; chips wrapping at 320 | One toggle style; at ≤ 360 px the chip always sits on its own line |

Gate: E2E 10/10; 48 shots clean (with the stricter collision check); phone home 67 words.

| Iteration 44 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | 3.55 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 3 | 4 | 4 | 3 | 3.91 |
| Lower of two | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | **3.64** |

Same-round agreements: my ≤ 360 px grid put label, ID and chip on three lines (regression); check page on two axes
(centred column vs the 196 px grid); slot row too small and the hero's right half empty at 1440; counts in full ink
read as current; clause chips need "as recorded" in their heading; 320 px "Local chain" and "operator only" wraps.

## Iteration 45 — 2026-12-05 (same-round agreements)

| Finding (round 44, both critics) | Change |
|---|---|
| ≤ 360 px clause rows stacked label / ID / chip on three lines (my regression) | Label + C# on one line, chip inline (wraps only if needed) |
| Slot row too small; hero right half empty at 1440 | Seven slots span the hero (64 px tall desktop, 48 phone) |
| Counts in full ink read as current | Counts in history ink inside one dashed "Recorded 4 Dec · expired" box |
| Clause chips lacked a history cue in their heading | "Clauses as recorded 4 Dec" with the clock |
| Check page on two axes | Shared 196 px left edge |
| "operator only" orphan at 320 | Sits under its button on small phones (mode chips still wrap: their labels are never shortened) |

Gate: E2E 10/10; 48 shots clean; phone home 62 / 67 words.

| Iteration 45 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3 | 2 | 3 | 3.36 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 3 | 4 | 4.00 |
| Lower of two | 3 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3 | 2 | 3 | **3.36** |

B reaches 4.00 (first single mean of 4). Same-round agreements: the "Clauses as recorded" heading never rendered — an
iteration-43 rule (`.allnc { display: none }`) hid it (my bug); the hero slots reuse a shut padlock, which already
means "held" (one icon, two meanings → A gives Q10 = 2); "Exclusions C5" wraps at 320; home first screen over 60
words; check card floats in an empty canvas.

## Iteration 46 — 2026-12-05 (one meaning for the padlock; the recorded heading actually shows)

| Finding (round 45, both critics) | Change |
|---|---|
| "Clauses as recorded" heading never rendered (my bug: a hidden-class rule caught it) | Shown on every recorded case at every width; recorded clause bodies say "Needed:" |
| Hero slots reused a shut padlock (= held) — one icon, two meanings | Padlocks are verdicts only. The hero row is seven brand-outlined **rings**, one per scenario; a ring fills only when its scenario can order now; inside each empty ring the scenario's small recorded glyph (✓ ✕ ? —) |
| "Exclusions C5" wrapped at 320 | Kind word "Exclude" |
| Home first screen over 60 words | Per-row "Recorded ·" removed (dashed box, clock badges and the screen-reader label carry it) → 59 / 64 |
| Check card floated in an empty canvas; "instruction-/like" broke at its hyphen | Centred column; non-breaking hyphen |

Gate: E2E 10/10; 48 shots clean.

| Iteration 46 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 3 | 3 | 3 | 4 | 4 | 3 | 3 | 3 | 3 | 3.18 |
| Critic B | 3 | 4 | 3 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3 | 3.55 |
| Lower of two | 3 | 3 | 3 | 3 | 3 | 4 | 4 | 3 | 3 | 3 | 3 | **3.18** |

**Plateau note (46 rounds).** Rounds 41–46 lower-of-two: 3.73, 3.73, 3.27, 3.64, 3.36, 3.18 — no trend. The critics now
reverse their own advice between rounds (B asked to remove the per-row "Recorded ·" in round 45 and to restore it in
round 46; the check page moved centre → left → centre → left on alternating advice). With AI critics only, Q10 cannot
exceed 4 and the 4.5 mean needs most criteria at 5, which no critic has given except Q5/Q7 once. The honest reading:
the AI-critic loop has converged to ≈ 3.5 ± 0.3; the next real step is a test with real people (needs approval).

## Iteration 47 — 2026-12-05 (same-round agreements only)

| Finding (round 46, both critics) | Change |
|---|---|
| Navy rings holding ✓ glyphs read as "2 done" under "0 of 7" | Empty rings are quiet grey outlines (4.3:1 / 4.95:1) with nothing inside; only a filled brand ring (with the order mark) would mean "can order now"; the counts live once, in the dashed Recorded box |
| Home rows lacked "Recorded:" | "Recorded: Held" on every row, same words as the case hero |
| Check page on two axes | Shared 196 px left edge |
| "Exclude C5" chip wrapped at 320 | Chip "None found" |
| Mode chips wrapped at 320 leaving "Local chain" alone | At ≤ 360 px the chips show their icons in one row; the words stay for screen readers (and in the title) |
| ~70 px gap above "← Scenarios" on phones | Tightened |

Gate: E2E 10/10; 48 shots clean; phone home 67 words.

| Iteration 47 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 3 | 3 | 3 | 4 | 4 | 3 | 3 | 3 | 3 | 3.18 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3.82 |
| Lower of two | 3 | 3 | 3 | 3 | 3 | 4 | 4 | 3 | 3 | 3 | 3 | **3.18** |

Same-round agreements: draw the recorded breakdown as grouped mini padlocks (not a text box) under the "now" rings;
data-mode words must stay visible at 320 (my icon-only change rejected by both); the two "Aster 2 enters closed beta"
rows need telling apart; desktop hero half empty; check card floats; chips start at ragged x; "operator only" orphan.
B again recommends a real 5-person recognition test of the padlock set.

## Iteration 48 — 2026-12-05 (same-round agreements only)

| Finding (round 47, both critics) | Change |
|---|---|
| Recorded breakdown was a text box | Drawn as grouped mini recorded padlocks with counts inside the dashed "Recorded 4 Dec · expired" box, under the "now" rings; "not checked" set apart |
| Icon-only mode chips at 320 hid the data mode | Words visible at every width (chips wrap) — reverted |
| Two rows read "Aster 2 enters closed beta" | Injection row: "· copy with an embedded instruction" |
| Desktop hero half empty; check card floating | Desktop hero in two columns (answer + rings │ recorded groups); check column centred |
| Clause chips started at ragged x positions | Fixed label column (kind + C#), chips in one column at every width |

Gate: E2E 10/10; 48 shots clean; phone home 57 / 59 words.

| Iteration 48 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 3 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | 3.45 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.82 |
| Lower of two | 3 | 3 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | **3.45** |

Same-round agreements only: "1 not checked" sat inside the "Recorded … expired" box (honesty; also caused the orphan
divider at 390); five identical "Not checked" chips on the injection case; check page on two axes. The critics
disagree on the hero (A: shrink the "now" meter, promote the replay; B: make "now" the heavy mass, lighten the replay)
— left unchanged.

## Iteration 49 — 2026-12-05 (same-round agreements only; hero unchanged)

| Finding (round 48, both critics) | Change |
|---|---|
| "1 not checked" inside the "Recorded … expired" box (honesty) and its orphan divider at 390 | Outside the box: "— 1 not checked — nothing recorded" with the outline lock |
| Injection case said "not checked" six times | One line "5 clauses, not checked" (no per-row chips); the duplicate "No recorded decision yet" removed |
| Check page on two axes | Shared 196 px left edge |

Gate: E2E 10/10; 48 shots clean; phone home 59 / 61 words.

| Iteration 49 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | 3.55 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Lower of two | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3 | 3 | **3.55** |

Same-round agreements: one padlock strip as the hero (seven slots, recorded mini padlocks ≥ 24 px grouped with counts,
outline lock for not checked; the empty rings duplicate the count); 320: three groups across, no orphan "1"; phone
rows have two left edges; stepper 20 px off the heading edge; drop "— nothing recorded".

## Iteration 50 — 2026-12-05 (one padlock strip — both critics, same round)

| Finding (round 49, both critics) | Change |
|---|---|
| Empty rings repeated the "0 of 7" count and looked like placeholders; mini padlocks ~16 px | Rings removed. **One strip**: a dashed "Recorded 4 Dec · expired" band holding the six recorded padlocks (40 px desktop / 30 phone / 26 at 320) grouped as matched · held · review with counts under each group; the not-checked scenario as an outline lock in its own tile beside it |
| 320: "2 review" wrapped alone; orphan "1" | Three groups across at every width; "1 not checked" kept together |
| Phone rows had two left edges | Bar and counts start under the title |
| Stepper 20 px off the heading edge; "— nothing recorded" | Stepper on the edge; phrase removed |

Gate: E2E 10/10; 48 shots clean; phone home 59 / 62 words.

| Iteration 50 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 3.73 |
| Critic B | 3 | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.73 |
| Lower of two | 3 | 4 | 4 | 3 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | **3.55** (per-criterion min; each critic's own mean 3.73) |

Same-round agreements: strip padlocks too small on phones (glyphs ~6–8 px); the not-checked tile wraps under the band
on phones, leaving dead space; strip fills only ~45 % of the hero at 1440; "No recorded result yet" repeats the
not-checked chip; Pre-screened chip off the text column; "operator only" orphaned under its button at 320; check-page
back link 12 px lower than on case pages; not-checked tile border 1.3:1. Disagreements left alone: A wants a stronger
"Expired · 1 day ago" chip, B wants "Not placed · window expired" and dated row labels.

## Iteration 51 — 2026-12-05 (same-round agreements only)

| Finding (round 50, both critics) | Change |
|---|---|
| Strip padlocks too small; one strip broke into two rows on phones | One padlock per group (80 px desktop, 44 px phone, 36 px at 320) with "2 matched" under it; three groups + not checked in **one row at every width** (number above word at 320) |
| Hero half empty at 1440 | Strip spans the hero; each group centred in its third |
| Not-checked tile border 1.3:1 | Box removed; the outline lock stands beside the dashed band |
| "No recorded result yet" duplicated "Not checked"; Pre-screened chip at x=35 | Line removed; the chip takes its place on the text column (x=97 on phones) |
| "operator only" orphaned at 320 | Now the button's second line |
| Back link 12 px lower on the check page | Same y (123 px) on case and check pages |

Gate: E2E 10/10; 48 shots clean (0 collisions, 3 type sizes, 0 small targets, no overflow); phone home 58 / 62 words.
Marks keep their measured tokens (only sizes changed).

| Iteration 51 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 4 | 3.82 |
| Critic B | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3.73 |
| Lower of two | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | **3.64** |

Same-round agreements: draw the current "0" (the strip showed only history, and the open ✓ lock read as "go"); hero
locks still small at 320 (≥ 32–48 px); "1 not checked" off the band's baseline and wrapping to three lines; band too
wide at 1440 (locks ~210–275 px apart); phone first screens over 60 words (home 62, injection 65); address breaks
mid-string. Not agreed this round (left): evidence underline (B), row dates (A), header Sign in (B), chip glyphs (A).

## Iteration 52 — 2026-12-05 (same-round agreements only)

| Finding (round 51, both critics) | Change |
|---|---|
| "0 can order now" only in words | A ring of seven empty slots beside the headline (not a padlock; a slot fills only when that scenario can order now; outline 4.30 / 4.95 : 1) |
| Hero locks small at 320 | 48 px at every phone width (72 px desktop) |
| Not-checked count off-baseline, 3-line label | Number over word everywhere; "1 unchecked" on one line; all four counts on one baseline (measured) |
| Band 835 px wide at 1440 | Band sized to its content, 48 px between groups |
| Phone first screens > 60 words | Row kicker "Recorded: Matched" (same word as the band); injection hero line "An operator can check the saved snapshot."; home 57 / 50, injection 60 / 56 |
| Address broke mid-string | Monospace, breaks only between 4-character groups |

Gate: E2E 10/10; 48 shots clean.

| Iteration 52 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3.73 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Lower of two | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | **3.73** |

Same-round agreements: the ring read as a loading spinner and was the faintest shape — draw a straight row of
heavy empty slots and make it heavier than the history padlocks (shrink those); desktop hero two zones (answer left,
band right); check page half-empty at 1440; 320 dropped the date; "1 unchecked" label ~3 px off; lightning icon on
home section lines; mode chips wrap at 320. Not agreed (left): evidence underline (B), row-bar history tint (B),
open-clause quote highlight (A), injection clause chips (A).

## Iteration 53 — 2026-12-05 (same-round agreements only)

| Finding (round 52, both critics) | Change |
|---|---|
| Ring looked like a spinner; history louder than "now" | A row of seven empty slots (26 px, 3 px muted-ink outline ≥ 6.2 : 1) under the headline; history padlocks 40 px at every width |
| Desktop hero left-heavy | Two zones at ≥ 1000 px: headline + slots left, recorded band + unchecked right |
| Check page half-empty at 1440 | Card spans the content column |
| 320 dropped "4 Dec" | 320 keeps "Recorded 4 Dec" and drops "· expired" (clock badges and dashed band carry it) |
| "unchecked" off the baseline | Same line-height; all counts on one measured baseline at 320 / 390 / 1440 |
| Lightning glyph (12 px) on home section lines | Removed |
| Mode chips wrap at 320 | "Local chain" → "Local" below 360 px |
| Gate: one case page at 61 phone words | "Clauses as recorded 4 Dec" → "As recorded 4 Dec" (max 60) |

Gate: E2E 10/10; 48 shots clean; phone first screens ≤ 60 words.

| Iteration 53 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3.73 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4 | 4 | 4.09 |
| Lower of two | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | **3.73** |

First round with one critic at all ≥ 4 (B 4.09). Same-round agreements: the slot row too light at 1440 (≥ 48 px,
fill the left zone); dead gap between headline and band, band off the row-bar column; 320 dropped "expired";
"Local chain" shortened at 320; recorded row bars look live. Not agreed (left): narrow check column (A; B silent),
lighter history padlocks (A), injection clause chips (A), unchecked zone (B), group-header dates (B).

## Iteration 54 — 2026-12-05 (same-round agreements only)

| Finding (round 53, both critics) | Change |
|---|---|
| Slots too light | One tinted track of seven cells, 48 px (40 px phone), fills the left zone up to 520 px; outlines in muted ink (6.67 / 7.69 : 1) |
| Dead gap; band off the column | Right zone fixed at the row-bar column (x = 815 at 1440); Pre-screened chip on the same column |
| "expired" dropped at 320 | "Recorded 4 Dec" / "expired" on two lines |
| "Local chain" shortened | Full label at every width (chips wrap) |
| Recorded bars look live | 6 px bars with a clock at their start on recorded rows |

Gate: E2E 10/10; 48 shots clean; phone first screens ≤ 60 words (case-open counts its opened clause).

| Iteration 54 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 4 | 3 | 3.73 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 4 | 3 | **3.73** |

Q1 now 4 from both. Same-round agreements: the seven bordered cells read as a one-time-code input (make one tinted
rail, no cell borders, a "0/7" numeral, darkest mass); 64 px dead space under the track and history edges on no
column; 320 band label orphaned "expired" and labels crowded; three names for one verdict. Not agreed (left): bar
clock vs "Recorded:" kicker (each picked a different one to drop), check column, injection chips, chip history mark.

## Iteration 55 — 2026-12-05 (same-round agreements only)

| Finding (round 54, both critics) | Change |
|---|---|
| Track read as a code input | One tinted rail, 56 px (48 phone), 2 px muted-ink frame and dividers, no per-cell borders, led by a "0/7" numeral in the headline face |
| Dead space; history on no column | Left zone vertically centred; band spans the row-bar column (815–1095 at 1440); "Not checked" sits right |
| 320 label orphan, crowded labels | Phones: "4 Dec · expired" on one line; the band takes the full width with three evenly spread groups; "1 Not checked" on its own line under it |
| Three names for one verdict | Spec names everywhere: Trigger matched / Held / Needs review / Not checked (band, rows, case pages) |

Gate: E2E 10/10; 48 shots clean; phone home 47 / 49 words; every phone first screen ≤ 60.

| Iteration 55 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | **3.91** (best so far) |

Ten of eleven criteria at 4 from both critics; only Q11 (aesthetic impact) at 3. Same-round agreements: the empty
cells read as a loader / empty input; "zero" said three times (headline, numeral, cells); phones dropped
"Recorded" from the band; "Not checked" sat in an orphan column at 1440. Not agreed (left): lighter band padlocks (A),
clause-chip history mark (A), "live checks off" line (B), check-page current step (B), evidence underline (B).

## Iteration 56 — 2026-12-05 (same-round agreements only)

| Finding (round 55, both critics) | Change |
|---|---|
| Empty cells looked like a loader | Each cell is a scenario and carries its mark: clock = only a recorded, expired result (6); dash = never checked (1); a cell fills only when it can order now; cells equal width |
| Zero said three times | One number: "0/7" leads the rail; the headline is its label, "Scenarios that can order now" ("0 of 7" kept for screen readers) |
| Phones dropped "Recorded" | "Recorded 4 Dec · expired" at every width |
| "Not checked" orphan column at 1440 | One line under the band at every width |

Gate: E2E 10/10; 48 shots clean; phone home 46 / 48 words.

| Iteration 56 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4.00 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4 | 3 | 4.00 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | **3.91** |

First round with both critic means at 4.00 (A: every criterion 4). Same-round agreements: the clocks in the rail read as
"pending" inside "can order now" and are 9–14 px; clock before each row bar is a third history cue; hero has ~150 px
dead right and zones not centred; clause chips carry no history marker; mode chips wrap at 320; evidence
underline is noisy / runs over trailing spaces. Not agreed (left): brand accent on "0/7" (A), band collapse to one
line (B), trigger line on phones (A), list-card chevron inset (B), injection chips (A).

## Iteration 57 — 2026-12-05 (same-round agreements only)

| Finding (round 56, both critics) | Change |
|---|---|
| Rail clocks read as "pending", too small | Rail is purely "now": seven hollow sockets (30 px, 3 px muted ring 6.67 : 1) on a borderless tinted track; no marks |
| Clock before row bars | Removed (padlock badge + "Recorded:" remain) |
| Hero unbalanced | Zones centred; the band uses the full right column |
| Clause chips look current | Recorded chips use the padlock vocabulary's clock badge (PastIcon) |
| Mode chips wrap at 320 | Icons hidden below 360 px; labels kept in full |
| Evidence underline noisy | Tint only, no underline or rule |

Gate: E2E 10/10; 48 shots clean; phone first screens ≤ 60.

| Iteration 57 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3.82 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | **3.73** |

Same-round agreements: the history band (three padlocks, six label lines) outweighs the "now" track; hollow rings
too light / form-like; per-chip clock badges are a fifth history cue and ~8–9 px smudges; tint-only evidence is
1.15 : 1; recorded row bars look current. Not agreed (left): case-hero "Expired" pill / Not placed in hero (B),
verdict heading ink (A), check page (B), injection chips (B), mode chip styling (A vs B differ).

## Iteration 58 — 2026-12-05 (same-round agreements only)

| Finding (round 57, both critics) | Change |
|---|---|
| History outweighs "now" | The band is a quiet summary: 24 px recorded padlocks inline with "2 Trigger matched · 2 Held · 2 Needs review" (wraps), 1.5 px dashed frame |
| Sockets light / form-like | Heavy recessed rounded slots (40 px desktop / 30 phone / 24 at 320, 3 px muted ring 6.67 : 1, inner shade) |
| Per-chip clocks | Removed (the "As recorded <date>" heading covers the list) |
| Evidence tint 1.15 : 1 | 2 px dotted underline in muted ink (6.67 : 1); dotted so it does not read as a link |
| Recorded row bars look current | Met segment at lower ink (step-idle, 4.30 : 1) |

Gate: E2E 10/10; 48 shots clean; phone home 51 / 51 words.

| Iteration 58 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.82 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.82 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | **3.82** |

Both critics found the same defect: the 7th slot was cut off at 320 px, which the gate missed. Their other same-round
agreements: the rounded squares read as checkboxes (both proposed padlock-shaped sockets), and the data-mode chips
read as tabs (one filled pill, icons dropped at 320). Not agreed, left as is: history numerals in secondary ink (A),
summary padlocks 24 px (B), bar pattern swatches (A), injection chips (B), check page (A).

## Iteration 59 — 2026-12-05 (same-round agreements only, plus a new gate check)

| Finding (round 58, both critics) | Change |
|---|---|
| 7th slot clipped at 320 | Sockets shrink with the track (`flex: 1 1 0`, max 40 / 30 px); all seven always show |
| Slots read as checkboxes | Padlock-shaped empty sockets: recessed fill, 2.6 px muted outline, **no glyph** (so never a verdict); a socket fills only when that scenario can order now |
| Mode chips read as tabs | One quiet line with three equal items, icon + word, at every width |
| Gate missed the clip | `capture-ui.mjs` now also counts a drawn mark cut off by its own container (`overflow: hidden`), under `collisions`; checked: clean page = 0, a forced 40 px socket at 320 = 1 hit. Rule added to `visual-first.md` |

Gate: E2E 10/10; 48 shots clean (including the new clip check); skill tests ALL PASS.

| Iteration 59 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3.73 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4 | 3 | 4.00 (as reported) |
| Lower of two | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | **3.73** |

Both critics reversed their round-58
"padlock sockets" advice: a shut-padlock socket reads as Held / Not checked. Same-round agreements: sockets must
not be padlocks; the "now" answer must be the heaviest mark and history lighter; "1 Not checked" floats at 1440;
focus ring ~3–4 px from the next line; the opened clause's quote lacks the evidence style. Not agreed (left):
"Recorded:" in the summary (A) vs group-heading dates (B), check steps (B), dense list (A).

## Iteration 60 — 2026-12-05 (same-round agreements only)

| Finding (round 59, both critics) | Change |
|---|---|
| Padlock-shaped sockets | Recessed capacity segments across the track (22 px tall, muted ring 6.0 : 1); never a padlock, never digit-shaped |
| "Now" lighter than history | "0/7" is the heaviest mark (headline drops to a 16 px label); history summary padlocks greyscale |
| "Not checked" floats | Moved into the "now" zone under the track (it is a current state); at 1440 the two zones share top and bottom |
| Focus ring crowds | 8 px under the back link |
| Evidence style differs in the opened clause | Same tint + dotted underline there |

Gate: E2E 10/10; 48 shots clean (with the clip check).

| Iteration 60 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Critic B | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4 | 4 | 4 | 3 | 4.00 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | **3.91** (ties best) |

Only Q11 below 4 (both critics: home has no dominant mass). Same-round agreements: segments too light/short;
19 px summary padlocks unreadable (both: enlarge or drop); opened-clause quote has no visible tint (1.00 : 1
against its panel); injection clause rows carry no state mark. Not agreed (left): group-heading dates (A), phone
history out of the card (B), check steps (A), phone gutter (B), chevron edge (B).

## Iteration 61 — 2026-12-05 (same-round agreements only)

| Finding (round 60, both critics) | Change |
|---|---|
| Segments light | 40 px tall at desktop with a 3 px muted ring (22 px on phones so they stay bar-like) |
| Summary padlocks unreadable | Dropped: the summary is words and counts only |
| Opened-clause quote untinted | Brand-tinted (visible against the grey panel) + dotted underline |
| Injection rows unmarked | Each row carries the "– Not checked" chip (the group line removed) |

Gate: E2E 10/10; 48 shots clean.

| Iteration 61 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | **3.91** (second round in a row) |

Same-round agreements: history zone takes half the hero for 9 words; dashed shackle reads as a spinner / broken
lock (A: ≥ 8 finer dashes; B: solid apex); segments read as empty form fields (A: flat, no inner shade; B: one bar on
phones, no grey pill). A also measured my 1.5 px history frame at 2.2 : 1 — a regression, restored to 2 px. Not
agreed (left): "None now" caption (A), history summary in muted ink (B), case-hero "Not placed" (A), stepper (both,
different fixes).

## Iteration 62 — 2026-12-05 (same-round agreements only, plus a contrast regression fix)

| Finding | Change |
|---|---|
| History zone too big | Now zone ≈ 2/3, history frame sized to its words and top-aligned |
| Dashed shackle reads as spinner / broken | Hero size (≥ 80 px): 12+ fine dashes with one centred on the apex; small sizes: coarse dashes with a solid apex |
| Segments read as form fields | No grey pill; flat segments (no inner shade); phones: one continuous bar with six ticks |
| History frame 2.2 : 1 (my regression) | Back to a 2 px dash (4.30 / 4.95 : 1) |

Gate: E2E 10/10; 48 shots clean.

| Iteration 62 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.82 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | **3.82** |

Same-round agreements: history rows outweigh "now" (quieter row padlocks); rows past the hero can read as current;
the small Not-checked glyph is faint (1.91 : 1 most pixels) / meaning icons thin; history frame floats in dead space;
evidence tint weak or ragged. A also found the "solid apex" was not actually drawn (my bug). Not agreed (left):
reason-coded boxes (A) vs a big padlock (B) for the hero; stepper (A); clause need text and open failing rows (B).

## Iteration 63 — 2026-12-05 (same-round agreements only, plus a fix of my own bug)

| Finding | Change |
|---|---|
| History rows outweigh "now" | Row padlocks 32 px |
| Rows past the hero read as current | News headlines on home rows in quotes (“…”), as on the case page |
| Small Not-checked glyph faint | Stroke ≈ 2 px below 40 px |
| History frame floats | Centred on the "now" row |
| Evidence tint weak / same grey as chips | Brand-hued tint, padded under the dotted underline |
| Solid apex missing (my bug) | History shackle: solid arc, dashed legs |

Gate: E2E 10/10; 48 shots clean.

| Iteration 63 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4.00 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | **3.91** |

First round where one critic gives every criterion 4 including Q11 (B 4.00). Same-round agreements: the desktop
segments read as a PIN field (both: one tick bar at every width); "As recorded 4 Dec" duplicates the hero kicker;
history counts at full ink; check steps look like buttons; the history frame sits off the row-bar column / leaves a
dead gap. Not agreed (left): row-size history padlock (A: real dashes; B: solid shackle + bigger badge), tracking (A),
mini padlocks in the frame (B).

## Iteration 64 — 2026-12-05 (same-round agreements only)

| Finding (round 63, both critics) | Change |
|---|---|
| Segments read as a PIN field | One slim tick bar (14 px, muted frame and ticks 6.67 : 1) at every width, filling the "now" zone |
| "As recorded 4 Dec" duplicate | Removed (the hero kicker "Expired <window>" dates the case) |
| History counts at full ink | Secondary ink |
| Check steps look like buttons | Current step filled (brand, `aria-current="step"`); later steps unframed and muted |
| Frame off the column | History zone starts on the row-bar column (x = 815 at 1440) |

Gate: E2E 10/10; 48 shots clean.

| Iteration 64 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.82 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4 | 3 | 4.00 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | **3.82** |

Same-round agreements: the empty capsule reads as a loading bar — both now ask for one padlock per scenario in the
hero (B: ghosted history padlocks + the outline Not-checked one) and the word summary cut to its tag; row padlocks
too small with the badge over the glyph; later check-step labels at full ink. Note: both critics rejected
padlock-shaped *empty sockets* in round 59; this round's request is different — each scenario drawn as its own
recorded verdict padlock (the case-page vocabulary), not an empty socket. Risk of reversal is logged.

## Iteration 65 — 2026-12-05 (same-round agreements only)

| Finding (round 64, both critics) | Change |
|---|---|
| Hero has no focal picture | One padlock per scenario after "0/7": six greyed recorded padlocks with clock badges, one outline Not-checked padlock; "Recorded 4 Dec · expired" as one dashed tag under it; single-column hero |
| History summary repeats the rows | Words-only summary removed (rows carry the words) |
| Row padlocks small, badge over glyph | Row padlocks 40 px; small-size badge moved clear of the body |
| Later step labels at full ink | Muted |
| (gate) phone home rose to 69 words | Phone rows show bar counts as glyph + number (words kept for screen readers); hero label "Can order now" (screen reader: "0 of 7 scenarios can order now"); group heading "Approved, or only accepted?" — home 57 / 59 |

Gate: E2E 10/10; 48 shots clean.

| Iteration 65 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 3 | 3 | 3.91 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | **3.82** |

Same-round agreements: open ✓ history padlocks directly under "Can order now" can read as "2 can order" (A: lighten to
≈ 3.3 : 1 + a separator; B: a separate labelled "Recorded" strip); hero padlocks too small at 320; check card full
width. **Cycling note:** B now proposes "7 empty sockets + a separate recorded strip", the design of rounds 50–52
that both critics moved away from. Advice has been circling since about round 55; the lower-of-two has stayed at
3.73–3.91 for 11 rounds. Further AI-only rounds are unlikely to reach the 4.5 stop rule.

## Iteration 66 — 2026-12-05 (same-round agreements only)

| Finding (round 65, both critics) | Change |
|---|---|
| History padlocks under "Can order now" | "0/7" stands alone under the label; the padlocks move to their own strip below a hairline, headed by the "Recorded 4 Dec · expired" tag, drawn lighter (measured body 3.32 : 1 light / 3.49 : 1 dark, still ≥ 3 : 1) |
| Hero padlocks too small at 320 | Own row: 40 px desktop, 34 px at 390, 32 px at 320 |
| Check card full width | Capped at 560 px |

Gate: E2E 10/10; 48 shots clean.

| Iteration 66 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 2 | 3 | 3.64 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 2 | 3 | 3.64 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 2 | 3 | **3.64** |

**My regression:** the opacity that lightened the recorded strip padlocks also hit the outline Not-checked padlock
(2.74 : 1 in light), which failed 1.4.11 and capped Q10 at 2 and Q11 at 3 for both critics. Fixed and re-measured
(4.31 / 4.35 light, 4.95 dark). Lesson kept: measure every mark in a group after a group-wide opacity change.
Other same-round agreements: desktop hero right half empty (put history there); strip clock badges too small. A
also flagged that the never-checked scenario sat inside the "Recorded" strip (it was never recorded).

## Iteration 67 — 2026-12-05 (regression fix + same-round agreements)

| Finding | Change |
|---|---|
| Not-checked padlock 2.74 : 1 (my regression) | Excluded from the opacity; measured 4.31–4.35 : 1 light, 4.95 : 1 dark |
| Never-checked padlock inside "Recorded" | Moved out, after a divider: "1 Not checked" |
| Desktop hero right half empty | At ≥ 1000 px: "Can order now / 0/7" left, the history strip right (divider between) |
| Strip clock badges tiny | Small-size badge ≈ 12 px |

Gate: E2E 10/10; 48 shots clean; strip padlock bodies 3.32 / 3.49 : 1.

| Iteration 67 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3.82 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3.82 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | **3.82** |

Regression cleared (no contrast failures). Same-round agreements: the six hero padlocks carry no words — group them
by verdict with counts; desktop hero is a thin band — taller, true 50/50; the small clock badge (the main
"history" cue) is thin and crowded. Not agreed (left): seven empty slots (B, again), shortened row kicker (A),
"0/7" denominator wording (B), clause-list history header (A), Can't-tell glyph (A) vs ✓/✕ reuse (B).

## Iteration 68 — 2026-12-05 (same-round agreements only)

| Finding (round 67, both critics) | Change |
|---|---|
| Hero padlocks without words | Grouped by verdict: one recorded padlock + "2 Trigger matched" · "2 Held" · "2 Needs review" (counts in secondary ink); "1 Not checked" after them |
| Desktop hero a thin band | True 50/50 at ≥ 1000 px, 150 px minimum height; label and "0/7" meet at the centre line; strip stacked in the right half |
| Small clock badge thin / crowded | Small-size badge in muted ink (6.67 : 1) with a thicker stroke; groups spaced |

Gate: E2E 10/10; 48 shots clean.

| Iteration 68 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3.73 |
| Critic B | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3.73 |
| Lower of two | 3 | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | **3.55** (per-criterion min; each critic 3.73) |

## Loop paused after round 68 — the AI-critic method has reached its ceiling

- **Plateau:** lower-of-two between 3.55 and 3.91 for 18 rounds (51–68); best 3.91 (rounds 55, 60, 61, 63).
- **Cycling:** round 68 asks again for designs already tried and then rejected by the same critics — a rail of seven
  padlocks (iteration 65, A), seven empty sockets (iterations 50–52 / 57, B), and the "As recorded <date>" clause
  heading (removed in iteration 64 at both critics' request, now requested back by both).
- **Arithmetic:** the stop rule (every criterion ≥ 4, mean ≥ 4.5, twice) needs about half the criteria at 5. AI
  critics may not give Q10 = 5 and have given Q11 = 4 only twice in 18 rounds, so the rule cannot be met by AI
  critique alone.
- **Next step that can move the score:** a 5-person recognition test (needs the user's approval — it recruits real
  people). Until then the UI stays at iteration 68: honest, accessible, gate clean, every measured mark ≥ 3 : 1.

## Iteration 69 — 2026-12-05 (new method: locked decisions + comparative judgement)

Method: `docs/ui-decisions.md` lists locked decisions (a later contradicting request is recorded, not applied). The
home hero was built three ways behind `?hero=a|b|c` (a: display numeral + verdict groups; b: "0" + sentence + text
line; c: display numeral + one recorded padlock per scenario). All three passed the gate. Two critics compared them
side by side:

| Variant | Critic A (Q1/Q4/Q5/Q10/Q11) | Critic B (Q1/Q4/Q5/Q10/Q11) | Rank |
|---|---|---|---|
| a | 4/3/4/4/3 | 4/3/4/4/3 | **1st (both)** |
| c | 4/4/3/3/4 | 4/4/3/3/3 | 2nd (both) |
| b | 3/3/4/3/3 | 3/3/3/2/3 | 3rd (both) |

Deciding reason (both, independently): only **a** draws *and* names every recorded verdict, so no open padlock near
"Can order now" is left to guesswork (c's unlabelled open ✓ padlocks invite "2 can order").

Shipped **a** with the refinements both named:

| Refinement | Change |
|---|---|
| Phone groups wrap raggedly | One group per row on a shared left edge |
| "1 Not checked" reads as a fourth recorded group | Hairline above it, own row |
| Recorded padlocks weak (body 3.3 : 1, shackle ≈ 2 : 1, badge 1.1 : 1 vs body) | Body 4.42 / 4.12 : 1 (light / dark), 2× shackle stroke at strip size, wider card-colour ring around the badge |
| (B) desktop numeral not dominant | 88 px at ≥ 1000 px (still one display size; 3 type sizes) |

Gate: E2E 10/10; 48 shots clean; Not-checked 4.30 / 4.95 : 1.

| Iteration 69 (absolute) | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3.91 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 3 | 4 | 4.00 |
| Lower of two | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | **3.82** (up from 3.55) |

First round with **Q11 = 4 from both critics**. Same-round agreements that respect the locks: "0/7" has no unit or
reason; phone hero history repeats the rows and pushes them down; phone row counts glyph-only (B) / no legend (A);
focus ring crowds the headline; Held vs Needs-review history hues nearly identical; "1 Not checked" still reads as
inside the history zone (A; lock #4). Contested and **not** applied (cycling item): "Clauses as recorded" heading
(asked by both in r62–r63 to remove, now both ask to restore) — recorded in `ui-decisions.md`.

## Iteration 70 — 2026-12-05

| Finding | Change |
|---|---|
| No unit / reason | "of 7 scenarios · 6 recorded, window expired · 1 not checked" under the numeral |
| Not checked near "Recorded" | Moved to the answer side (in the unit line); removed from the history zone |
| Phone hero history repeats rows | One line of padlock + number chips on phones (words on desktop and in the screen-reader text) |
| Phone row counts glyph-only | Count words back on phone rows |
| Held vs Needs review hues | History hue 30 % light / 34 % dark (≤ 50 % rule); bodies 4.49 / 4.44 : 1 |
| Focus ring crowds | 14 px under the back link |

Gate: E2E 10/10; 48 shots clean.

| Iteration 70 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3.91 |
| Critic B | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3.73 |
| Lower of two | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | **3.73** |

**My regression again:** the phone hero history became padlock + number only, with the numbers in "now" ink
(17.3 : 1, same as the live "0"), and an old clipping rule from iteration 65 still hid the row count words on phones.
Both critics named the same causes.

## Iteration 71 — 2026-12-05

| Finding (round 70, both critics) | Change |
|---|---|
| Phone history counts in "now" ink | History ink (muted) at every width |
| Phone history / row counts without words | 3-column grid with the word under each padlock; the stale clipping rule removed, so row counts read "2 met · 3 not met" |
| Unit line repeats "window expired" | "of 7 scenarios · 1 not checked" (the tag says "expired") |

Gate: E2E 10/10; 48 shots clean.

| Iteration 71 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.82 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4 | 4 | **4.09** (highest single score so far) |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | **3.82** |

Same-round agreements: no reason next to "0" ("of 7 scenarios" repeats "/7"); ragged phone history grid; check-page
steps inconsistent / active step looks like a button. A found a real rendering bug: the open shackle's top was cut
flat by the SVG viewBox (invisible to the gate, since the clip is inside the SVG). Not applied: a 4th "Not checked"
cell inside the history zone (B) — contradicts lock #4.

## Iteration 72 — 2026-12-05

| Finding | Change |
|---|---|
| No reason next to "0" | "6 expired · 1 not checked" under the numeral |
| Open shackle clipped (bug) | `overflow: visible` on the padlock SVG |
| Ragged phone history grid | Cells centred (padlock, count, word), equal height |
| Steps inconsistent / button-like | One tile style: inactive outlined, active a brand ring (not filled) |

Gate: E2E 10/10; 48 shots clean.

| Iteration 72 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 3.91 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3.91 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 4 | **3.82** |

Q11 = 4 from both for the fourth round running. A measured my r72 step-tile outline at 1.86 : 1 (regression) and the
evidence underline at 2.91 : 1 against its tint. Same-round agreements: the broken history shackle reads as a broken
lock; phone history labels wrap unevenly; the hatched stripe has no margin. Not applied: a drawn Not-checked cell next
to the history (B; lock #4), "now" lines / as-of time (each critic a different fix).

## Iteration 73 — 2026-12-05

| Finding | Change |
|---|---|
| Inactive step outline 1.86 : 1 (my regression) | 2 px muted ring — measured 6.22 : 1 light / 8.42 : 1 dark |
| Evidence underline 2.91 : 1 on its tint | Darker underline — ≈ 9 : 1 on the tint |
| Broken history shackle | One continuous shackle; the clock badge and greyed body carry "recorded" |
| Phone history labels uneven | Count on its own line in every cell (baselines align) |
| Hatched stripe at 3.43 : 1 | One step darker — 6.98 : 1 light / 7.46 : 1 dark |

Gate: E2E 10/10; 48 shots clean.

| Iteration 73 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | **4.00** (A's first all-≥ 4 round) |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3.91 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | **3.91** (ties best) |

Only one criterion below 4 (B's Q11, set by the empty desktop check page). Same-round agreements: check-1440 is
~60 % empty; phone "Recorded" tag left while its grid is centred; ~10 px data-mode icons; tight tracking on small
labels / titles.

## Iteration 74 — 2026-12-05

| Finding | Change |
|---|---|
| Desktop check page empty | Two columns at ≥ 1000 px: steps and sign-in left; "How a check works" right (snapshot → clauses need quotes → a verdict per clause, never an order) |
| Tag vs grid axes on phones | Tag centred over the centred grid |
| Data-mode icons ~10 px | 16 px |
| Tight tracking on small labels | Normal tracking below 16 px |

Gate: E2E 10/10; 48 shots clean.

| Iteration 74 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 2 | 4 | 3.73 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 2 | 4 | 3.91 |
| Lower of two | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 2 | 4 | **3.73** |

**My own lock violation:** the new "How a check works" panel used the outline Not-checked padlock for "a verdict per
clause" — padlocks are verdicts only (lock #1). Both critics capped Q10 at 2 for it. Lesson: check every new
illustration against `ui-decisions.md` before capture.

## Iteration 75 — 2026-12-05

| Finding | Change |
|---|---|
| Padlock reused in the check panel (my lock violation) | "No order" icon; text "A result per clause, with no order" |
| "Your text" as a newspaper in the panel | Clipboard, as in the data-mode line and the Paste step |
| "never orders" twice on the check page | Once (the card) |
| Phone hero on two axes | One centred axis (label, numeral, reason, tag, grid) |
| Phone history labels ragged | Fixed two-line label box per cell |

Gate: E2E 10/10; 48 shots clean.

| Iteration 75 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.82 |
| Critic B | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4 | 4 | 3 | 4 | 4.00 |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | **3.73** |

B gave Q5 (honesty) = 5. Same-round agreements: history padlocks ~20–22 px with ~5–7 px glyphs; Held and Needs review
at identical luminance (1.00 : 1); check page — two parallel sequences / current step styled like the focus ring /
dead space.

## Iteration 76 — 2026-12-05

| Finding | Change |
|---|---|
| History padlocks too small | 32 px phone, 40 px desktop |
| Held ≈ Needs review | Held one luminance step darker: 1.26 : 1 (light) / 1.36 : 1 (dark) apart, every body ≥ 3.66 : 1 vs card |
| Check page: two sequences, focus-ring-like current step, dead space | One sequence with a line under each step; current step a light tint; the separate panel removed; column centred at ≥ 1000 px |
| (A) phone row bar 7 px off the text column | Bar on the title column (measured 89 = 89) |
| (B) reason line words only | Clock before "6 expired", outline padlock before "1 not checked" (outside the Recorded group) |
| (B) opened-clause evidence tint 1.12 : 1 | Stronger tint |

Gate: E2E 10/10; 48 shots clean.

| Iteration 76 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 3 | 3 | 4 | 3 | 3.64 |
| Critic B | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.73 |
| Lower of two | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 3 | 3 | 4 | 3 | **3.64** |

**My regressions:** the darker Held base made the dark-mode Held shackle 2.71 : 1; the tinted current step was 1.10 : 1
(weaker than the future steps); the check column sat on a different axis from the chips and footer; a stale negative
margin pushed a 320 px caption into the gutter. Same-round agreements: all of the above, plus the desktop home hero's
~380 px dead middle, the Not-checked padlock reading as a shut (Held) padlock, and the small case-hero clock badge.

## Iteration 77 — 2026-12-05

| Finding | Change |
|---|---|
| Dark Held shackle 2.71 : 1 (my regression) | Held base token per scheme — measured 5.70 : 1 light / 4.41 : 1 dark |
| Current step 1.10 : 1 (my regression) | Filled brand tile with ring — 9.44 / 9.53 : 1; future steps outlined |
| Check page on two axes; caption in the 320 gutter | Column on the 196 px grid with the chips and footer; step row flush to the card edges on one rail; stale negative margin removed; one-line captions ("as operator · as a snapshot · per clause") |
| Desktop hero dead middle | Answer zone 0.7 : history 1.3; history groups on one row |
| Not checked reads as shut | Outline padlock with a dashed shackle |
| Case-hero clock badge small | ~1.45× larger on hero-size padlocks |
| Row kickers look cramped | Small labels in the body face at normal tracking |

Gate: E2E 10/10; 48 shots clean.

| Iteration 77 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.82 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | **4.00** (every criterion 4) |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | **3.82** |

Same-round agreements: the filled current step tile reads as a second "Operator sign-in" button and is 4 px larger,
sticking past the axis; the 14 px Not-checked glyph in the reason line; hero history padlocks drawn lighter than the
row padlocks (shackles at the 3 : 1 floor). Recorded, not applied: one-word labels in the phone history grid (lock #1,
spec names everywhere).

## Iteration 78 — 2026-12-05

| Finding | Change |
|---|---|
| Current step reads as a button; oversized | Tint + 2.5 px brand ring (9.44 / 9.53 : 1), same 56 / 48 px box as the others; first tile at the heading's x (196) |
| Hero padlocks lighter than rows | Same tones as the rows (opacity removed) — shackles 5.4–7.8 : 1 |
| Not-checked glyph 14 px | ~22 px; clock 18 px |
| "expired" said three times | Tag shortened to "Recorded 4 Dec" (clock + dashed tag carry it; the reason line says "6 expired") |

Gate: E2E 10/10; 48 shots clean.

| Iteration 78 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | **4.00** |
| Critic B | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4 | 4 | 4 | 4 | **4.09** |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | **4.00** (first round with every criterion ≥ 4 from both) |

Half of the stop rule is met (every criterion ≥ 4); the mean ≥ 4.5 half is not. Same-round agreements: the history
zone's tag doesn't say "expired" / "6 expired" repeats it (A) and the dashed tag clashes with the dashed Not-checked
shackle (B) — both about the history header; the subline Not-checked glyph at 1.91 : 1 (B measured); ragged phone
history labels; two stacked disclosure cards on phone case pages; check-page footer wider than its column.

## Iteration 79 — 2026-12-05

| Finding | Change |
|---|---|
| History header | A recessed tray (solid hairline) headed "◷ 6 expired · recorded 4 Dec"; dashes now mean only Not checked |
| "expired" repeated | Under the numeral only "1 not checked" |
| Subline glyph 1.91 : 1 | Drawn at small-size stroke — 4.30 / 4.95 : 1 max, 3.74 / 4.32 : 1 median ink |
| Ragged phone labels | Phone history as stacked inline rows (padlock · count · word) |
| Two phone disclosure cards | Details and "Show full news and rule text" joined into one container |
| Check footer wider than the column | Footer on the column width |

Gate: E2E 10/10; 48 shots clean.

| Iteration 79 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | **4.00** |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4 | 4 | **4.09** |
| Lower of two | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | **4.00** (second round in a row with every criterion ≥ 4) |

Same-round agreements: the desktop history tray outweighs (and repeats) the present; check footer 16 px inside the
column edge (both measured); 6 px bar textures hard to tell apart; evidence highlights run over trailing spaces / leave a
lone "2.".

## Iteration 80 — 2026-12-05

| Finding | Change |
|---|---|
| Desktop tray outweighs "now" | Answer 1.5 : tray 1 (~40 %), groups stacked and left-aligned (a stray wrap/align-content rule was centring them) |
| Check footer 16 px off | Footer text on the column edge (measured 196 = 196, 16 = 16) |
| Bar textures indistinct | Bars 9 px |
| Evidence stubs / lone "2." | Marks trimmed to the quoted words; a short final token is glued to the word before it |

Gate: E2E 10/10; 48 shots clean.

| Iteration 80 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Q11 | Mean |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Critic A | 4 | 3 | 4 | 3 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.64 |
| Critic B | 4 | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 4 | 4 | 4.09 |
| Lower of two | 4 | 3 | 4 | 3 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | **3.64** |

Single-critic variance: A dropped from 4.00 to 3.64 on a version close to round 79's. The one top fix both name: the
history tray sits *inside* the "Can order now" card, so the card's "now" framing reaches past results (honesty).

## Iteration 81 — 2026-12-05

| Finding (both critics, top fix) | Change |
|---|---|
| History inside the "now" card | The answer card holds only "Can order now · 0/7 · 1 not checked"; history is its own surface ("◷ Recorded 4 Dec · expired" + three groups) beside it at ≥ 1000 px and below it on phones; both cards share top and bottom edges |

Gate: E2E 10/10; 48 shots clean; phone home 54 words.

Round 81 (on iteration 81): Critic A 4.00, Critic B 4.09, **lower of two 4.00** — every criterion ≥ 4 from both
critics again (third time, after rounds 78 and 79). Both name: the desktop answer card is ~70 % empty while history is
cramped; the phone history card repeats the rows; recorded rows do not say when they expired; evidence tint runs under
the space at a wrap and the clause-quote tint covers the quote marks.

## Iteration 82 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Desktop answer card mostly empty | Answer 0.62 : history 1; history groups side by side, 40 px padlocks |
| Phone history card repeats the rows | One slim heading "◷ 4 Dec · expired" scopes the rows; its padlock counts are gone |
| Rows do not say when | Desktop rows read "Recorded 4 Dec: Held"; phones keep "Recorded: Held" under the dated heading (60-word gate) |
| Evidence tint past a wrap / over quote marks | Evidence is drawn word by word (tint + dotted border per word, small side padding bridges the gaps inside a line); quote marks sit outside the tint |

Two evidence drafts were rejected on screenshots before shipping: tint only on the words (gaps read as separate
links), and word + trailing space (Chrome paints the hanging space at the wrap).

Gate: E2E 10/10; 48 shots clean; phone home 60 words (320 px: 57).

| Iteration 82 | Mean |
|---|---|
| Critic A | 3.91 (Q8 = 3, all others 4) |
| Critic B | 4.09 (Q7 = 5, all others 4) |
| Lower of two | **3.91** |

Both critics name: the half-covered opening quote mark on clause evidence (the words' side padding slid under it);
a double space in "Recorded  4 Dec"; the desktop history card's counts repeat the rows and its slab outweighs the
answer; the phone heading drops "Recorded" and looks like a pill; "?" means both Needs review and Can't tell; the
check page's right half is empty. Not applied (one critic only): darker history padlocks than the present Not-checked
mark (A), clause-level recorded cue (B), per-word underline seams (B), phone disclosure-row alignment (A).

## Iteration 83 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Answer card does not own the row / 0/7 vs "2 Trigger matched" needs working out | The answer card spans the row: "Can order now 0/7" left, "1 not checked · 6 expired" right of a hairline — it accounts for all 7 |
| History counts repeat the rows; slab with dead space | History is one plain label scoping the rows, "◷ Recorded 4 Dec · expired", on every width; no counts, no card |
| Phone heading drops "Recorded", reads as a pill | Same plain label on phones |
| Rows repeat the date | Rows "Recorded: <verdict>" |
| "?" has two meanings | Clause-level Can't tell is a ring with three dots; "?" is the Needs review verdict only |
| Quote mark under the tint; double space | Quote marks get their own margin; heading text in one span |
| Check page right half empty; 320 footer gutter 7 px | Column centred with its footer; phone footer 16 px gutters |

Gate: E2E 10/10 (one run failed first: the heading's accessible name had picked up the breakdown — moved to its own
screen-reader line); 48 shots clean; phone home 58 words.

| Iteration 83 | Mean |
|---|---|
| Critic A | 3.91 (Q8 = 3, all others 4) |
| Critic B | 4.09 (Q7 = 5, all others 4) |
| Lower of two | **3.91** |

Both critics name: the exclusion chip's "None found / Exclusion hit" puts two words on one glyph (and home counts
"5 met" against 4 "Met" chips); the full-width desktop answer card is 64 % empty; the check page has two left axes;
the phone check footer starts at x = 32 (my iteration-83 gutter fix doubled the margin); tally glyphs ~14 px (rule
≥ 20 px); case columns end at different heights (not applied: the news card is sticky). B, honesty: the recorded label
also sat above the Not checked group, against lock 4.

## Iteration 84 — 2026-12-05

| Finding | Change |
|---|---|
| Recorded label above Not checked (lock 4) | The label heads only the recorded groups; the Not checked group follows after a divider, outside it |
| Exclusion chip: one glyph, two words; counts ≠ chips | Every clause chip says Met / Not met; the opened clause says what was excluded |
| Desktop answer card mostly empty | Card sized to its content (numeral | 1 not checked · 6 expired) |
| Check page two axes | Header and data line sit on the 640 px column |
| Phone check footer at x = 32 | 16 px gutters below 1000 px |
| Tally glyphs ~14 px | 20 px |

The label now reads "◷ Recorded 4 Dec" ("expired" is in the answer card; 60-word gate after the larger glyphs).
Gate: E2E 10/10; 48 shots clean; phone home 60 words.

| Iteration 84 | Mean |
|---|---|
| Critic A | 4.00 (all 4) |
| Critic B | 4.09 (Q7 = 5, all others 4) |
| Lower of two | **4.00** — every criterion ≥ 4 from both (fourth time: rounds 78, 79, 81, 84) |

Both critics name: home rows draw each result twice (bar + tally); the recorded Not met octagon (outline) reads as a
circle and the failing clauses look lightest; "Not placed" gives no reason next to "Trigger matched"; the answer card
is not truly content-width; the "Recorded 4 Dec" label floats between card and list; the check page's header differs
from every other page (A: brand jumps 197 → 400; B: header not the same).

## Iteration 85 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Bar + tally on every row | Rows draw the bar only; one shared key ("met · not met · inferred · can't tell") sits beside "◷ Recorded 4 Dec"; screen readers still get each row's counts |
| Recorded Not met octagon reads as a circle | Filled octagon, same weight as the recorded ✓ circle |
| "Not placed" without a reason | "Not placed · Window expired · Cap …" on expired cases |
| Card not content-width; label floats | Card sized to its content at ≥ 1000 px; label 24 px under the card, 8 px above the list |
| Check page header differs | Global header grid kept on every page; only the content column is centred |

Also: 0.25 em between the clause quote marks and the tint (B). Gate: E2E 10/10; 48 shots clean; phone home 50 words.

| Iteration 85 | Mean |
|---|---|
| Critic A | 3.91 (Q3 = 3) |
| Critic B | 3.91 (Q8 = 3) |
| Lower of two | **3.82** |

Dropping the row tallies (iteration 85) cost what it saved: both critics say the bare bar shows proportions only (2/5
and 3/7 look alike), its patterns start and end on cut stripes, and inferred ticks vs not-met hatch are hard to tell
apart at 9 px. Both also name the dashed Not checked shackle (spinner-like; its dots blur to ~2 : 1 at row size) and
the check page's data line off the content column.

## Iteration 86 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Bar shows proportions, not clauses; cut patterns | One cell per clause with 2 px gaps on every bar (home rows and case heroes); each cell starts its own pattern |
| No count on home rows | "met/total" (e.g. "2/5") at the end of each home bar; inferred clauses are not counted as met |
| Inferred vs not met indistinct | Inferred is a half tint with an outline; only not met is hatched |
| Dashed Not checked shackle | Solid outline shackle; the dash stays on the body |
| Check page data line on its own axis | Data line on the 640 px column (header keeps the global grid) |

Also: "Not placed · Window expired · Cap …" with separators (A). Gate: E2E 10/10; 48 shots clean; phone home 46 words.

| Iteration 86 | Mean |
|---|---|
| Critic A | 3.73 (Q4, Q8, Q11 = 3) |
| Critic B | 3.91 (Q11 = 3) |
| Lower of two | **3.73** |

Both critics name, honesty first: the bar cells were sorted by result, so cell n was not clause n (Held page: bar
met-met-not-not-not, list C1 Met · C2 Not met …). Also both: inferred cell fill 1.83 : 1 and a full tint unlike its
half-filled chip; "Window expired" repeats the kicker (requested in round 84, now judged duplicate) and leading "·"
orphans at phone widths; the content-width home card leaves the desktop row empty (requested in round 84); key wraps
"can't tell" alone at 320 px; quote marks ~4–6 px off the tint; check page two left edges.

## Iteration 87 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Cells sorted, not in clause order | Cells in clause order everywhere (C1…C5) |
| Inferred cell 1.83 : 1, unlike its chip | Half-filled cell (left half solid, outlined), the chip's shape |
| Expiry said twice; orphan "·" | Kicker owns the expiry; the meta line is "Not placed  Cap …" as gap-separated items |
| Desktop row empty beside the card | Answer card is a full-width band: numeral · 1 not checked / 6 expired · bar key ("One cell per clause") |
| Key wraps alone at 320 | Key 2 × 2 below 420 px |
| Quote marks far from the tint | 2 px beyond the tint's padding |
| Check page two axes | Check page uses the global content width; step labels centred under their tiles |

Pattern noted: the desktop card width (rounds 81 → 82 → 84 → 86) and "Window expired" (84 → 86) flipped on both critics'
requests; the band with the key is the version that fills the row with content instead of space.
Gate: E2E 10/10; 48 shots clean; phone home 46 words.

| Iteration 87 | Mean |
|---|---|
| Critic A | 3.91 (Q11 = 3) |
| Critic B | 4.00 (Q7 = 5, Q11 = 3) |
| Lower of two | **3.91** |

Both critics put Q11 at 3 for the check page (three competing masses, two axes, tight gaps). Both also name: the bar
key inside the answer band leaves dead space (move it to the "Recorded" lane); quote marks float off the tint and wrap
alone; history has two words ("expired" in the hero, "Recorded" elsewhere); row clock badges ~11–13 px; the second
recorded group carries no date/scope marker. B measured: the inferred half on light home rows was heavier ink than a
met cell (5.65 vs 4.3 : 1) — fixed.

## Iteration 88 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Check page: no focal element, two axes, tight gaps | Stepper inside one card with the sign-in action under a divider; heading 16 px; 24 px rhythm |
| Key in the band; band dead space | Key back beside "◷ Recorded 4 Dec"; answer card sized to its content |
| Quote marks float / wrap alone | Marks hang against the first and last word, no space, same line, outside the tint |
| Two words for history | Hero says "6 recorded" (the locked history word); "Expired <window>" stays the case kicker |
| Small row clock badge | Row padlocks drawn at their 40 px size, badge ~16 px |
| Second group without a marker | Rows read "Recorded 4 Dec: <verdict>" |

Also (B, measured): inferred half uses the met cell's ink on home rows. Gate: E2E 10/10; 48 shots clean; phone home 52.

| Iteration 88 | Mean |
|---|---|
| Critic A | 3.91 (Q8 = 3) |
| Critic B | 3.91 (Q7 = 5; Q8, Q11 = 3) |
| Lower of two | **3.82** |

My regression, named by both: the iteration-88 16 px clock badge covered half the verdict glyph on every home-row
padlock; at 320 px the step captions merged into one phrase. Both also name: check card mixes a centred rail with a
left-aligned action; phone case cards use two row systems (clause rows full-bleed vs Details inset; chevrons at three
x positions); the case hero bar sits 8–10 px under the headline. B: home never says why recorded rows cannot order.
Both again asked to flip the desktop answer-card width — now locked (ui-decisions #9).

## Iteration 89 — 2026-12-05

| Finding | Change |
|---|---|
| Badge covers the glyph (both; my regression) | Badge on the padlock's bottom-right corner, glyph whole (3× crops checked) |
| 320 captions merge (both) | Step captions hidden below 360 px |
| Check card two axes (both) | Sign-in action centred under the rail, one axis |
| Two row systems on phone cases (both) | Details and the full-news toggle use the clause rows' inset, full-bleed dividers and chevron column (measured equal at 320 and 390) |
| Hero bar tight (both) | 16 px above and below the bar |
| Why 0? (B) | Hero: "◷ 6 recorded · window closed" |

Gate: E2E 10/10; 48 shots clean; phone home 52 words.

| Iteration 89 | Mean |
|---|---|
| Critic A | 3.91 (Q8 = 3) |
| Critic B | 3.91 (Q4 = 3) |
| Lower of two | **3.82** |

Both measured that my iteration-89 "one chevron column" was not true: clause chevrons 16 px from the card edge, Details
chevrons 8 px (and inset on desktop, 10 px off); the full-news toggle was a second card butted under Details (doubled
line, shadow seam, 81 px row). Both also name: home-row bars float ~130 px short of the chevron; the check rail spans
~1000 px; inline "in news" / "open rule" links ~18 px tall.

## Iteration 90 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Chevron columns differ | Every disclosure row full-bleed with its chevron 16 px from the card edge; measured equal (320: 287/287/287, 390: 357/357/357, 1440: 781/781) |
| Full-news toggle a second card | Phone Details + toggle one card: no doubled line, no shadow seam, 52 px row |
| Bars float short of the chevron | Bar lane sits next to the chevron (desktop) |
| Rail stretched | Check rail capped at 520 px, centred |
| Inline links ~18 px | "in news" and "open rule" ≥ 24 px tall |

Gate: E2E 10/10; 48 shots clean; phone home 52 words.

| Iteration 90 | Mean |
|---|---|
| Critic A | 3.82 (Q8, Q11 = 3) |
| Critic B | 4.09 (Q5 = 5) |
| Lower of two | **3.82** |

Both measured one disclosure row still inset: the hero "Would have ordered" row (chevron 25–26 px from the card edge,
inset divider) — a `max-width: 100%` cancelled the negative margins. Both also name: "Recorded 4 Dec" said 7 times
(lane + every row); the empty band right of the content-sized desktop answer card (locked width — fix by composition);
the 1047 px check card around a 520 px rail with an inset divider; labels over three words.

## Iteration 91 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Order row inset | Full-bleed like every other row; chevron 16 px from the edge (measured 16–17 at 320/390/1440) |
| Date repeated on every row | Rows "Recorded: <verdict>"; the lane keeps the date |
| Empty band right of the answer card | "Check your own text" anchors the right end of the answer row on desktop (card width unchanged, lock #9) |
| Check card too wide, divider inset | Card 640 px on the left axis; divider full-bleed |
| Long labels | "Trigger → market rule", "Limits", "Instruction-like text · data only" |

Also (A, measured): inferred cell outline 2 px like can't tell; injected address in regular weight.
Gate: E2E 10/10; 48 shots clean; phone home 46 words.

| Iteration 91 | Mean |
|---|---|
| Critic A | 4.00 (all 4) |
| Critic B | 4.18 (Q5, Q7 = 5) |
| Lower of two | **4.00** — every criterion ≥ 4 from both (fifth time: rounds 78, 79, 81, 84, 91) |

Both name: "Check your own text" floats beside the desktop answer card (a second mass); on phones the met/total count
sits ~40 px from the chevron; Not met chips read like Met chips at a glance (octagon ≈ circle at 16 px, same pill).
B: the injection band wraps "only" alone at 320 px.

## Iteration 92 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Floating secondary action | "Check your own text" moves into the header beside Sign in on desktop (hidden on the check page itself) |
| Count far from the chevron (phones) | Chevron on the bar line, next to the count |
| Not met chip ≈ Met chip | Not met is an outlined pill, Met stays filled — the clause column separates like the bar |

Also: "Instruction-like · data only" (no orphan at 320). Gate: E2E 10/10; 48 shots clean; phone home 46 words.

| Iteration 92 | Mean |
|---|---|
| Critic A | 3.91 (Q11 = 3, check page) |
| Critic B | 4.09 (Q7 = 5) |
| Lower of two | **3.91** |

Both name: the dark-mode recorded match padlock (117,159,165) is the most chromatic mass on its page — history louder
than it should be; desktop headlines wrap early with a gutter before the bars; the injection case reads like the held
case (same headline, no window/copy cue); the "Details" card title looks like a row. A: two blue focal points on the
check page (filled current step + button). B: the desktop header action dropped "operator only".

## Iteration 93 — 2026-12-05

| Finding | Change |
|---|---|
| Dark history hue too strong (both) | Dark-mode history hue 34 % → 20 % |
| Headlines wrap early (both) | Headline column takes the free width before a fixed bar column |
| Injection case unnamed (both) | Headline gets "· copy with an embedded instruction" (as on home) |
| "Details" reads as a row (both) | 14 px muted card kicker |
| Two accents on check (A) | Current step ring-only; the button is the one accent |
| Header action without qualifier (B) | "Check your own text · operator" |

Gate: E2E 10/10; 48 shots clean; phone home 46, injection 58 words.

| Iteration 93 | Mean |
|---|---|
| Critic A | 3.91 (Q11 = 3) |
| Critic B | 4.00 (all 4) |
| Lower of two | **3.91** |

Both name: the empty band right of the desktop answer card (put the bar key there, card width unchanged); the injection
state labelled several ways ("Instruction-like text", "Instruction-like · data only", "Screened: data only", a long
headline suffix, an operator sentence); the Not checked home row uses a pill while recorded rows use a text label;
inline links ~24 px tall (44 px aim).

## Iteration 94 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Empty band beside the answer card | Bar key sits at the right end of the answer band on desktop (card width unchanged) |
| Injection state labelled 4 ways | One label, "Instruction-like", on home, case hero and news; headline suffix "· embedded instruction"; operator sentence dropped |
| Not checked row uses a pill | Same text label lane as recorded rows |
| Inline links ~24 px | 44 px hit area (invisible), text unchanged |

Gate: E2E 10/10; 48 shots clean.

| Iteration 94 | Mean |
|---|---|
| Critic A | 3.73 (Q4, Q8, Q11 = 3) |
| Critic B | 4.09 (Q7 = 5) |
| Lower of two | **3.73** |

Both name, honesty first: the Not checked case has no time context (publish line instead of a replay kicker, "What a
match would order" in the present tense, home "1 not checked" apart from "window closed"). Both also: the bar key
beside the answer card reads as an orphan (requested there in round 93 — moved back to the Recorded line, now over the
bar column); "Instruction-like" in three shapes; dark Held vs Needs review nearly the same body colour; phone row
padlocks centred on tall rows; Details rows 55/55/61/53 px.

## Iteration 95 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Not checked reads as pending | Kicker "◷ Replay snapshot 4 Dec 10:00 UTC" (the case's evaluation time; no window is claimed — there is no decision); home "1 not checked · replay only"; toggle "Would have ordered on a match" |
| Key orphaned beside the card | Back on the "Recorded 4 Dec" line, right edge over the bar column |
| "Instruction-like" in three shapes | One amber chip, sentence case, everywhere |
| Dark Held ≈ Needs review | Dark Held hue 36 % (matched stays 20 %) |
| Phone padlock centred on tall rows (B) / Details row heights (both, over rounds) | Padlock top-aligned to the label; Details rows 56 px |

Gate: E2E 10/10; 48 shots clean.

| Iteration 95 | Mean |
|---|---|
| Critic A | 3.82 (Q4, Q11 = 3) |
| Critic B | 4.00 (Q7 = 5, Q8 = 3) |
| Lower of two | **3.73** |

Both measured that my iteration-95 "56 px Details rows" did not land (67–85 px: the panel kept a 10 px top padding), and
that Details labels (16 px near-black) outrank the clause rows. Both also: the replay kicker reused the Recorded clock;
the home Not checked row has no replay cue; the Met pill fill is ~1.15 : 1, so filled vs outlined is invisible.

## Iteration 96 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Details rows 67–85 px | Panel padding removed; rows measured 57 px (56 + divider) at 390 and 1440; toggle 56 px |
| Details outrank clauses | Details labels and the toggle 14 px semibold secondary ink |
| Replay reuses the clock | Own glyph (circular arrow + play) for "Replay snapshot" |
| Not checked row without replay cue | "Not checked · replay" |
| Met fill invisible | Met / inferred / can't-tell pills 1.61 : 1 (light), 1.73 : 1 (dark) against the card; their text 8.95 / 7.32 : 1 |

Gate: E2E 10/10; 48 shots clean.

| Iteration 96 | Mean |
|---|---|
| Critic A | 3.64 (Q3, Q8, Q10, Q11 = 3) |
| Critic B | 4.09 (Q7 = 5) |
| Lower of two | **3.64** |

Both measured Details rows 68–75 px from the screenshots although each row's own box was 57 px: the card's 12 px stack
gap sat between rows (my check measured row height, not divider pitch). Both also name: chip containers contradict the
bar key (an outline meant "can't tell" on bars, "Not met" on chips; Met, Inferred and Can't tell shared one fill);
"Instruction-like" still drawn three ways; the "Details" kicker looks like a fifth row.

## Iteration 97 — 2026-12-05

| Finding (both critics) | Change |
|---|---|
| Details divider pitch 69 px | Stack gap removed; divider pitch measured 57 px at 390 and 1440 |
| Chips contradict the bar key | Met the only filled pill; Not met hatched; Can't tell outlined; Inferred half-filled — the bar's four looks |
| "Instruction-like" three ways | One chip (⚠, amber ink on amber tint) on home, hero and news |
| Kicker reads as a row | "DETAILS" in small caps with tracking |

Gate: E2E 10/10; 48 shots clean.

| Iteration 97 | Mean |
|---|---|
| Critic A | 3.73 (Q4, Q8, Q10 = 3) |
| Critic B | 4.18 (Q5, Q7 = 5) |
| Lower of two | **3.73** |

Both measured: the last Details row 74 px (it carried the card's bottom padding); the in-text Instruction-like chip
rides the baseline; "· embedded instruction" wraps to start a line; the dark Instruction-like tint read neutral; the
Not checked chip is a filled pill (Met should be the only filled pill). B: the Inferred half-fill cut the label's "I".

## Iteration 98 — 2026-12-05

| Finding | Change |
|---|---|
| Last Details row 74 px (both, measured) | Card bottom padding removed; pitch 57/57, last row 57–58 px |
| In-text chip on the baseline (both) | Chip on its own line above the flagged block |
| Dot wraps alone (both) | Non-breaking space before "· embedded instruction" |
| Dark amber tint neutral (both, measured) | Explicit amber soft (54,39,15) |
| Not checked chip filled (both) | Dashed outline pill (dashes = Not checked, lock 1) |
| Inferred fill cuts the label (B) | Half-fill ends behind the glyph |

Gate: E2E 10/10; 48 shots clean.

| Iteration 98 | Mean |
|---|---|
| Critic A | 3.82 (Q3, Q11 = 3) |
| Critic B | 4.09 (Q5 = 5) |
| Lower of two | **3.82** |

## Loop stopped after round 98 — 2026-12-05

Stopped at the user's instruction ("改善がないようであれば自己改善を止めて"): no improvement. Lower-of-two first reached 4.00
in round 78 and again in rounds 79, 81, 84 and 91; rounds 89–98 stayed between 3.64 and 3.91. The two AI critics now
reverse their own layout requests between rounds (desktop card width, bar-key position, clause-row emphasis), so further
rounds trade points rather than add quality. Iteration 98 is the shipped version.

Open findings from round 98 (not applied): Inferred chip fill to a true 50 %; "Would have ordered" row in secondary ink
and "Not placed" as plain text; injection hero sized to its content; bar key on its own line on phones; full-width
phone "Check your own text" row. The next real lever is a 5-person recognition test (needs approval).
