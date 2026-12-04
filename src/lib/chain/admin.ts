import { encodeDeployData, keccak256, type Abi } from "viem";
import { formatUnits6, toOnchainPolicy } from "../core/policy";
import type { Hex } from "../core/types";
import { loadCase } from "../sources/cases";
import { bookAbi, bookBytecode, tokenAbi, tokenBytecode } from "./artifacts";
import { getDeployment, saveDeployment, type Deployment } from "./deployment";
import { bookAction, context, tokenApprove } from "./executor";
import { accountFor, assertNetwork, getNetwork, publicClientFor, type NetworkName } from "./network";

/** Deployment and Owner setup. Every write goes through the same network check; Owner steps go through simulate → verify → sign. */
export const DEPOSIT = 200_000_000n; // 200 cgUSD-T
export const MAKER_ALLOWANCE = 400_000_000n; // 400 cgYES-T (enough for several fills)
export const SUPPLY = 1_000_000_000n; // 1,000 of each token

export async function deployAll(network: NetworkName, o: { yes: boolean; force?: boolean; log?: (s: string) => void }): Promise<Deployment | null> {
  const console = { log: o.log ?? (() => {}) };
  const n = getNetwork(network);
  const pc = publicClientFor(n);
  await assertNetwork(n, pc);
  const owner = accountFor(n, "owner");
  const deployer = accountFor(n, "deployer");
  const agent = accountFor(n, "agent");
  const maker = accountFor(n, "maker");
  console.log(`Network ${n.name} (chain ${n.chainId}). Deployer ${deployer.address}; owner ${owner.address}; agent ${agent.address}; maker ${maker.address}`);
  console.log(`Plan: deploy cgUSD-T (1,000 to owner), cgYES-T (1,000 to maker), ClauseGuardBook(owner, cgUSD-T, cgYES-T).`);
  if (getDeployment(n.name) && !o.force) throw new Error("already deployed (use --force to deploy a fresh set)");
  if (!o.yes) {
    console.log("Dry run. Re-run with --yes to deploy.");
    return null;
  }
  const txs: Deployment["txs"] = [];
  const deployOne = async (label: string, data: Hex) => {
    const gas = ((await pc.estimateGas({ account: deployer.address, data })) * 12n) / 10n;
    const gasPrice = ((await pc.getGasPrice()) * 11n) / 10n;
    const nonce = await pc.getTransactionCount({ address: deployer.address, blockTag: "pending" });
    const signed = await deployer.signTransaction!({ data, gas, gasPrice, nonce, chainId: n.chainId, type: "legacy", value: 0n });
    const hash = keccak256(signed) as Hex;
    console.log(`${label}: signed ${hash}`);
    await pc.sendRawTransaction({ serializedTransaction: signed });
    const rc = await pc.waitForTransactionReceipt({ hash, timeout: 120_000 });
    if (rc.status !== "success" || !rc.contractAddress) throw new Error(`${label} failed`);
    txs.push({ action: `deploy ${label}`, hash, explorer_url: n.txUrl(hash) });
    console.log(`${label}: ${rc.contractAddress} (block ${rc.blockNumber})`);
    return rc.contractAddress as Hex;
  };
  const quote = await deployOne("cgUSD-T", encodeDeployData({ abi: tokenAbi as Abi, bytecode: tokenBytecode, args: ["ClauseGuard Test USD (test asset, no value)", "cgUSD-T", owner.address, SUPPLY] }));
  const base = await deployOne("cgYES-T", encodeDeployData({ abi: tokenAbi as Abi, bytecode: tokenBytecode, args: ["ClauseGuard Test YES (test asset, no redemption)", "cgYES-T", maker.address, SUPPLY] }));
  const book = await deployOne("ClauseGuardBook", encodeDeployData({ abi: bookAbi as Abi, bytecode: bookBytecode, args: [owner.address, quote, base] }));
  const d: Deployment = { network: n.name, chainId: n.chainId, book, quote, base, owner: owner.address, agent: agent.address, maker: maker.address, deployedAt: new Date().toISOString(), txs };
  saveDeployment(d);
  return d;
}

export async function ownerSetup(network: NetworkName, caseId: string, o: { yes: boolean; log?: (s: string) => void }): Promise<void> {
  const console = { log: o.log ?? (() => {}) };
  const ctx = context(network);
  const c = loadCase(caseId, { useCurrentRule: true });
  const pol = toOnchainPolicy(c.policy, c.rule.hashes.text_sha256, { agent: ctx.dep.agent, maker: ctx.dep.maker });
  console.log(`Owner setup on ${ctx.network.name}: approve exactly ${formatUnits6(DEPOSIT)} cgUSD-T, deposit it, set policy "${c.policy.title}" v${c.policy.version}`);
  console.log(JSON.stringify({ policy: pol, maker_allowance_cgYES: formatUnits6(MAKER_ALLOWANCE), execution: "stays PAUSED until `enable`" }, (_k, v) => (typeof v === "bigint" ? v.toString() : v), 2));
  if (!o.yes) {
    console.log("Dry run. Re-run with --yes to sign as Owner (and Maker allowance).");
    return;
  }
  const steps: [string, () => Promise<unknown>][] = [
    ["owner approve", () => tokenApprove(ctx, "owner", ctx.dep.quote, DEPOSIT)],
    ["owner deposit", () => bookAction(ctx, "owner", "deposit", [DEPOSIT])],
    ["owner setPolicy", () => bookAction(ctx, "owner", "setPolicy", [pol])],
    ["maker approve", () => tokenApprove(ctx, "maker", ctx.dep.base, MAKER_ALLOWANCE)],
  ];
  for (const [label, f] of steps) {
    const out: any = await f();
    console.log(`${label} ${out.status} ${out.hash ?? out.error ?? ""}`);
    if (out.status !== "success") throw new Error(`${label} did not succeed; stopping`);
  }
}

