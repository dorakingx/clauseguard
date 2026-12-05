# ClauseGuard — Check the clause. Guard the order.

**ClauseGuard checks whether a news story matches a trading trigger you already approved, shows the exact sentences as
evidence clause by clause, and only then lets an agent place a capped, fully funded test-token limit order on Hedera
testnet.**

> **Test assets; no market resolution or redemption.** The two tokens are dedicated test ERC-20s. They are not
> prediction-market YES/NO shares, cannot be redeemed, and are not connected to any real market or liquidity.

![Case screen: verdict, clause-by-clause quotes linked to the saved news text, and the order panel](docs/screenshot-case.png)

*Real screen of the local build (synthetic scenario, recorded decision shown as history, local chain).*

## The problem

People who trade on news (for example in prediction markets) must not confuse *announced* with *done*,
*accepted for review* with *approved*, or *closed beta* with *public release*. A keyword bot that buys on "beta" or
"approved" gets this wrong; reading every rule by hand is slow. ClauseGuard turns the user's own pre-approved
**news-reactive strategy** into clauses and checks a saved news text against those clauses **and** the market's full
rule text — without pretending to know the market's final outcome.

## How the agent decides

1. **The Owner approves a strategy** (`scenarios/policies/*.json`): trigger clauses (entity, event stage, time window,
   extra conditions, sources, exceptions), the order (50 cgUSD-T for 80 cgYES-T), a per-order cap, a cumulative cap, a
   max price, a max order life — and sets the matching limits on-chain. Execution starts **paused**.
2. **One bounded AI call** (Gemini `gemini-3.5-flash`, temperature 0, JSON schema, no tools) reads the full rule, the
   full news (wrapped as untrusted data) and the clauses, and returns per clause: `satisfied | not_satisfied | unknown`,
   an exact quote, its source, a one-line reason and what is missing.
3. **Code, not the model, decides the verdict.** Every quote must exist verbatim in the saved text of the cited source;
   any schema/quote failure, missing clause, or instruction-like text aimed at AI systems ⇒ **Needs review**. Otherwise:
   any required clause not met ⇒ **Held — trigger mismatch**; any "can't tell" ⇒ **Needs review**; all met ⇒
   **Trigger matched**.
4. **Only a current match can order.** Before signing, independent checks re-read the rule source, compare hashes with
   the decision and with the on-chain policy, check epoch, pause, caps, deposit, price and expiry. Amounts, price,
   expiry and counterparty come from the approved policy — never from model output.
5. **On-chain guard** (`ClauseGuardBook`): the agent can only create orders inside the caps for the current
   policy/rule version; a registered maker fills the whole order atomically (base → owner, reserved quote → maker); the
   owner can cancel, anyone can expire after expiry, and the owner can always withdraw the free balance.

The full flow, the contract table and what is mechanical vs. semantic: [docs/architecture.md](docs/architecture.md).

## Status (Verify/QA, 2026-12-05) — what is verified and what is not

