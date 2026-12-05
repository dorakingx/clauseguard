import type { Abi, PublicClient } from "viem";
import { buildCreateParams, type CreateParams } from "../core/order";
import { preflight } from "../core/preflight";
import type { Decision, Hex, OrderRecord, StrategyPolicy, TxRef } from "../core/types";
import { refetchRule, rereadNews, type CaseManifest } from "../sources/cases";
import { getDecision, getOrder, listOrders, saveOrder } from "../store/decisions";
import { allocateNonce } from "../store/fileStore";
import { bookAbi, tokenAbi } from "./artifacts";
import { getDeployment, type Deployment } from "./deployment";
import { accountFor, getNetwork, publicClientFor, type Network, type Role } from "./network";
import { orderIdForDecision, readChainView, readLedger, readOrder } from "./reads";
import { lookupReceipt, sendVerified, type SendOutcome } from "./tx";

export interface Ctx {
  network: Network;
  pc: PublicClient;
  dep: Deployment;
}

export function context(networkName?: Network["name"]): Ctx {
  const network = getNetwork(networkName);
  const dep = getDeployment(network.name);
  if (!dep) throw new Error(`No deployment recorded for ${network.name}.`);
  return { network, pc: publicClientFor(network), dep };
}

const now = () => new Date().toISOString();
const ser = (p: CreateParams): OrderRecord["params"] => ({
  epoch: p.epoch.toString(),
  marketId: p.marketId,
  strategyHash: p.strategyHash,
  ruleHash: p.ruleHash,
  quoteAmount: p.quoteAmount.toString(),
  baseAmount: p.baseAmount.toString(),
  expiry: p.expiry.toString(),
  nonce: p.nonce.toString(),
  decisionId: p.decisionId,
  evidenceDigest: p.evidenceDigest,
});
const deser = (p: OrderRecord["params"]): CreateParams => ({
  ...p,
  epoch: BigInt(p.epoch),
  quoteAmount: BigInt(p.quoteAmount),
  baseAmount: BigInt(p.baseAmount),
  expiry: BigInt(p.expiry),
  nonce: BigInt(p.nonce),
});

function txRef(ctx: Ctx, action: string, out: SendOutcome): TxRef | null {
  if (!("hash" in out) || !out.hash) return null;
  return {
    action,
    hash: out.hash,
    status: out.status === "success" ? "success" : out.status === "reverted" ? "reverted" : "unknown",
    block: "blockNumber" in out ? out.blockNumber.toString() : undefined,
    gas_used: "gasUsed" in out ? out.gasUsed.toString() : undefined,
    explorer_url: ctx.network.txUrl(out.hash),
    at: now(),
  };
}

async function snapshotBalances(ctx: Ctx) {
  const l = await readLedger(ctx.pc, ctx.dep);
  return { ...l.balances, "book.free": l.free, "book.reserved": l.reserved, "book.spent": l.spent, read_at: l.read_at, block: l.block } as Record<string, string>;
}

/**
 * Another local order for the same approved strategy and the same news text that is not finished: its send
 * outcome is unknown or in progress, or it is Open on-chain. Used by preflight to refuse a second order that a
 * fresh decision id would otherwise allow.
 */
export function inFlightOrderForSameNews(decision: Decision, chainId: number): Hex | null {
  for (const o of listOrders()) {
    if (o.origin !== "local" || o.decision_id === decision.decision_id) continue;
    if (o.chain_id !== chainId) continue;
    const unresolved = ["prepared", "simulated", "sending", "pending", "unknown"].includes(o.send_state) || (o.send_state === "confirmed" && o.chain_status === "Open");
    if (!unresolved) continue;
    const other = getDecision(o.decision_id as Hex)?.decision;
    if (other && other.policy.policy_hash === decision.policy.policy_hash && other.news.text_sha256 === decision.news.text_sha256) return o.decision_id as Hex;
  }
  return null;
}

/**
 * Places the order for a PASS decision. Order of operations:
 *  existing record? -> reconcile only (never a second order) ·
 *  allocate + persist business nonce · read chain · build params from policy · independent preflight ·
 *  simulate → verify → sign → persist hash → broadcast → receipt · re-read order state and balances.
 */
