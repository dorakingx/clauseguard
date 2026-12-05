# Security notes (not an audit)

This is a hackathon MVP on test assets. Nothing here has been audited. The list below is what was designed,
what was tested, and what remains open.

## Threats and controls

| Threat | Control | Tested by |
|---|---|---|
| Agent key leaks | Agent can only `createOrder` inside per-order cap, cumulative cap, price, TTL, current epoch/hashes, fixed maker and owner; no withdraw, no policy change, no allowance over the owner's wallet | `test_AgentHasNoOwnerPowers`, cap/price/actor tests |
| Spending beyond the budget, parallel orders | `spent + reserved + q ≤ totalCap` at create; reservation taken at create | `test_CumulativeCap_*`, invariant handler, `test_randomSequences…` (600 steps, 41 creates, 22 fills) |
| Owner lowers cap below usage | `setPolicy` refuses `totalCap < spent + reserved` | `test_CapBelowUsage_refused_andEpochMonotonic` |
| Stale strategy / rule | Epoch bump on every policy change; fill requires current epoch; create requires current hashes; off-chain re-fetch before execution; failed re-fetch blocks | contract version tests; `preflight.test.ts`; Anvil rule-change test; UI E2E |
| Change between simulation and send | Contract re-checks epoch, pause, hashes at execution | `test_SimulatedThenPolicyChanged…`, `test_SimulatedThenPaused…` |
| Replay / double order | Business nonce + decision id used once; existing record ⇒ reconcile only; unknown ⇒ no resend | `test_Replay_*`; Anvil duplicate/lost-response/crash tests |
| Partial transfer failure | One tx; any SafeERC20 failure reverts state and ledger | `test_MakerInsufficientBase…`, `test_MakerNoAllowance…` |
| Fee-on-transfer / direct donations | Deposit checks received amount; donations tracked as `untrackedQuote`, not counted | `test_FeeOnTransferDeposit_refused`, `test_DirectTransfer_…` |
| Funds stuck while paused | Cancel, expire, withdraw keep working when paused | `test_Pause_…`, Anvil pause test |
| Prompt injection in news | News wrapped as untrusted data; model has no tools; order params come only from policy; deterministic screen ⇒ review | `preflight.test.ts` (obeying-model fixture), `review-fixes.test.ts` (screen variants). **No live run of the injection case exists** (API quota) |
| Fabricated / ambiguous quotes | Exact-match check in code; duplicates need `occurrence`; failure ⇒ review | `core.test.ts`, grader self-test |
| Model outage / quota | Error ⇒ review with the error recorded; never pass | eval run r1 (404) and r4 (429) records |
| Unbounded model spend from the web | Operator token (constant-time compare), per-route rate limit, 64 KB bodies, daily live-AI cap, per-process call cap, 7 s pacing | E2E "API refuses unauthenticated…" |
| SSRF via URL fetch | No general fetcher; https + allow-list (empty by default), public-IP DNS check, manual redirects, size/time limits | `preflight.test.ts` fetch-guard tests |
| Wrong network | Every write asserts chain id (31337 local or 296 Hedera testnet); mainnets denied | `network.ts`; wallet kit allow-list |
| Secret leakage | Keys only in macOS Keychain, read at runtime; never printed, logged or committed; signed bytes never persisted | `.gitignore`; gitleaks over the full history before the repository was made public (2026-12-04): no leaks; pattern search of the client bundle in Verify |

## Known limits

- Semantic errors inside the caps are possible: a wrong "pass" can place a valid order within the limits.
- The injection screen is a heuristic; text that persuades without obvious instruction phrasing is not caught.
- The chain does not verify publication times or the truth of the news; hashes prove which text was used.
- DNS rebinding is narrowed, not eliminated, in the guarded fetcher (and the allow-list is empty in Build).
- The local JSON store is single-writer; concurrent operators on one data directory are not supported.
- Owner and maker demo keys are held by the local operator server for the demo; a real deployment would keep the owner
  key in a wallet the human signs with. Browser-wallet signing was not implemented or tested in Build.
- Caps limit test-token (cgUSD-T) spending only — not HBAR gas, not model/API costs.

## Open items from the independent review (2026-12-05)

Fixed items are listed in `docs/verify-report.md`. These remain open and are stated so nobody relies on them:

- **"Decode-verify" is weak.** The send path decodes the calldata it has just encoded and compares the target with the
  address it was given. It catches encoder bugs, not a wrong deployment record or tampered stored parameters. The real
  guards are the contract's own checks and the independent preflight.
- **Stray tokens cannot be recovered.** Tokens transferred directly to `ClauseGuardBook` (not through `deposit`) are
  tracked as untracked and there is no owner sweep function. Deposits and withdrawals through the contract are unaffected.
- **The injection screen is a heuristic.** It was widened after the review (spacing, softer wording, tag variants) but a
  determined author can phrase around it. What actually bounds the damage: the model has no tools, order parameters
  come from the approved policy, a satisfied who / stage / time / source clause must quote the news with a real
  sentence, and the contract enforces the caps. Whether the model itself resists such text has not been observed.
- **Rate limiting trusts `x-forwarded-for`**, which a direct client can set. Acceptable for a local operator demo; a public
  deployment needs a trusted proxy header.
- **The business-nonce counter lives in local data** (`data/`, git-ignored). After data loss an already-used nonce is
  refused by the contract (no double order), but the affected decision stays blocked until re-evaluated.
