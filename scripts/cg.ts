/**
 * ClauseGuard operator CLI.
 *   CG_NETWORK=local|hedera-testnet npx tsx scripts/cg.ts <command> [--case id] [--decision 0x..] [--yes]
 *
 * Owner commands (deploy, setup, enable, pause, activate, withdraw) only print the plan unless --yes is given:
 * running them with --yes is the human Owner's approval of exactly what was printed.
 */
import { formatUnits6 } from "../src/lib/core/policy";
import type { Hex } from "../src/lib/core/types";
import { deployAll, ownerSetup } from "../src/lib/chain/admin";
import { context } from "../src/lib/chain/executor";
import { readLedger } from "../src/lib/chain/reads";
import { evaluateCase, NETWORK, placeOrderFor, reconcileFor, retryFor, runAction } from "../src/lib/service";

const argv = process.argv.slice(2);
const cmd = argv[0];
const opt = (n: string) => {
  const i = argv.indexOf(`--${n}`);
  return i > -1 ? argv[i + 1] : undefined;
};
const yes = argv.includes("--yes");
const show = (x: unknown) => console.log(JSON.stringify(x, (_k, v) => (typeof v === "bigint" ? v.toString() : v), 2));

async function status() {
  const ctx = context(NETWORK);
  const l = await readLedger(ctx.pc, ctx.dep);
  show({ network: ctx.network.name, deployment: ctx.dep, ledger: l, human: { free: formatUnits6(l.free), reserved: formatUnits6(l.reserved), spent: formatUnits6(l.spent), cap: formatUnits6(l.policy.totalCap) } });
}

async function main() {
  switch (cmd) {
    case "deploy":
      return show(await deployAll(NETWORK, { yes, force: argv.includes("--force"), log: console.log }));
    case "setup":
      return ownerSetup(NETWORK, opt("case") ?? "dev-A-normal", { yes, log: console.log });
    case "status":
      return status();
    case "enable":
    case "pause":
    case "activate":
    case "withdraw": {
      const action = cmd === "enable" ? "unpause" : cmd;
      console.log(`Owner action: ${action} ${opt("case") ?? opt("amount") ?? ""}`);
      if (!yes) return console.log("Dry run. Re-run with --yes to sign as Owner.");
      return show(await runAction(action as any, { caseId: opt("case"), amount: opt("amount") }));
    }
    case "evaluate":
      return show(await evaluateCase(opt("case")!, { method: (opt("method") as any) ?? "baseline", fixture: argv.includes("--fixture") }));
    case "order":
      return show(await placeOrderFor(opt("decision") as Hex, opt("fault") as any));
    case "reconcile":
      return show(await reconcileFor(opt("decision") as Hex));
    case "retry":
      return show(await retryFor(opt("decision") as Hex));
    case "fill":
    case "cancel":
    case "expire":
      return show(await runAction(cmd, { decisionId: opt("decision") as Hex }));
    case "rule-update":
    case "rule-reset":
      return show(await runAction(cmd, { caseId: opt("case") }));
    default:
      console.log("commands: deploy setup status enable pause activate withdraw evaluate order reconcile retry fill cancel expire rule-update rule-reset");
  }
}

main().catch((e) => {
  console.error("ERROR:", String(e?.shortMessage ?? e?.message ?? e));
  process.exit(1);
});
