# Architecture

```
            human Owner (approves strategy + limits, runs owner commands)
                         │ setPolicy / deposit / pause / cancel / withdraw
                         ▼
 ┌──────────── off-chain (Next.js server, Node) ────────────┐        ┌──────── Hedera testnet (chain 296) ────────┐
 │ sources/  synthetic scenario files, pasted text,         │        │ ClauseGuardBook (one contract, not          │
 │           guarded fetch (allow-list, empty by default)   │        │ upgradeable): policy + epoch, pause,         │
 │ core/     snapshot (cg-text-v1, sha256), canonical JSON, │        │ ledger (free / reserved / spent), escrow,    │
 │           quote check, aggregation, decision ids,        │        │ orders (Open/Filled/Cancelled/Expired)       │
 │           order builder, preflight                       │        │                                               │
 │ judge/    Gemini, JSON schema, no tools ── reads only ──►│ verdict│ cgUSD-T (quote)   cgYES-T (base)             │
 │ chain/    simulate → decode-verify → sign → persist hash │──────► │ fixed vanilla ERC-20s, 6 decimals, test only │
 │           → broadcast → receipt → re-read                │ create │                                               │
 │ store/    data/*.json (decisions, raw outputs, orders,   │        │  Agent: createOrder only                     │
 │           nonce counter)                                 │        │  Maker: fillOrder only (registered account)  │
 │ app/      UI + operator-gated API                        │        │  Anyone: expireOrder after expiry            │
 └──────────────────────────────────────────────────────────┘        └───────────────────────────────────────────────┘
```

## Data flow for one decision

1. **Snapshots.** Rule and news text → `cg-text-v1` normalisation (BOM, CRLF, NFC, trailing spaces, outer blank
   lines). Both the raw-bytes sha256 and the normalised-text sha256 are kept; only the normalised text is shown to
   the model and used for quote checks. Inputs over 20,000 characters are refused, never truncated.
2. **Strategy policy** (`scenarios/policies/*.json`, `cg-policy-v1`) is validated with zod and hashed as canonical
   JSON (sorted keys, no whitespace, integers as strings) — key order never changes the hash.
3. **Judge** (Baseline, adopted): one Gemini call with the full rule, full news and the clauses, temperature 0,
   JSON schema, capped tokens, no tools. The news is wrapped as untrusted data. Candidate (two calls: rule
   checklist → judge) exists for comparison and was not adopted (same score, twice the calls).
4. **Aggregation outside the model** (`core/aggregate.ts`): schema → every clause once → every satisfied /
   not_satisfied quote found exactly in the stored text of the cited source (duplicates need `occurrence`) →
   unknown must say what is missing → deterministic injection screen → verdict
   (`not_satisfied` ⇒ hold, else `unknown` ⇒ review, else pass). Any check failure ⇒ review.
5. **Decision** gets `decision_id` (sha256 of the canonical decision core) and `evidence_digest` (sha256 of rule
   hash, news hash, policy hash and each clause's status/source/span). Valid for `decision_ttl_seconds`.
6. **Effective state.** A pass becomes "Needs review" (history kept) when it expires or when the policy, rule
   text or news text hash no longer matches what is current — including when the rule cannot be re-read.

## Data flow for one order

1. Existing order record for the decision? → reconcile only; never a second order.
2. Allocate and persist the **business nonce** (separate from the EOA nonce).
3. Read chain view: chain id, epoch, pause, on-chain policy, free/reserved/spent, nonce used, decision used.
4. Build params **only** from the policy (amounts), decision (ids), chain (epoch), nonce and clock
   (`expiry = min(decision.valid_until, now + maxTtl) − 30 s`).
5. **Preflight** (independent code): verdict, staleness, re-fetched rule hash, chain id, pause, agent, strategy /
   rule / market hashes on-chain, epoch, amounts equal policy, per-order and cumulative caps, deposit, price,
   expiry bounds, nonce and decision unused. Any failure ⇒ `blocked`, nothing signed.
6. **simulate** (`eth_call`) → **decode the calldata back and compare** with the intended call → sign with an
   explicit EOA nonce → compute the tx hash from the signed bytes and **persist it before broadcast** → broadcast →
   wait for the receipt. No receipt ⇒ `unknown`.
7. Re-read the order by `orderIdByDecision` and the balances; store before/after.
8. Reconcile: order found on-chain ⇒ confirmed; receipt reverted ⇒ reverted; EOA nonce consumed without our tx ⇒
   dropped (reverted); otherwise still unknown. Retry is allowed only after a proven failure and reuses the same
   business nonce and decision id (the contract would refuse a duplicate anyway).

## Contract (`contracts/src/ClauseGuardBook.sol`)

One owner (immutable), fixed quote/base tokens (immutable), one agent and one maker (in the policy).

| Function | Who | Effect |
|---|---|---|
| `deposit(amount)` | owner | quote → contract; checks the received amount equals `amount` (refuses fee-on-transfer) |
| `withdrawFreeBalance(amount)` | owner | free quote → owner; works while paused |
| `setPolicy(p)` | owner | new epoch (monotonic); refuses `totalCap < spent + reserved`; old Open orders become unfillable |
| `setPaused(bool)` | owner | starts **paused**; pause stops create and fill only |
| `createOrder(params)` | agent | checks epoch, hashes, amounts > 0, decision/nonce unused, per-order cap, `spent + reserved + q ≤ totalCap`, `q ≤ free`, `q·den ≤ b·num`, `now < expiry ≤ now + maxTtl`; reserves quote |
| `fillOrder(id)` | maker | Open, current epoch, `now < expiry`; base maker → owner and reserved quote → maker in one tx |
| `cancelOrder(id)` | owner | Open → Cancelled, reservation → free; any epoch, even while paused |
| `expireOrder(id)` | anyone | Open and `now ≥ expiry` → Expired, reservation → free (caller gets nothing) |

No `execute`, `delegatecall`, arbitrary recipient, router or unlimited approval. SafeERC20 + ReentrancyGuard
(OpenZeppelin 5.6.1), checks-effects-interactions. Order id = keccak256 of chain id, contract, epoch, market,
strategy hash, rule hash, amounts, expiry, nonce, decision id, evidence digest.

## Mechanical guarantees vs. semantic judgement

| Enforced by code / contract | Depends on the AI reading correctly |
|---|---|
| amounts, price, expiry, counterparty, recipient, caps, pause, epoch, replay | whether "open beta" meets "publicly available", whether "accepted for review" is approval |
| quotes exist verbatim in the saved text | whether the quote *supports* the conclusion (shown to the user; graded in evals) |
| rule text unchanged since the decision (hash) | whether the clause list covers every condition (extraction gaps are not caught) |

## Storage and hosting

`data/` (git-ignored) holds JSON documents written atomically. It is a local store: a host without a persistent
disk would lose it, so a public deployment must either be read-only (serving `records/`) or use a persistent store —
not decided in Build. `records/` (committed) holds sanitized recorded decisions, order records and the Hedera
deployment addresses for replay. Execution keys stay in the operator's macOS Keychain; a public demo server must not
hold them.

## Keys

Gemini key: Keychain service `GEMINI_API_KEY` (read at call time). Hedera test keys: Keychain services
`testnet-wallet/evm/clauseguard/{owner,agent,maker}` (App Studio wallet kit). Operator token: Keychain
`CLAUSEGUARD_OPERATOR_TOKEN`. Local Anvil uses its public development mnemonic. Nothing secret is written to files.
