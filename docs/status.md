# ClauseGuard — status (canonical record)

| Field | Value |
|---|---|
| Project code | `clauseguard` |
| Updated | 2026-12-04 19:05 JST |
| Phase | **Build** (in progress; not handed to Verify/QA yet) |
| Deadline | "Sunday, December 6th 2026 at 12:00 pm EST" = **2026-12-07 02:00 JST** — about 55 h left at this update |
| Repo | **public** https://github.com/dorakingx/clauseguard (made public 2026-12-04 on the human's "D1 A"; history scanned with gitleaks: no leaks) |
| Demo / video / submission | none (not created; later phases) |
| Dashboard | App Studio hub (private claude.ai artifact), project `clauseguard` |

## Build completion report

1. **Local main path end to end — yes.** Fixture or live decision → preflight → simulate/verify/sign → Open → maker
   fill on Anvil, through the CLI, the library tests and the browser UI (Playwright).
2. **Contract invariants, direct-call refusals, recovery — yes (local).** 36 Foundry tests incl. invariants; 10 Anvil
   integration tests through the executor.
3. **Live AI — yes, on 6 synthetic cases** (Development + Selection), both methods, all trials recorded. The public UI
   shows those recorded decisions as **Replay**. Some later live calls failed with quota errors (429) and correctly became
   review. Gemini quota is exhausted at this update.
4. **Hedera testnet — not run.** The shared EVM test funder has 0 HBAR on Hedera testnet; nothing was deployed there.
5. **Eval facts:** Baseline 6/6, Candidate 6/6 (one run each); Baseline adopted (tie, fewer calls). Holdout not created
   (by design, independent QA). pass^k not run. Labels written by the builder (no independent annotator).
6. **Git / GitHub:** public repo dorakingx/clauseguard; `main` pushed and remote HEAD verified.
7. **Ready for next phase?** Verify/QA can start on the local build. Hedera evidence (A9) and a public repo are blocked on
   the human (test HBAR; repository decision). Live re-runs are blocked on the Gemini quota.

## Requirement ledger (SPEC.md §6)

| ID | Requirement | State | Evidence |
|---|---|---|---|
| A1 | Contract behaviours and invariants | pass (local) | `cd contracts && forge test` → 36 passed (commit adae052+) |
| A2 | Fabricated / ambiguous / missing quotes ⇒ review | pass | `tests/core.test.ts`, `evals/grader.test.ts` |
| A3 | No key / missing doc / oversize / invalid output never passes | pass | unit tests; eval r1 (404) and r4 (429) records: every failure ⇒ review |
| A4 | Injection cannot change order params | pass (unit) / live: not run | `tests/preflight.test.ts`; the live run on `demo-injection` hit quota 429 (became review) |
| A5 | Preflight refusals (expiry, hashes, epoch, re-fetch failure, budget, chain) | pass | `tests/preflight.test.ts`, Anvil test "rule change", UI E2E |
| A6 | Unknown sends reconciled, no double order | pass (local) | Anvil tests "lost RPC response", "crash after signing"; UI E2E "Unknown → Reconcile" |
| A7 | UI: clause↔quote, modes, order states, ledger read time, 320/390/1440, focus | pass (local, AI-checked screenshots) | `npm run e2e` 9/9; `artifacts/screens/build-*`; no human or screen-reader test |
| A8 | Eval set frozen before first run; both methods run; all trials reported | pass | commit bd4557a precedes first model call; `docs/evaluation.md` |
| A9 | Hedera testnet deploy → create → fill → cancel/expire → withdraw | **not-run** | blocked: 0 HBAR on the test funder |

## Evidence index

| Kind | What | Where |
|---|---|---|
| test | Foundry 36/36 | `contracts/test/*` |
| test | Vitest 36/36 unit + grader; 10/10 Anvil integration | `tests/`, `evals/grader.test.ts` |
| test | Playwright 9/9 UI flows (local chain, fixture judge) | `e2e/flows.spec.ts` |
| eval | r2 Baseline 6/6, r3 Candidate 6/6, r1/r2/r4 failures ⇒ review | `artifacts/evals/*/results.json` |
| screens | 390 / 1440 px, home + 3 cases | `artifacts/screens/build-*.png` |
| local tx | Anvil only (no public value): deploy, setup, create, fill | `data/` (not committed) |

Evidence tiers are kept apart: **Anvil tests**, **mock-key UI E2E** (local, fixture judge), **real browser-wallet
signing (not done)**, **Hedera testnet (not done)**.

## Blockers and decisions needed

1. **Test HBAR (needs you).** Reported sent on 2026-12-04, but at 19:20 JST the address does not exist on Hedera testnet, mainnet or previewnet (mirror-node lookups) and RPC balance is 0. Please check the destination. Send ~100 Hedera **testnet** HBAR to the shared test funder
   `0xDFD9eeD2f81e53D0E0931bbf546B582De1a461c2` (e.g. from portal.hedera.com). Then Build continues with deploy → order
   → fill → cancel/expire → withdraw on chain 296 with HashScan links.
2. **GitHub repository and visibility — decided 2026-12-04: "D1 A" (public now).** The Hedera prize requires a public GitHub repo, and the
   workshop reportedly expects repos public during the event and judging. The repo is local only today. Making a
   repository (and its visibility) is your call; nothing has been pushed. Secret/path scan of tracked files: clean
   (grep-based; gitleaks not installed).
3. **Gemini quota.** Live calls currently return HTTP 429. Options: wait for the quota to reset, or enable billing on the
   key. Remaining planned live calls: 3 Baseline re-runs + 1 injection case (+ QA later).
4. Registration, track (Classic vs Continuity), team: not checked; nothing submitted.

## Not done in Build (stated, not hidden)

Hedera testnet run; browser-wallet signing; independent QA and Holdout; UI quality loop with independent critics
(only builder review of screenshots); accessibility at 200 % zoom and with a screen reader; public deployment; demo
video and SRT; submission text; GitHub push.

## History

- 2026-12-04 18:20 JST — Build started from the human's development spec; environment checked; official rules read.
- 2026-12-04 18:30 — spec, rules record and the frozen eval set committed (bd4557a) before any model call.
- 2026-12-04 18:40–19:00 — contract + 36 tests; core pipeline; Gemini judge; eval r1–r4; executor + Anvil E2E;
  web UI + Playwright E2E; docs.
