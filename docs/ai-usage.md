# AI usage disclosure

ETHGlobal asks for attribution of AI tools and, for spec-driven work, all specs and prompts. This file records both.

## 1. AI inside the product (runtime)

| Where | Model | What it does | What it cannot do |
|---|---|---|---|
| `src/lib/judge/` | Google `gemini-3.5-flash` (Gemini API), temperature 0, JSON schema | Reads the market rule, the news and the approved clauses; returns per-clause status, an exact quote, a short reason, what is missing | No tools, no wallet, no amounts/addresses/calldata; its answer is re-checked and aggregated by code |

Prompts are versioned in `src/lib/judge/prompts.ts` (`cg-judge-v1`, `cg-checklist-v1`). Raw model outputs of the
eval runs are kept under `artifacts/evals/*/raw/`.

## 2. AI used to build the project (development)

| Tool | Used for |
|---|---|
| Claude Code (Anthropic, model Claude Opus 5.5) in the Claude desktop app, with the App Studio skill | Wrote essentially all code, tests, synthetic scenarios, eval cases and docs in this repository from the human's development spec; ran the tests, the eval and the local chain; drafted this disclosure |
| Gemini API | Runtime judge (above) and the eval runs |

In Verify/QA (2026-12-05) the same tool ran with Claude Fable 5.2 and started separate agents that did not share the
builder's context: one reviewed the code against `SPEC.md` (findings in `docs/verify-report.md`), one wrote and ran the
Holdout set (the builder never read it), and pairs of critic agents scored UI screenshots (`docs/ui-iterations.md`).
These are AI reviewers, not human review.

Commits created by Claude Code carry a `Co-Authored-By: Claude` trailer.

Files that are AI-written: all of `src/`, `contracts/src`, `contracts/test`, `scripts/`, `evals/`, `e2e/`, `tests/`,
`scenarios/`, `docs/` (except `docs/development-prompt.md`), `README.md`, `SPEC.md`.

## 3. Human contributions (as of this record)

- Chose the idea and wrote the full development spec: `docs/development-prompt.md` (the spec-driven input;
  `SPEC.md` is the AI's concretisation of it for the Build phase).
- Owns the decisions on repository visibility, deployment, submission and testnet funding (see `docs/status.md`).
- Review of the code, the eval labels and the UI by the human: **not yet done** at the time of writing.
  The six Development/Selection labels were written by the AI builder, not by an independent annotator.

## 4. Spec-driven artifacts in this repo

`docs/development-prompt.md` (human spec) → `SPEC.md` (Build spec) → `docs/evaluation.md` (frozen eval plan) →
`docs/architecture.md`, `docs/security.md` → `docs/status.md` (evidence and requirement ledger).