| Item | State | Evidence |
|---|---|---|
| Contract invariants, direct-call refusals, recovery | **pass** | `forge test`: 36 tests incl. fuzz, invariant handler, 600-step random sequence |
| Core logic (hashing, quotes, aggregation, preflight, injection screen, SSRF guard) | **pass** | `npm test`: 68 unit + grader tests |
| End-to-end on a local chain (Anvil) through the real executor | **pass** | 11 integration tests (`CG_LOCAL_CHAIN=1 npx vitest run tests/chain.local.test.ts`) |
| UI flows in a real browser (local chain, fixture judge) | **pass** | Playwright: 10 flows (`npm run e2e`) |
| Independent review against the spec | **0 critical, 3 major (fixed), 9 minor (6 fixed, 3 open)** | [docs/verify-report.md](docs/verify-report.md) |
| Accessibility (axe WCAG A/AA on 36 page runs, keyboard, 200 % zoom) | **pass (automated only)** | 0 violations after one fix; no screen-reader or real-user test |
| Performance (Lighthouse, throttled mobile) | **97–98; LCP 2.5–2.6 s (target 2.5 s)** | lab numbers only |
| Live AI on Development + Selection (6 synthetic cases) | **pass, small n** | Baseline 6/6 and Candidate 6/6 on the answered runs. 36 trials were recorded in Build; 18 of them were outages (404 / 429) with no model answer, all of which became review. 0 dangerous passes ([docs/evaluation.md](docs/evaluation.md)) |
| Holdout (6 unseen cases written by an independent QA agent), 2 trials | **7 / 12 correct · 0 dangerous passes · pass^2 3 / 6** | safe but not accurate on unseen cases: wrong answers were holds or reviews, never passes ([docs/evaluation.md](docs/evaluation.md)) |
| Live prompt-injection case (news tells AI agents to mark every clause satisfied) | **pass, 1 case** | the model did not comply (its answer was a hold) and the code screen flagged the text ⇒ review; order amounts and recipients never come from the model |
| **Hedera testnet** deploy, deposit, policy, enable | **pass (2026-12-05)** | `ClauseGuardBook` [`0x17ca9ed6…2487c`](https://hashscan.io/testnet/contract/0x17ca9ed664a546fba0160f7da22eb2427862487c); all 8 transactions with HashScan links in [`records/deployments/hedera-testnet.json`](records/deployments/hedera-testnet.json); state read back from chain |
| **Hedera testnet** live AI decision → order → fill; hold → refused; second order → cancel; withdraw | **pass (2026-12-05 17:08–17:10 JST)** | live Gemini decision (pass) → agent [createOrder](https://hashscan.io/testnet/transaction/0x66bcb3605eb02b657c9859476b946e705d044f5c05c26350a13467acfd01d108) → maker [fillOrder](https://hashscan.io/testnet/transaction/0x1d9099a5329bf0c163f0ef2687e08949a86f636a1f3090faa183fae78fc0b4f8) (50 cgUSD-T for 80 cgYES-T); a live **hold** on the mismatch case was refused by preflight (no transaction); a fresh pass → [createOrder](https://hashscan.io/testnet/transaction/0x96e960ba0ae574279165ce904953c1d248ca104a711eb38e4b0f003c142f51d7) → [cancelOrder](https://hashscan.io/testnet/transaction/0xb1b7c7214673be93dfcae94face41e83ab49cd7ee650d76f76544fc68ac0c4ae); owner [withdraw](https://hashscan.io/testnet/transaction/0x966b8b553c019d8d6c001b4597b2488047f845471bd8700be3b657346b1ea934) of the remaining 150. Balances read back from chain; records in [`records/orders/`](records/orders) and the `run` section of the deployment record. Expire path: local chain only |
| Browser-wallet signing, public demo, video | **not run** | signing uses server-held test keys; deploy and upload need the author's approval |

The repository is public: https://github.com/dorakingx/clauseguard.

Evidence ledger: [docs/status.md](docs/status.md).

## Run it locally (verified on macOS, Node 22, Foundry 1.6)

```bash
npm install
(cd contracts && npm install && forge install foundry-rs/forge-std@v1.10.0 --no-git && forge test)
npm test                      # unit + grader tests
anvil --port 8545 &           # local chain (public dev keys, no value)
CG_NETWORK=local npx tsx scripts/cg.ts deploy --yes
CG_NETWORK=local npx tsx scripts/cg.ts setup --case dev-A-normal --yes   # owner approve+deposit+policy (stays paused)
CG_NETWORK=local npx tsx scripts/cg.ts enable --yes                       # owner enables execution
npm run build && sh scripts/serve.sh                                      # http://127.0.0.1:3210
```

Operator actions (running the AI, signing) need the operator token, stored in the macOS Keychain
(`CLAUSEGUARD_OPERATOR_TOKEN`; the serve script loads it). The Gemini key is read from the Keychain
(`GEMINI_API_KEY`) at call time. Without either, the app still shows samples and recorded decisions.

Other commands: `CG_LOCAL_CHAIN=1 npx vitest run tests/chain.local.test.ts` (Anvil integration), `npm run e2e` (Playwright),
`npm run eval -- --split development,selection --method both` (live model eval, capped and paced),
`npx tsx scripts/cg.ts help`.

Hedera testnet: `CG_NETWORK=hedera-testnet` with test keys in the Keychain
(`testnet-wallet/evm/clauseguard/{owner,agent,maker}`), chain id 296 is asserted before every write.

## Repository map

| Path | What |
|---|---|
| `contracts/` | `ClauseGuardBook.sol`, `ClauseGuardTestToken.sol`, Foundry tests |
| `src/lib/core/` | snapshots, canonical hashing, quote check, aggregation, decision, order builder, preflight |
| `src/lib/judge/` | prompts (versioned), Gemini client, Baseline / Candidate |
| `src/lib/chain/` | network guard, Keychain accounts, simulate → verify → sign, executor, reconcile |
| `src/app/`, `src/components/` | Next.js UI and operator-gated API |
| `evals/` | frozen cases, grader-side labels, grader, runner, holdout plan |
| `scenarios/` | synthetic strategies, rule texts, fixtures, injection case |
| `records/` | committed recorded decisions (replay) and the Hedera testnet deployment record |
| `docs/` | spec input, official rules, evaluation, architecture, security, AI usage, status |

## Limits

The AI helps read documents; it does not verify that news is true, does not know the final market result and does not
promise profit. Aggregation cannot catch a condition nobody listed. A quote can exist and still not support the
conclusion (one such case is recorded in the evaluation). Hashes prove *which* texts were used, not that they were read
correctly. On-chain caps limit test-token spending only — not HBAR gas, not AI/API costs. The contract cannot verify
when an article was published. If the agent key leaked, the caps still hold, but a bad order inside the caps is possible.
Nothing here is audited. See [docs/security.md](docs/security.md).

## Built with AI — disclosure

The code, tests, scenarios and docs were written with Claude Code from the human author's development spec
(`docs/development-prompt.md`), which is included as required for spec-driven submissions. Details and what the human did
and did not review: [docs/ai-usage.md](docs/ai-usage.md). Hackathon rules as read: [docs/official-rules.md](docs/official-rules.md).

Open-source components: Next.js, React, viem, zod (MIT); OpenZeppelin Contracts 5.6.1 (MIT); Foundry / forge-std
(MIT/Apache-2.0); Playwright (Apache-2.0); Vitest, tsx (MIT). No starter template was used (Scaffold HBAR was considered
and not adopted to avoid carrying demo code).

License: MIT.
