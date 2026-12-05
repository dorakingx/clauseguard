# Hedera testnet runbook (chain id 296)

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
