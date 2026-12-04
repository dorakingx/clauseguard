# ClauseGuard — SPEC (Build phase)

> **Check the clause. Guard the order.**
> ClauseGuard checks whether a piece of news matches a trading trigger a human already approved,
> shows the cited evidence clause by clause, and only then places a capped, fully funded
> test-token limit order on Hedera testnet.

Status of this document: written at the start of Build (2026-12-04) from the human's development
spec (`docs/development-prompt.md`). No separate Brief or Design approval took place; the human chose
Build directly. Items marked *later phase* belong to Verify/QA or Demo & submission.

## 1. User and problem

A person who places prediction-market style orders when news breaks, but does not want to confuse
*announced* with *done*, *application* with *approval*, or *closed beta* with *public release*.
Today they either read every rule and article by hand under time pressure, or give a bot a keyword
("beta", "approved") and let it trade.

ClauseGuard turns the person's own pre-approved **news-reactive strategy** into clauses, checks a
saved news snapshot against those clauses *and* the market's full rule text, cites the exact
sentences, and lets an agent place an order only inside on-chain limits the owner set.

It does **not** decide the market outcome. Markets trade before resolution, so the trigger is
"the event my strategy reacts to has happened according to the sources I accept", not
"YES is already proven".

## 2. What is in scope (MVP)

1. Owner reviews a `StrategyPolicy` (trigger clauses, target, allowed sources, caps, price, TTL)
   and sets the matching constraints on-chain. Execution starts **disabled** (paused) until the Owner
   enables it.
2. A bounded AI step compares the full market rule text, the full news text and the approved strategy.
   It returns, per clause: `satisfied | not_satisfied | unknown`, a source id, an exact quote, a short
   reason and what is missing.
3. Code outside the model validates the schema, the source ids and every quote (exact match in the
   stored text), then aggregates: any required clause `not_satisfied` → **hold**; else any `unknown`
   → **review**; all satisfied → **pass**. Invalid output → **review**.
4. Only a valid, unexpired **pass** whose policy/rule/news hashes still match, and whose re-fetched rule
   text is unchanged, can be turned into an order. Amount, price, expiry, nonce and calldata are
   built deterministically from the policy, never from model output.
5. The order is a **fully funded test-token limit order**: the Owner's quote tokens are reserved in the
   `ClauseGuardBook` contract; a separate registered Maker account fills the whole order; base tokens go
   to the Owner and the reserved quote goes to the Maker in one transaction.
6. Unfilled orders can be cancelled (Owner) or expired (anyone, after expiry) to release the reservation;
   the Owner can withdraw the free balance at any time, including while paused.
7. One screen shows: clause ↔ quote mapping, verdict, decision version, order state, ledger
   (free / reserved / spent with read time) and real transaction links.

**Test assets; no market resolution or redemption.** The two tokens are dedicated test ERC-20s.
They are not YES/NO shares, not redeemable, and not connected to any real market or liquidity.

## 3. Out of scope

Outcome oracles, YES/NO redemption, AMM, partial fills, order-book matching, multi-user, multiple
chains, arbitrary tokens or routers, automatic daily budget reset, profit optimisation, agent
marketplaces, ENS, x402, HCS audit trail, ERC-8004 identity (all deferred until the core is complete),
general-purpose URL fetching, simulation/, paper/, pitch decks.

## 4. Data objects (see `docs/architecture.md` for fields)

`RuleSnapshot`, `NewsSnapshot`, `StrategyPolicy`, `Decision`, `OrderRecord` are separate objects.
Every text snapshot stores the raw bytes hash and the normalised text hash under a named
normalisation version (`cg-text-v1`). Policy hashes use a canonical JSON encoding (sorted keys,
no whitespace, integers as decimal strings) so key order never changes a hash.

## 5. Trust and permission boundaries

| Actor | Can | Cannot |
|---|---|---|
| Owner (human, Keychain test key) | deposit, set policy (bumps epoch), pause/unpause, cancel, withdraw free balance | — |
| Agent (Keychain test key, server-side) | `createOrder` within caps for the current epoch | withdraw, change policy, choose recipient/token/maker, transfer anything |
| Maker (separate demo account, also controlled by the builder) | `fillOrder` on Open orders of the current epoch before expiry | anything else |
| Anyone | `expireOrder` after expiry (funds stay with the Owner), read state | create/fill/cancel/withdraw |
| AI judge | read the three texts, return JSON | tools, wallets, shell, addresses, amounts |
| Public web visitor | view samples, recorded decisions and replays | run the model, sign, move funds |
| Operator (authenticated) | run live evaluation and the execution service | bypass pre-execution checks |

## 6. Acceptance criteria (Build)

Each line is a testable sentence; evidence lives in `docs/status.md`.

- A1 `forge test` covers: full fill with balance deltas; cancel and expire releasing the reservation and
  withdraw; cumulative cap rejection; insufficient deposit and zero amounts rejected without state change;
  policy update blocks fill of older orders while cancel still works; replay of nonce/decision id and
  double fill rejected; bad price / wrong actor rejected; Maker balance/allowance failure reverts everything;
  Agent cannot withdraw or change policy; pause blocks create/fill but not cancel/expire/withdraw;
  expiry boundary and max TTL; an invariant test over random create/fill/cancel/expire/policy sequences.
- A2 The quote check never passes an invented quote: unit tests with fabricated, ambiguous and missing quotes
  turn the decision into **review**.
- A3 A missing model key, missing document, oversized input or schema-invalid output never produces **pass**.
- A4 Text inside a news article that tries to change instructions, budget, recipient or tools has no effect on
  the order parameters (they are built from the policy only) — unit test + recorded live case.
- A5 Pre-execution checks refuse: expired decision, policy hash mismatch, on-chain epoch/hash mismatch,
  changed rule text on re-fetch, re-fetch failure (never treated as "unchanged"), budget exceeded, wrong chain id.
- A6 A send whose receipt is not obtained stays `unknown`; restart reconciles by business id and on-chain
  state; no automatic resend creates a second order.
- A7 The web UI shows the clause ↔ quote mapping with a verdict chip, the three data/judge/execution mode labels,
  order states, ledger with read time, and works at 320/390/1440 px with keyboard focus visible.
- A8 Development and Selection eval sets (6 cases) and the 12-case split plan are committed before the first
  model run; Baseline (1 call) and Candidate (≤2 calls) are both run and all trials are reported.
- A9 On Hedera testnet (chain id 296): deploy, policy, deposit, create, full fill with both balances changing,
  and cancel or expire → withdraw, each with a HashScan link and a re-read of contract state. *Requires test
  HBAR; if unavailable this stays not-run and is reported as such.*

## 7. Later phases (not claimed by Build)

Independent Verify/QA with 6 Holdout cases written by someone other than the builder, pass^k with k=2,
fresh-reviewer report, accessibility deep pass, public deploy of a read-only demo, public GitHub repository
(needs the human's approval), 2–4 min demo video with the human's own voice and an external SRT, submission form.

## 8. Limits stated up front

- The AI helps read documents. It does not verify that news is true, does not know the final market result,
  and does not promise profit or loss avoidance.
- Aggregation cannot catch a condition that nobody listed (extraction gaps).
- Hashes prove which documents and settings were used, not that their meaning was judged correctly.
- On-chain caps bound **quote-token spending only**; HBAR gas and LLM/API costs are measured separately.
- The contract cannot check when an article was published; the agent reports it, the chain does not verify it.
- If the Agent key leaks, the contract still enforces the caps, but a malicious order *inside* the caps is possible.
