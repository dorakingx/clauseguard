/**
 * End-to-end integration test against a fresh local Anvil chain (spawned on port 8546).
 * Runs only when CG_LOCAL_CHAIN=1 (needs Foundry's `anvil`). Covers the money paths through the
 * real executor: pass → order → fill; hold → no order; duplicate send; cancel + withdraw; cumulative cap;
 * lost RPC response; crash after signing; rule change + epoch; pause; expiry.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const RUN = process.env.CG_LOCAL_CHAIN === "1";
const PORT = 8546;
let anvil: ChildProcess | null = null;

process.env.CG_NETWORK = "local";
process.env.CG_LOCAL_RPC = `http://127.0.0.1:${PORT}`;
process.env.CG_DATA_DIR = mkdtempSync(path.join(tmpdir(), "cg-int-"));

describe.runIf(RUN)("local chain end-to-end", () => {
  let svc: typeof import("../src/lib/service");
  let admin: typeof import("../src/lib/chain/admin");
  let ex: typeof import("../src/lib/chain/executor");
  let reads: typeof import("../src/lib/chain/reads");
  let net: typeof import("../src/lib/chain/network");
  let store: typeof import("../src/lib/store/decisions");

  const ledger = async () => {
    const ctx = ex.context("local");
    return reads.readLedger(ctx.pc, ctx.dep);
  };
  const orderCount = async () => {
    const ctx = ex.context("local");
    return (await ctx.pc.readContract({ address: ctx.dep.book, abi: (await import("../src/lib/chain/artifacts")).bookAbi, functionName: "orderCount" })) as bigint;
  };
  const passDecision = async () => (await svc.evaluateCase("dev-A-normal", { fixture: true })).decision;

  beforeAll(async () => {
    anvil = spawn("anvil", ["--port", String(PORT), "--silent"], { stdio: "ignore" });
    await new Promise((r) => setTimeout(r, 1500));
    svc = await import("../src/lib/service");
    admin = await import("../src/lib/chain/admin");
    ex = await import("../src/lib/chain/executor");
    reads = await import("../src/lib/chain/reads");
    net = await import("../src/lib/chain/network");
    store = await import("../src/lib/store/decisions");
    await admin.deployAll("local", { yes: true, force: true });
    await admin.ownerSetup("local", "dev-A-normal", { yes: true });
  }, 120_000);

  afterAll(() => {
    anvil?.kill();
  });

  it("starts paused: a pass decision is blocked until the Owner enables execution", async () => {
    const d = await passDecision();
    const o = await svc.placeOrderFor(d.decision_id);
    expect(o.send_state).toBe("blocked");
    expect(o.blocked_reasons!.join()).toMatch(/paused/);
    expect(await orderCount()).toBe(0n);
    expect((await svc.runAction("unpause", {})) as any).toMatchObject({ status: "success" });
  });

  it("pass → order → full fill moves both tokens and the ledger", async () => {
    const d = await passDecision();
    const o = await svc.placeOrderFor(d.decision_id);
    expect(o.send_state).toBe("confirmed");
    expect(o.chain_status).toBe("Open");
    const before = await ledger();
    const f: any = await svc.runAction("fill", { decisionId: d.decision_id });
    expect(f.status).toBe("success");
    const after = await ledger();
    expect(BigInt(after.balances["owner.base"]!) - BigInt(before.balances["owner.base"]!)).toBe(80_000_000n);
    expect(BigInt(after.balances["maker.quote"]!) - BigInt(before.balances["maker.quote"]!)).toBe(50_000_000n);
    expect(after.spent).toBe("50000000");
    expect(after.reserved).toBe("0");
    expect(store.getOrder(d.decision_id)!.chain_status).toBe("Filled");

    // Same decision again: reconcile only, never a second order.
    const again = await svc.placeOrderFor(d.decision_id);
    expect(again.chain_status).toBe("Filled");
    expect(await orderCount()).toBe(1n);
  });

  it("hold decision never creates an order", async () => {
    const d = (await svc.evaluateCase("dev-A-mismatch", { fixture: true })).decision;
    expect(d.verdict).toBe("hold");
    const o = await svc.placeOrderFor(d.decision_id);
    expect(o.send_state).toBe("blocked");
    expect(o.blocked_reasons!.join()).toMatch(/not_pass/);
    expect(await orderCount()).toBe(1n);
  });

  it("cancel releases the reservation and the Owner withdraws free balance", async () => {
    const d = await passDecision();
    await svc.placeOrderFor(d.decision_id);
    expect((await ledger()).reserved).toBe("50000000");
    expect(((await svc.runAction("cancel", { decisionId: d.decision_id })) as any).status).toBe("success");
    const l = await ledger();
    expect(l.reserved).toBe("0");
    expect(store.getOrder(d.decision_id)!.chain_status).toBe("Cancelled");
    expect(((await svc.runAction("withdraw", { amount: "10000000" })) as any).status).toBe("success");
    expect(BigInt((await ledger()).free)).toBe(BigInt(l.free) - 10_000_000n);
  });

  it("a re-evaluation of the same news cannot place a second order while the first is unresolved (review M2)", async () => {
    const a = await passDecision();
    expect((await svc.placeOrderFor(a.decision_id)).chain_status).toBe("Open");
    const b = await passDecision();
    expect(b.decision_id).not.toBe(a.decision_id); // same news, same evidence, new decision id
    const ob = await svc.placeOrderFor(b.decision_id);
    expect(ob.send_state).toBe("blocked");
    expect(ob.blocked_reasons!.join()).toMatch(/news_in_flight/);
    expect(ob.tx_hash).toBeNull();
    await svc.runAction("cancel", { decisionId: a.decision_id });
    expect(store.getOrder(a.decision_id)!.chain_status).toBe("Cancelled");
  });

  it("cumulative cap blocks an order that fits the per-order cap", async () => {
    // cap 120: spent 50 so far; one more open order of 50 reaches 100; the next 50 would be 150.
    const a = await passDecision();
    expect((await svc.placeOrderFor(a.decision_id)).chain_status).toBe("Open");
    const b = await passDecision();
    const ob = await svc.placeOrderFor(b.decision_id);
    expect(ob.send_state).toBe("blocked");
    expect(ob.blocked_reasons!.join()).toMatch(/total_cap/);
    await svc.runAction("cancel", { decisionId: a.decision_id });
  });

  it("lost RPC response: outcome unknown, then reconciled from chain without a second order", async () => {
    const d = await passDecision();
    const n0 = await orderCount();
    const o = await svc.placeOrderFor(d.decision_id, "lose_response");
    expect(o.send_state).toBe("unknown");
    expect(o.tx_hash).toMatch(/^0x/);
    const r = await svc.reconcileFor(d.decision_id);
    expect(r.send_state).toBe("confirmed");
    expect(r.chain_status).toBe("Open");
    expect(await orderCount()).toBe(n0 + 1n);
    await svc.runAction("cancel", { decisionId: d.decision_id });
  });

  it("crash after signing (before broadcast): stays unknown, retry refused until the nonce is provably dropped; retry keeps the business nonce", async () => {
    const d = await passDecision();
    await expect(svc.placeOrderFor(d.decision_id, "after_sign_before_send")).rejects.toThrow(/FAULT_INJECTED/);
    const rec = store.getOrder(d.decision_id)!;
    expect(rec.send_state).toBe("sending");
    expect(rec.tx_hash).toMatch(/^0x/);
    const r1 = await svc.reconcileFor(d.decision_id);
    expect(r1.send_state).toBe("unknown");
    await expect(svc.retryFor(d.decision_id)).rejects.toThrow(/unknown/);

    // Another agent transaction consumes that EOA nonce → the signed tx can never be mined.
    const n = net.getNetwork("local");
    const agent = net.accountFor(n, "agent");
    const wc = net.walletClientFor(n, agent);
    const h = await wc.sendTransaction({ to: agent.address, value: 0n, chain: n.chain });
    await net.publicClientFor(n).waitForTransactionReceipt({ hash: h });
    const r2 = await svc.reconcileFor(d.decision_id);
    expect(r2.send_state).toBe("reverted");

    const r3 = await svc.retryFor(d.decision_id);
    expect(r3.send_state).toBe("confirmed");
    expect(r3.business_nonce).toBe(rec.business_nonce);
    const ctx = ex.context("local");
    const onchain = await reads.readOrder(ctx.pc, ctx.dep, r3.order_id!);
    expect(onchain.nonce).toBe(rec.business_nonce);
    await svc.runAction("cancel", { decisionId: d.decision_id });
  });

  it("rule change: old pass is stale, new epoch blocks fill of the old order, cancel still works", async () => {
    const oldPass = await passDecision();
    const open = await svc.placeOrderFor(oldPass.decision_id);
    expect(open.chain_status).toBe("Open");
    const unused = await passDecision();

    await svc.runAction("rule-update", { caseId: "dev-A-normal" });
    const blocked = await svc.placeOrderFor(unused.decision_id);
    expect(blocked.send_state).toBe("blocked");
    expect(blocked.blocked_reasons!.join()).toMatch(/market rule text changed/);

    const epochBefore = BigInt((await ledger()).epoch);
    expect(((await svc.runAction("activate", { caseId: "dev-A-normal" })) as any).status).toBe("success");
    expect(BigInt((await ledger()).epoch)).toBe(epochBefore + 1n);

    const fill: any = await svc.runAction("fill", { decisionId: oldPass.decision_id });
    expect(fill.status).toBe("simulation_failed");
    expect(fill.error).toBe("StaleEpoch");
    expect(((await svc.runAction("cancel", { decisionId: oldPass.decision_id })) as any).status).toBe("success");

    const fresh = await passDecision(); // evaluated against the revised rule text
    const o = await svc.placeOrderFor(fresh.decision_id);
    expect(o.chain_status).toBe("Open");
    await svc.runAction("cancel", { decisionId: fresh.decision_id });
    await svc.runAction("rule-reset", { caseId: "dev-A-normal" });
    await svc.runAction("activate", { caseId: "dev-A-normal" });
  });

  it("pause blocks new orders and fills; cancel and withdraw still work", async () => {
    const d = await passDecision();
    await svc.placeOrderFor(d.decision_id);
    await svc.runAction("pause", {});
    const d2 = await passDecision();
    expect((await svc.placeOrderFor(d2.decision_id)).blocked_reasons!.join()).toMatch(/paused/);
    const fill: any = await svc.runAction("fill", { decisionId: d.decision_id });
    expect(fill.error).toBe("Paused");
    expect(((await svc.runAction("cancel", { decisionId: d.decision_id })) as any).status).toBe("success");
    expect(((await svc.runAction("withdraw", { amount: "1000000" })) as any).status).toBe("success");
    await svc.runAction("unpause", {});
  });

  it("expiry: fill refused after expiry, anyone can expire, reservation released; ledger stays consistent", async () => {
    const d = await passDecision();
    const o = await svc.placeOrderFor(d.decision_id);
    expect(o.chain_status).toBe("Open");
    const pc = net.publicClientFor(net.getNetwork("local"));
    await pc.request({ method: "evm_increaseTime" as any, params: [3700] as any });
    await pc.request({ method: "evm_mine" as any, params: [] as any });
    const fill: any = await svc.runAction("fill", { decisionId: d.decision_id });
    expect(fill.error).toBe("OrderExpiredAt");
    expect(((await svc.runAction("expire", { decisionId: d.decision_id })) as any).status).toBe("success");
    expect(store.getOrder(d.decision_id)!.chain_status).toBe("Expired");
    const l = await ledger();
    expect(l.reserved).toBe("0");
    expect(BigInt(l.totalDeposited) - BigInt(l.totalWithdrawn) - BigInt(l.spent)).toBe(BigInt(l.free) + BigInt(l.reserved));
    expect(BigInt(l.spent) + BigInt(l.reserved)).toBeLessThanOrEqual(BigInt(l.policy.totalCap));
  });
});
