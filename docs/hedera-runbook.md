# Hedera testnet runbook (chain id 296)

**2026-12-05 15:23 JST:** the author sent 10 test HBAR; the funder now exists as `0.0.11740960` with 10.0 HBAR.
Re-measured on a throwaway local chain with the current code: deploy of the three contracts = 3,206,177 gas
(≈ 6.4 HBAR at the 2026-12-05 testnet gas price of 2e-6 HBAR per gas); owner setup + enable ≈ 0.5 M gas (≈ 1 HBAR);
createOrder 264 k, fillOrder 133 k, cancelOrder 38 k gas. **One minimal complete run ≈ 9 HBAR.** The funder tool keeps a
5 HBAR reserve it will not send, so 10 HBAR leaves 5 spendable — not enough to finish even the deployment.
The official faucet page now offers 10 testnet HBAR per day (the docs still say 100).

Per wallet (owner deploys): **owner ≈ 7.5 HBAR** (deploy 6.4 + setup 0.8 + enable / cancel / withdraw ≈ 0.3),
agent ≈ 1.1 (two orders), maker ≈ 0.4 (approve + fill).
~15:30 JST: funder → agent 2 HBAR (`0xafe5c0db…`), funder → maker 1 HBAR (`0x800c9873…`). The funder then held 4.69 HBAR:
besides the 3 HBAR sent, ≈ 2.3 HBAR went on fees, mostly Hedera's automatic account creation for the two new
addresses. The funder is now below its 5 HBAR reserve and sends nothing more.
15:34 JST: the author registered on the developer portal and sent 100 HBAR to the funder (104.69 HBAR).
15:35–15:37 JST: funder → owner 12 HBAR; deploy (3 contracts, 6.09 HBAR incl. owner account creation), approve,
deposit 200, setPolicy, maker approve, enable. Owner left with 5.15 HBAR, agent 2, maker 0.91. Every transaction is in
`records/deployments/hedera-testnet.json`. Remaining: the live AI decision → order → fill → cancel / expire → withdraw
(Gemini quota).
Also: an order on Hedera needs a **live** AI decision (scripted fixture decisions execute on the local chain only), so the
order steps also wait for Gemini quota.

Measured 2026-12-04: `eth_gasPrice` on testnet.hashio.io = 1,830 gwei-equivalent (1.83e-6 HBAR per gas).
Estimated need for the full Build run: ~40 HBAR (3 deployments ≈ 10, owner setup/actions ≈ 15, ~6 orders + fills +
cancel/expire ≈ 10, margin). Requested from the human: ~100 test HBAR to the shared test funder.

Every write asserts chain id 296 and goes through simulate → decode-verify → sign → persist hash → broadcast → receipt.
Keys: macOS Keychain `testnet-wallet/evm/clauseguard/{owner,agent,maker}` (owner also deploys).

```bash
TW=tw   # the builder's capped test-wallet CLI (keys in the macOS Keychain; testnets only)
$TW funder hedera-testnet                                     # must show a balance
$TW fund hedera-testnet clauseguard/owner 10 25 --label "clauseguard owner"
$TW fund hedera-testnet clauseguard/agent 3 8  --label "clauseguard agent"
$TW fund hedera-testnet clauseguard/maker 2 5  --label "clauseguard maker"

export CG_NETWORK=hedera-testnet
npx tsx scripts/cg.ts deploy            # dry run: prints the plan
npx tsx scripts/cg.ts deploy --yes      # deploy cgUSD-T, cgYES-T, ClauseGuardBook
npx tsx scripts/cg.ts setup --case dev-A-normal --yes   # approve exact 200, deposit, setPolicy, maker approve
npx tsx scripts/cg.ts enable --yes      # Owner enables execution (starts paused)
npx tsx scripts/cg.ts evaluate --case dev-A-normal      # Live AI (needs Gemini quota)
npx tsx scripts/cg.ts order --decision 0x…              # preflight + createOrder
npx tsx scripts/cg.ts fill --decision 0x…               # maker full fill
npx tsx scripts/cg.ts evaluate --case dev-A-mismatch    # hold → no order
# recovery path: a second pass → order → cancel; or wait for expiry → expire; then withdraw
npx tsx scripts/cg.ts withdraw --amount all --yes
npx tsx scripts/cg.ts status
```

After the run: copy `data/deployments/hedera-testnet.json` to `records/deployments/`, and the decision/order records
of the run to `records/decisions/` and `records/orders/` (they contain hashes and public tx ids only), so the public
UI can show them as Replay with HashScan links. Mirror-node / HashScan pages can lag a few seconds behind receipts.

## Agent run — 2026-12-05 17:08–17:10 JST

The Gemini daily quota reset at 17:00 JST. With `CG_NETWORK=hedera-testnet`:
`evaluate --case dev-A-normal` (live, pass) → `order` → `fill`; `evaluate --case dev-A-mismatch` (live, hold) → `order`
refused by preflight (`not_pass`, `verdict_recompute`; no transaction); `evaluate --case dev-A-normal` again (pass) →
`order` → `cancel`; `withdraw --amount all --yes` (150 cgUSD-T). Read back: book free 0, reserved 0, spent 50 of 120;
owner 950 cgUSD-T + 80 cgYES-T, maker 50 cgUSD-T + 920 cgYES-T. HBAR left: owner 4.96, agent 1.03, maker 0.66.
Records: `records/deployments/hedera-testnet.json` (`run`), `records/orders/`, `records/decisions/*-hedera-*`.
