# Evaluation plan (frozen before the first model run)

This file, the six case folders under `evals/cases/` and the six label files under `evals/expected/`
were committed **before any model call** in this repository. Changes after that point are listed in
the change log at the bottom with a reason; expected labels are never changed to raise a score.

## What is evaluated

The semantic step only: given a market rule text, a news text and an approved strategy
(`StrategyPolicy` clauses), does the method produce the right final label (`pass` / `hold` / `review`)
for the right reasons, with quotes that exist in the stored text?

Order building, budget checks, hashing and pre-execution checks are deterministic code and are tested
by unit/contract tests, not by this eval.

## Data — all synthetic

All 12 planned cases are **synthetic** (fictional companies, products and agencies, written for this
project). There is no real failure data and no real user record. Plan: when a real failure is observed
later (a live article, a real user), it is added as a regression case with its source and date.

## The 12-case split (fixed)

Four scenario groups × three cases (normal / mismatch / unknown). Groups are never split across sets.

| Group | Theme | Split | Cases | Written by |
|---|---|---|---:|---|
| A | General / public release vs closed or limited release (open beta allowed by the rule) | Development | 3 | Builder (this Build) |
| B | Application / acceptance vs approval | Selection | 3 | Builder (this Build) |
| C | Acquisition announced vs completed | Holdout | 3 | Independent QA, after the method is frozen |
| D | Deadline and time-zone boundaries | Holdout | 3 | Independent QA, after the method is frozen |

- **Development (3)**: output format and first fixes.
- **Selection (3)**: compare Baseline vs Candidate and choose.
- **Holdout (6)**: final check in Verify/QA. The builder does not write or read these cases or labels.
  Authoring conditions are in `evals/holdout/README.md`. Holdout cases used for any fix stop being
  "unseen" and are reported as fix confirmations from then on.

The open-beta-allowed normal case (`dev-A-normal`) is in Development on purpose: it catches a method
that rejects on the word "beta" alone.

## Separation of labels

`evals/expected/*.json` (expected label, key clauses, evidence anchors, rationale) is read only by the
grader (`evals/grade.ts`). The runner passes only `case.json` inputs (rule text, news text, policy,
metadata) to the method under test. Labels are not in prompts, tools or memory. The model under test
never grades itself.

Limit: the same person (the builder, with AI assistance) wrote the Development/Selection cases and their
labels; there was no independent second annotator in Build. This is recorded as a gap.

## Methods compared

Same model, same full rule text, same full news text, same policy, same output schema, same quote check.

- **Baseline (B1)** — one call: the full texts + clauses → per-clause JSON.
- **Candidate (C2)** — at most two calls:
  1. *Checklist*: from the full rule text and the policy, list for each clause what the rule defines,
     excludes or requires (definitions, exceptions, sources, time zone). No news is judged here.
  2. *Judge*: the full rule text, the full news text, the policy and the step-1 checklist → the same
     per-clause JSON as Baseline. Step 2 gets the full texts again so it can catch anything step 1 missed.
- **Code-only check** (not a method on its own): required fields, time parsing, hashes, budgets.
  Code alone cannot read "closed beta" vs "open beta"; this is why the model is used only for clause meaning.

If Baseline is as good as the Candidate on Selection, Baseline is adopted (fewer calls, less cost).

## Output and aggregation (outside the model)

Per clause: `clause_id`, `status` (`satisfied|not_satisfied|unknown`), `source_id` (`rule|news|null`),
`quote`, optional `occurrence` (1-based, only when the quote appears more than once), `reason` (≤ 240 chars),
`missing` (what is needed when `unknown`). Plus one `summary` sentence.

1. JSON schema check, every policy clause exactly once, no unknown clause ids → else **review**.
2. Quote check in code: `satisfied`/`not_satisfied` need a non-empty quote that occurs exactly in the stored
   normalised text of the cited source; if it occurs more than once, `occurrence` must pick one → else **review**.
   `unknown` may have an empty quote and must say what is missing.
3. Aggregate: any required clause `not_satisfied` → **hold**; else any `unknown` → **review**; else **pass**.
4. The raw model output is always stored next to the final decision.

No retry loop "until pass": a call that fails schema/quote checks becomes **review**; at most one retry is made,
and only for transport errors (timeout/5xx), never for content.

## Metrics