export async function placeOrder(input: { ctx: Ctx; decision: Decision; policy: StrategyPolicy; manifest: CaseManifest; fault?: "after_sign_before_send" | "lose_response" }): Promise<OrderRecord> {
  const { ctx, decision, policy, manifest } = input;
  const existing = getOrder(decision.decision_id);
  if (existing && existing.origin === "local" && existing.send_state !== "blocked") return reconcileOrder(ctx, decision.decision_id);

  const agent = accountFor(ctx.network, "agent");
  const nonce = existing?.business_nonce ? BigInt(existing.business_nonce) : allocateNonce(ctx.network.name);
  const rec: OrderRecord = {
    schema: "cg-order-v1",
    decision_id: decision.decision_id,
    business_nonce: nonce.toString(),
    chain_id: ctx.network.chainId,
    execution_mode: ctx.network.executionMode,
    book: ctx.dep.book,
    agent: agent.address,
    order_id: null,
    params: existing?.params ?? ({} as OrderRecord["params"]),
    send_state: "prepared",
    eoa_nonce: null,
    tx_hash: null,
    chain_status: null,
    chain_read_at: null,
    txs: existing?.txs ?? [],
    history: [...(existing?.history ?? []), { at: now(), event: "prepared", detail: `business nonce ${nonce}` }],
  };
  saveOrder(rec);

  const view = await readChainView(ctx.pc, ctx.dep, nonce, decision.decision_id);
  let params: CreateParams;
  try {
    params = buildCreateParams({ policy, decision, epoch: view.epoch, nonce, nowSeconds: BigInt(Math.floor(Date.now() / 1000)) });
  } catch (e: any) {
    rec.send_state = "blocked";
    rec.blocked_reasons = [String(e?.message ?? e)];
    rec.history.push({ at: now(), event: "blocked", detail: rec.blocked_reasons[0] });
    return saveOrder(rec);
  }
  rec.params = ser(params);
  const pf = preflight({
    decision,
    policy,
    inFlightOrderForSameNews: inFlightOrderForSameNews(decision, ctx.network.chainId),
    ruleRefetch: refetchRule(manifest),
    newsReread: rereadNews(manifest),
    chain: view,
    expectedChainId: ctx.network.chainId,
    agentAddress: agent.address,
    params,
    now: new Date(),
  });
  if (!pf.ok) {
    rec.send_state = "blocked";
    rec.blocked_reasons = pf.reasons.map((r) => `${r.code}: ${r.detail}`);
    rec.history.push({ at: now(), event: "blocked", detail: rec.blocked_reasons.join("; ") });
    return saveOrder(rec);
  }
  rec.history.push({ at: now(), event: "preflight_ok" });
  rec.balances = { before: await snapshotBalances(ctx) };
  saveOrder(rec);

  const out = await sendVerified({
    network: ctx.network,
    pc: ctx.pc,
    account: agent,
    address: ctx.dep.book,
    expectedAddress: ctx.dep.book,
    abi: bookAbi as Abi,
    functionName: "createOrder",
    args: [params],
    fault: input.fault,
    onSigned: (hash, eoaNonce) => {
      rec.send_state = "sending";
      rec.tx_hash = hash;
      rec.eoa_nonce = eoaNonce;
      rec.history.push({ at: now(), event: "signed", detail: `hash ${hash} (persisted before broadcast)` });
      saveOrder(rec);
    },
  });
  return finishCreate(ctx, rec, out);
}

async function finishCreate(ctx: Ctx, rec: OrderRecord, out: SendOutcome): Promise<OrderRecord> {
  const t = txRef(ctx, "createOrder", out);
  if (t) rec.txs = [...rec.txs.filter((x) => x.hash !== t.hash), t];
  if (out.status === "simulation_failed" || out.status === "verify_failed") {
    rec.send_state = "blocked";
    rec.blocked_reasons = [`${out.status}: ${out.error}`];
    rec.history.push({ at: now(), event: out.status, detail: out.error });
  } else if (out.status === "unknown") {
    rec.send_state = "unknown";
    rec.history.push({ at: now(), event: "unknown", detail: out.error });
  } else if (out.status === "reverted") {
    rec.send_state = "reverted";
    rec.history.push({ at: now(), event: "reverted" });
  } else {
    rec.send_state = "confirmed";
    rec.history.push({ at: now(), event: "confirmed", detail: `block ${out.blockNumber}` });
  }
  await refreshOrderState(ctx, rec);
  return saveOrder(rec);
}

async function refreshOrderState(ctx: Ctx, rec: OrderRecord) {
  const id = await orderIdForDecision(ctx.pc, ctx.dep, rec.decision_id);
  rec.order_id = id;
  if (id) {
    const o = await readOrder(ctx.pc, ctx.dep, id);
    rec.chain_status = o.status;
  } else rec.chain_status = null;
  rec.chain_read_at = now();
  const after = await snapshotBalances(ctx);
  rec.balances = { ...(rec.balances ?? {}), after, read_at: after.read_at };
}

