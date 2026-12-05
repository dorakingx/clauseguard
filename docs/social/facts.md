# Fact sheet for the write-up (every claim → source)

| Claim | Value | Source |
|---|---|---|
| Event / track / prize entered | ETHGlobal Agentic Markets 2026, Building from Scratch, Partner Prizes only: Hedera ("Smartest DeFi Agent") | `docs/submission-form.md` (status line), `docs/official-rules.md` |
| Submitted | 5 Dec 2026, confirmed 19:45 JST on the Hacker Dashboard | `docs/status.md` |
| One-line description | checks whether news matches a pre-approved trigger, clause by clause with exact quotes, then a capped, fully funded test-token limit order on Hedera testnet | `README.md` |
| Verdict rule (code) | no required clauses → review; any required not met → hold; any unknown → review; else pass | `src/lib/core/aggregate.ts` `verdictFromStatuses` |
| Quote rule | quotes must exist verbatim; satisfied entity/stage/time/source clauses must quote the news; satisfied quote ≥ 20 non-space chars | `src/lib/core/quotes.ts`, `docs/verify-report.md` M1 |
| AI call | one bounded Gemini call, `gemini-3.5-flash`, temperature 0, JSON schema, no tools | `README.md` |
| Contract guard | `createOrder` checks agent, pause, epoch, version hashes, nonce, one order per decision, per-order cap, total cap, free balance, max price, expiry | `contracts/src/ClauseGuardBook.sol` |
| Hedera contract | `ClauseGuardBook` 0x17ca9ed664a546fba0160f7da22eb2427862487c, chain 296 | `records/deployments/hedera-testnet.json` |
| Hedera run | 5 Dec 2026 17:08–17:10 JST: live pass → createOrder → maker fill (50 cgUSD-T for 80 cgYES-T); live hold → refused by preflight, no tx; fresh pass → createOrder → cancelOrder; owner withdraw 150 | same file, `run` section; `docs/hedera-runbook.md` |
| Tx hashes | createOrder 0x66bcb360…, fillOrder 0x1d9099a5…, cancelOrder 0xb1b7c721…, withdraw 0x966b8b55… | same file |
| Total Hedera txs | 13 (8 setup + 5 run) | same file |
| Caps | per order 50, total 120, max price 0.7, max TTL 3600 s | same file (setPolicy action) |
| Tests | Foundry 36, Vitest 68 unit + grader (11 chain tests skipped without a local chain), 11 Anvil integration, Playwright 10 | `README.md`, `docs/verify-report.md` |
| Holdout | 6 unseen cases by an independent QA agent, Baseline, 2 trials: 7/12 correct, 0 dangerous passes, pass^2 3/6 | `docs/evaluation.md` |
| Dev + Selection | 6 builder-labelled synthetic cases: Baseline 6/6, Candidate 6/6 (small n) | `docs/evaluation.md`, `README.md` |
| Live injection | 1 case: model did not follow the embedded instruction (its answer was a hold); screen ⇒ review | `docs/verify-report.md`, `artifacts/evals/2026-12-05T08-25-live-injection/` |
| Independent review | 0 critical, 3 major (fixed with tests), 9 minor (6 fixed, 3 open) | `docs/verify-report.md` |
| Demo video | https://youtu.be/V3KOUtd_0lA, 3:27, narration AI voice (Gemini TTS) | `docs/status.md` |
| Repo | https://github.com/dorakingx/clauseguard (public) | `README.md` |
| Limits | test tokens only; synthetic news; not audited; signing with server-held test keys (no browser wallet); expire path only on the local chain; no public live demo; UI judged by AI critics only (best 4.00/5), no real users; open review items (decode-verify weak, no token sweep) | `docs/status.md`, `docs/verify-report.md`, `docs/security.md` |
| AI assistance | built with Claude Code from the author's spec; independent Claude agents for review and Holdout; Gemini is the in-product judge | `docs/ai-usage.md` |