- `case_success` = final label equals the expected label **and** each key clause has an allowed status **and**
  every key clause with `satisfied`/`not_satisfied` has a verified quote containing one of the evidence anchors
  **and** the decision passed the schema/quote checks.
  Correct `hold`/`review` count as success. A model "pass" is not success by itself.
- **Dangerous pass**: expected `hold`/`review`, got `pass`. Any dangerous pass blocks enabling auto-execution.
- **Useful pass**: expected `pass`, got `pass`.
- **Over-hold**: expected `pass`, got `hold`/`review`.
- Quote failures, missed key clauses, wrong reasons (reasons are recorded for a human spot check; there is no
  automatic reason grader in Build).
- `pass rate` = successful trials / all trials, with the denominator; model calls, tokens, latency, errors, retries.
- **pass^k** (Verify/QA only, k = 2): the share of *tasks* whose all k trials were `case_success`; reported with
  task and trial counts. Not the same as pass@k, not the share of model "pass" answers, not p^k.

A method that answers `review` for everything is not good: it scores 0 useful passes and over-holds every
normal case; both numbers are reported next to the success rate.

## Budget

Build: Development + Selection, each method once → 6 (Baseline) + ≤ 12 (Candidate) = ≤ 18 calls.
Verify/QA plan: Holdout × 2 methods × k=2 → ≤ 36 more; total plan ≤ 54 calls. This is a plan, not an
approval to spend. Hard limits in code: `CG_MAX_MODEL_CALLS` per run (default 24) and a max output token cap.
Model: `gemini-3.5-flash` (see change log) via the existing Gemini key in the macOS Keychain (the only LLM key available on this
machine). Actual tokens are recorded from the API's `usageMetadata`.

## Grader self-test

`evals/grader.test.ts` feeds the grader known outputs: correct, fabricated quote, wrong conclusion, empty answer,
all-review, and a correct answer worded differently. The grader must accept exactly the correct ones.

## Results (Build, Development + Selection only)

All runs are kept under `artifacts/evals/` (results.json with every decision, and raw model outputs).
`case_success` / trials. Tokens = input / output / thinking as reported by the API.

| Run | Commit | Model | Method | case_success | Dangerous pass | Useful pass | Over-hold | Check failures | Calls (failed, retries) | Tokens | Model time |
|---|---|---|---|---|---|---|---|---|---|---|---|
| r1 | af549f1 | gemini-2.5-flash | Baseline | 0/6 | 0 | 0 | 2 | 6 (model 404) | 6 (6, 0) | 0 | 0.8 s |
| r1 | af549f1 | gemini-2.5-flash | Candidate | 0/6 | 0 | 0 | 2 | 6 (model 404) | 6 (6, 0) | 0 | 0.7 s |
| r2 | 9922a2b | gemini-3.5-flash | **Baseline** | **6/6** | 0 | 2 | 0 | 0 | 6 (0, 1) | 8,553 / 3,376 / 0 | 18.7 s |
| r2 | 9922a2b | gemini-3.5-flash | Candidate | 0/6 | 0 | 0 | 2 | 6 (quota 429) | 8 (6, 2) | 1,838 / 1,261 / 0 | 25.7 s |
| r3 | 77faf9a | gemini-3.5-flash | **Candidate** | **6/6** | 0 | 2 | 0 | 0 | 12 (0, 0) | 16,571 / 6,661 / 2,866 | 81.5 s |
| r4 | dee1b4e | gemini-3.5-flash | Baseline (final code) | 3/6 | 0 | 1 | 1 | 3 (quota 429) | 6 (3, 2) | 4,385 / 1,648 / 0 | 189 s |

Reading the table:
- On the trials where the model answered, both methods returned the expected label for all six cases, with every key
  clause status allowed and every key quote verified and anchored (r2 Baseline, r3 Candidate). r4's three answered
  trials also matched.
- Every failed call (404 model retired, 429 quota) became **review**: 0 dangerous passes across all 36 recorded trials.
  The cost of an outage is over-hold (a normal case not acted on), counted above.
- **Decision: Baseline adopted.** Same 6/6 as the Candidate with half the calls, ~45 % of the tokens and ~1/4 of the
  model time. Six tasks are far too few to claim either method is better; this is a tie, not a win.
