# ClauseGuard — status (canonical record)

| Field | Value |
|---|---|
| Project code | `clauseguard` |
| Updated | 2026-12-05 19:45 JST |
| Phase | **Verify/QA done on the local build; ship preparation** (nothing published or submitted) |
| Deadline | "Sunday, December 6th 2026 at 12:00 pm EST" = **2026-12-07 02:00 JST**; late submissions are not accepted |
| Repo | **public** https://github.com/dorakingx/clauseguard (made public 2026-12-04 on the author's decision; history scanned with gitleaks before publishing: no leaks) |
| Demo URL | none (a public deploy needs the author's approval) |
| Video | narrated with Gemini TTS on the author's decision (2026-12-05 17:45 JST) although the event rules say "DO NOT use a text to speech synthesizer / AI Voiceover" — risk accepted by the author; disclosed on the end card; `demo/out/` (not in git); on YouTube (@dorakingxyz, public since 19:46 JST): https://youtu.be/V3KOUtd_0lA |
| Submission | **submitted** by the author on 2026-12-05 (confirmed 19:45 JST): ETHGlobal Agentic Markets, Building from Scratch, Partner Prizes only — Hedera; editable until the deadline |
| Dashboard | App Studio hub (private claude.ai artifact), project `clauseguard` |

## Where it stands

1. **Local main path end to end — yes.** Decision → preflight → simulate / sign → Open → maker fill, through the CLI,
   the library tests and the browser UI.
2. **Verify/QA — done on the local build.** Results, the independent review and its fixes: `docs/verify-report.md`.
3. **Hedera testnet — agent run end to end (17:08–17:10 JST).** Contracts deployed and configured at 15:35–15:37 JST
   (`ClauseGuardBook` `0x17ca9ed664a546fba0160f7da22eb2427862487c`). When the Gemini quota came back at 17:08 JST: live
   decision (pass) → createOrder → maker fill; live hold on the mismatch case → refused by preflight, no transaction; a fresh
   pass → createOrder → cancelOrder; owner withdraw of the remaining 150 cgUSD-T. Balances read back (book holds 0;
   spent 50 of the 120 cap). 13 transactions, all with HashScan links (`records/deployments/hedera-testnet.json`,
   `records/orders/`). The expire path was exercised on the local chain only.
4. **Live AI — Holdout measured (17:17 JST).** On 6 unseen cases written by an independent QA agent, 2 trials:
   7 / 12 correct, **0 dangerous passes**, pass^2 3 / 6. Safe but not accurate; Build's 6 / 6 was on builder-labelled
   cases. Live injection case: the model ignored the embedded instruction; the code screen made it review.
5. **UI — AI-critic loop stopped at a plateau** (best 4.00 / 5 lower-of-two, last 3.82, 98 rounds); no real-user test.

## Requirement ledger (SPEC.md §6)

| ID | Requirement | State | Evidence |
|---|---|---|---|
| A1 | Contract behaviours and invariants | pass (local) | `cd contracts && forge test` → 36 passed |
| A2 | Fabricated / ambiguous / missing quotes ⇒ review | pass | `tests/core.test.ts`, `tests/review-fixes.test.ts` (decision level), `evals/grader.test.ts` |
| A3 | No key / model error / missing or oversized document / invalid output never passes | pass | `tests/review-fixes.test.ts` (injected failing caller, empty and oversized documents); eval records r1 (404), r4 (429) and the Holdout runs: every failure ⇒ review |
| A4 | Injection cannot change order params | pass (unit) · **live: pass, 1 case** | `tests/preflight.test.ts`, `tests/review-fixes.test.ts`; live run 2026-12-05 on `demo-injection`: the model did not follow the embedded instruction (its own answer was a hold: 2 met, 3 not met) and the code screen flagged the text, so the verdict was review (`artifacts/evals/2026-12-05T08-25-live-injection/`) |
| A5 | Preflight refusals (expiry, hashes, epoch, re-read failures, caps, chain, tampered or scripted decisions, second order for the same news) | pass | `tests/preflight.test.ts`, `tests/review-fixes.test.ts` (13-row table), Anvil tests, UI E2E |
| A6 | Unknown sends reconciled, no double order | pass (local) | Anvil tests "lost RPC response", "crash after signing", "re-evaluation of the same news"; UI E2E "Unknown → Reconcile" |
| A7 | UI: clause ↔ quote, modes, order states, ledger read time, 320 / 390 / 1440, focus | pass (local; automated + AI critics) | `npm run e2e` 10 / 10; axe 0 violations on 36 runs; capture gate on 48 shots; no human or screen-reader test |
| A8 | Eval set frozen before first run; both methods run; all trials reported | pass | commit `bd4557a` precedes the first model call; `docs/evaluation.md` |
| A9 | Hedera testnet deploy → create → fill → cancel / expire → withdraw | **pass** (cancel path; expire on the local chain only) | `records/deployments/hedera-testnet.json` (13 HashScan links incl. the `run` section), `records/orders/`; live Gemini decisions 2026-12-05 17:08–17:10 JST |

## Evidence index

| Kind | What | Where |
|---|---|---|
| test | Foundry 36 / 36 | `contracts/test/*` |
| test | Vitest 67 / 67 unit + grader; 11 / 11 Anvil integration | `tests/`, `evals/grader.test.ts` |
| test | Playwright 10 / 10 UI flows (local chain, fixture judge) | `e2e/flows.spec.ts` |
| review | Independent review: 0 critical, 3 major fixed, 9 minor (6 fixed, 3 open) | `docs/verify-report.md` |
| qa | axe, keyboard, zoom, Lighthouse, audit, bundle and header checks | `docs/verify-report.md` |
| eval | Build: r2 Baseline 6/6, r3 Candidate 6/6; outages ⇒ review | `artifacts/evals/*-build-*` |
| eval | Holdout: frozen `50b660e`; 429 runs `a9fe727`, `828aec0`; measured run 7 / 12, 0 dangerous passes, pass^2 3 / 6 | `artifacts/evals/2026-12-05T08-17-30-140Z-qa-holdout`, `docs/evaluation.md` |
| ui | 98 critic rounds, scores per round | `docs/ui-iterations.md`, `docs/ui-decisions.md` |
| local tx | Anvil only (no public value) | `data/` (not committed) |

Evidence tiers are kept apart: **Anvil tests**, **mock-key UI E2E** (local, fixture judge), **real browser-wallet
signing (not done)**, **Hedera testnet (done: CLI with Keychain test keys, live AI decisions)**.

## Blocked on the author

1. ~~Test HBAR~~ — received 2026-12-05 (10 + 100 HBAR); contracts deployed and configured.
2. ~~Gemini quota~~ — the daily free quota reset at 17:00 JST (midnight Pacific); the Hedera run used 3 calls. The
   Holdout run (12 calls) and the live injection case (1) follow on the same quota.
3. **Public demo deploy, video narration and upload, submission** — the author's actions; text and files are prepared.
4. Registration, track (Classic vs Continuity), team: not checked by the builder.

## History

- 2026-12-04 18:20 JST — Build started from the author's development spec; official rules read.
- 2026-12-04 18:30 — spec, rules record and the frozen eval set committed (`bd4557a`) before any model call.
- 2026-12-04 18:40–19:20 — contracts + tests, core pipeline, Gemini judge, eval r1–r4, executor + Anvil tests, web UI + E2E.
- 2026-12-04 — repository made public on the author's decision.
- 2026-12-04 → 12-05 — UI quality loop (98 rounds), stopped at a plateau on the author's instruction.
- 2026-12-05 17:08–17:10 — Hedera testnet agent run with live Gemini decisions (`c6a8e41`).
- 2026-12-05 14:35–15:12 — Verify/QA: suites re-run, accessibility / performance / security checks, independent review
  (fixes in `e00a937`), Holdout set written and frozen by an independent QA agent (not measured: quota).