/**
 * Resolves sending/unknown records from chain data only: the decision id mapping on the contract,
 * the persisted tx hash, and the agent's EOA nonce. Never resends.
 */
export async function reconcileOrder(ctx: Ctx, decisionId: Hex): Promise<OrderRecord> {
  const rec = getOrder(decisionId);
  if (!rec) throw new Error("no order record for this decision");
  if (rec.origin === "replay") return rec;
  const r: OrderRecord = { ...rec };
  delete (r as any).origin;
  const id = await orderIdForDecision(ctx.pc, ctx.dep, decisionId);
  if (id) {
    if (r.send_state !== "confirmed") r.history.push({ at: now(), event: "reconciled", detail: "order found on-chain for this decision id" });
    r.send_state = "confirmed";
    if (r.tx_hash) {
      const rc = await lookupReceipt(ctx.pc, r.tx_hash);
      if (rc) r.txs = [...r.txs.filter((x) => x.hash !== r.tx_hash), { action: "createOrder", hash: r.tx_hash, status: rc.status, block: rc.blockNumber.toString(), gas_used: rc.gasUsed.toString(), explorer_url: ctx.network.txUrl(r.tx_hash), at: now() }];
    }
  } else if (r.send_state === "sending" || r.send_state === "unknown" || r.send_state === "pending") {
    const rc = r.tx_hash ? await lookupReceipt(ctx.pc, r.tx_hash) : null;
    if (rc?.status === "reverted") {
      r.send_state = "reverted";
      r.history.push({ at: now(), event: "reconciled", detail: "receipt shows revert; no order exists" });
    } else if (rc?.status === "success") {
      r.history.push({ at: now(), event: "reconcile_inconsistent", detail: "success receipt but no order for this decision" });
      r.send_state = "unknown";
    } else {
      const latest = await ctx.pc.getTransactionCount({ address: r.agent, blockTag: "latest" });
      if (r.eoa_nonce !== null && latest > r.eoa_nonce) {
        r.send_state = "reverted";
        r.history.push({ at: now(), event: "reconciled", detail: `EOA nonce ${r.eoa_nonce} consumed without this tx; it was dropped/replaced; no order exists` });
      } else if (r.eoa_nonce !== null) {
        r.send_state = "unknown";
        r.history.push({ at: now(), event: "reconcile_pending", detail: `tx not mined and EOA nonce ${r.eoa_nonce} not consumed yet; still unknown` });
      }
    }
  }
  await refreshOrderState(ctx, r);
  return saveOrder(r);
}

/**
 * Retry after a proven failure only (reverted, or blocked). Uses the SAME business nonce and decision id;
 * if the chain already has an order for this decision the contract refuses a second one anyway.
 */
export async function retryOrder(input: { ctx: Ctx; decision: Decision; policy: StrategyPolicy; manifest: CaseManifest }): Promise<OrderRecord> {
  const rec = await reconcileOrder(input.ctx, input.decision.decision_id);
  if (rec.send_state === "unknown" || rec.send_state === "sending" || rec.send_state === "pending") throw new Error("Outcome still unknown: reconcile first; refusing to resend.");
  if (rec.send_state === "confirmed") return rec;
  const r = { ...rec, send_state: "blocked" as const };
  delete (r as any).origin;
  saveOrder(r);
  return placeOrder(input);
}

// ---------------------------------------------------------------- other actions (owner / maker / anyone)

export async function bookAction(ctx: Ctx, role: Role, functionName: string, args: readonly unknown[], decisionId?: Hex) {
  const account = accountFor(ctx.network, role);
  const out = await sendVerified({ network: ctx.network, pc: ctx.pc, account, address: ctx.dep.book, expectedAddress: ctx.dep.book, abi: bookAbi as Abi, functionName, args });
  if (decisionId) {
    const rec = getOrder(decisionId);
    if (rec && rec.origin === "local") {
      const r: OrderRecord = { ...rec };
      delete (r as any).origin;
      const t = txRef(ctx, functionName, out);
      if (t) r.txs = [...r.txs, t];
      r.history.push({ at: now(), event: functionName, detail: out.status === "simulation_failed" || out.status === "verify_failed" || out.status === "unknown" ? `${out.status}: ${out.error}` : out.status });
      await refreshOrderState(ctx, r);
      saveOrder(r);
    }
  }
  return out;
}

export async function tokenApprove(ctx: Ctx, role: Role, token: Hex, amount: bigint) {
  const account = accountFor(ctx.network, role);
  return sendVerified({ network: ctx.network, pc: ctx.pc, account, address: token, expectedAddress: token, abi: tokenAbi as Abi, functionName: "approve", args: [ctx.dep.book, amount] });
}