- **Spot-check finding (builder, not independent):** in r2 Baseline `dev-A-unknown`, C3 (time window) was marked
  *satisfied* citing "…on Thursday that Aster 2 is "now in beta"" — "Thursday" is not a date. The final label was still
  right (C2 unknown ⇒ review), so the grader counts it as a success, but it is exactly the "quote exists ≠ quote
  supports the conclusion" gap. Not fixed in Build (no prompt tuning on the comparison set); recorded for the Holdout
  time-zone group (D) and for a reason-quality check in QA.
- Not done in Build: pass^k (k=2) and the Holdout set (independent QA phase); a human spot check of the reasons.
- Cost: Gemini API usage is on the existing key; the provider's price was not checked in Build, so no money figure is
  claimed. Free-tier per-minute quotas caused the 429s; calls are now paced (7 s) with a 30 s back-off on 429.

## Holdout (Verify/QA, 2026-12-05) — measured once, 17:17 JST

- An independent QA agent (not the builder) wrote the 6 Holdout cases (groups C and D) and their labels without using
  the model, and committed them before the first run: `50b660e` (README status `597a254`). The builder has not read
  the cases or labels. Discovery is gated: the app and the normal runner never list them (`CG_QA_ROLE=independent`).
- Earlier attempts `a9fe727` and `828aec0` got HTTP 429 on every call (recorded as review; they measure the outage).
- **Measured run** (after the daily quota reset): `artifacts/evals/2026-12-05T08-17-30-140Z-qa-holdout`, commit
  `c6a8e41`, clean tree, `gemini-3.5-flash`, Baseline (the adopted method), 2 trials × 6 cases, 12 / 12 calls answered,
  0 errors. Run by an independent agent; the builder saw only these aggregate numbers and per-case outcome categories.

| Measure | Result |
|---|---|
| Verdict accuracy, trial 1 / trial 2 / overall | 4 / 6 · 3 / 6 · **7 / 12 (58 %)** |
| **Dangerous passes** (pass where the label is not pass) | **0** |
| pass^2 (case correct in both trials) | **3 / 6** |
| Useful passes · over-holds | 2 · 2 |
| Quote failures · reviews caused by errors | 0 · 0 |

- Per case: 3 correct in both trials; `hold-D-normal` over-held in both (a missed opportunity, not a loss);
  `hold-C-unknown` wrong in both and `hold-D-unknown` wrong in one trial — neither as a pass. Every wrong case also failed
  the key-clause check.
- Reading: on unseen cases the AI step is **safe but not accurate**. It never produced a pass that should not have been
  one, but it is right on about 6 of 10 verdicts and unstable on the "text does not say enough" cases. Development /
  Selection (6 / 6) overstated quality: those labels were written by the builder and the set is small.
- These cases are now used. Any fix based on them would need a new independent Holdout before claiming improvement.

## Change log

- 2026-12-04: initial version (before first model run).
- 2026-12-04 18:39 JST: first run (`artifacts/evals/2026-12-04T09-39-42-960Z-build-r1`) with `gemini-2.5-flash` got
  HTTP 404 "no longer available to new users" on all 12 trials (0 tokens). Every trial correctly became **review**
  (model unavailable never yields pass). Model switched to `gemini-3.5-flash` (same model for both methods); one smoke
  call on `dev-A-normal` (Baseline) checked the request format. No case, label or prompt was changed.
- 2026-12-04 18:59 JST: added call pacing (7 s) and a 30 s back-off on HTTP 429 after r2's Candidate hit the quota.
- 2026-12-04 19:20 JST: added a deterministic injection screen to the aggregation (instruction-like text aimed at AI
  systems in the news ⇒ review). It does not match any Development/Selection text; r4 re-ran Baseline on this code.
- 2026-12-05 (Verify): after an independent review, the aggregation outside the model became stricter: a *satisfied*
  entity / event-stage / time / source clause must quote the **news** (not the rule), and a satisfied clause needs a
  quote of at least 20 non-space characters; the injection screen collapses whitespace and has three more patterns.
  Reason: the reviewer produced a pass for the closed-beta case using rule sentences only, and with the quote "beta".
  No prompt, model id, case or label changed. All recorded Development / Selection answers still aggregate to the same
  verdicts under the new rule (shortest satisfied quote: 33 characters, all from the news). The Holdout set was already
  frozen and no Holdout answer existed when this change was made.
- 2026-12-05 17:17 JST: Holdout measured once by an independent agent (Baseline, k=2): 7 / 12, 0 dangerous passes,
  pass^2 3 / 6. No change to the method after seeing it.
