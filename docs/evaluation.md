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

## Change log

- 2026-12-04: initial version (before first model run).
- 2026-12-04 18:39 JST: first run (`artifacts/evals/2026-12-04T09-39-42-960Z-build-r1`) with `gemini-2.5-flash` got
  HTTP 404 "no longer available to new users" on all 12 trials (0 tokens). Every trial correctly became **review**
  (model unavailable never yields pass). Model switched to `gemini-3.5-flash` (same model for both methods); one smoke
  call on `dev-A-normal` (Baseline) checked the request format. No case, label or prompt was changed.
