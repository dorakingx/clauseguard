import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { effectiveState, type EffectiveState } from "./core/decision";
import { formatUnits6, policyHash, toOnchainPolicy } from "./core/policy";
import { REPLAY_REASON, type Decision, type Hex } from "./core/types";
import { getDeployment } from "./chain/deployment";
import { bookAction, context, placeOrder, reconcileOrder, retryOrder, type Ctx } from "./chain/executor";
import { getNetwork, publicClientFor, type NetworkName } from "./chain/network";
import { readLedger, type Ledger } from "./chain/reads";
import { runFixtureJudge, runJudge, type Method } from "./judge/judge";
import { listCases, loadCase, refetchRule, rereadNews, ROOT, ruleOverridePath, type LoadedCase } from "./sources/cases";
import { decisionsForCase, getDecision, getOrder, saveDecision, type StoredDecision } from "./store/decisions";

export const NETWORK: NetworkName = (process.env.CG_NETWORK as NetworkName) ?? "local";

export async function evaluateCase(caseId: string, opts: { method?: Method; fixture?: boolean } = {}): Promise<StoredDecision> {
  const c = loadCase(caseId, { useCurrentRule: true });
  if (opts.fixture) {
    const f = path.join(ROOT, "scenarios", "fixtures", `${caseId}.json`);
    if (!existsSync(f)) throw new Error("no deterministic fixture for this case");
    const d = runFixtureJudge({ policy: c.policy, rule: c.rule, news: c.news, fixtureOutput: JSON.parse(readFileSync(f, "utf8")) });
    return saveDecision(caseId, d, []);
  }
  const run = await runJudge({ method: opts.method ?? "baseline", policy: c.policy, rule: c.rule, news: c.news });
  return saveDecision(caseId, run.decision, run.raw_outputs);
}

export function currentEffective(c: LoadedCase, d: Decision, origin: "local" | "replay" = "local"): EffectiveState {
  const rf = refetchRule(c.manifest);
  const nr = rereadNews(c.manifest);
  const eff = effectiveState(d, new Date(), {
    policy_hash: policyHash(c.policy),
    rule_text_sha256: rf.ok ? rf.text_sha256 : null,
    news_text_sha256: nr.ok ? nr.text_sha256 : null,
  });
  // A committed record is history even inside its validity window (it may already have an order on chain):
  // it never counts as "can order now"; acting on it needs a fresh evaluation (caseForDecision refuses replays).
  if (origin === "replay" && eff.current) return { label: "review", current: false, stale_reasons: [REPLAY_REASON], original: d.verdict };
  return eff;
}

export async function tryLedger(network: NetworkName = NETWORK): Promise<{ ok: true; ledger: Ledger } | { ok: false; error: string }> {
  const dep = getDeployment(network);
  if (!dep) return { ok: false, error: `no deployment recorded for ${network}` };
  try {
    return { ok: true, ledger: await readLedger(publicClientFor(getNetwork(network)), dep) };
  } catch (e: any) {
    return { ok: false, error: `chain read failed: ${String(e?.shortMessage ?? e?.message ?? e).slice(0, 160)}` };
  }
}

export function caseForDecision(decisionId: Hex): { stored: StoredDecision; c: LoadedCase } {
  const stored = getDecision(decisionId);
  if (!stored) throw new Error("unknown decision");
  if (stored.origin === "replay") throw new Error("this is a recorded replay; evaluate again to act on it");
  return { stored, c: loadCase(stored.case_id, { useCurrentRule: true }) };
}

export async function placeOrderFor(decisionId: Hex, fault?: "after_sign_before_send" | "lose_response") {
  const { stored, c } = caseForDecision(decisionId);
  return placeOrder({ ctx: context(NETWORK), decision: stored.decision, policy: c.policy, manifest: c.manifest, fault });
}

export async function reconcileFor(decisionId: Hex) {
  return reconcileOrder(context(NETWORK), decisionId);
}

export async function retryFor(decisionId: Hex) {
  const { stored, c } = caseForDecision(decisionId);
  return retryOrder({ ctx: context(NETWORK), decision: stored.decision, policy: c.policy, manifest: c.manifest });
}

export type Action = "fill" | "cancel" | "expire" | "withdraw" | "pause" | "unpause" | "activate" | "rule-update" | "rule-reset";

/** Demo actions. Owner/maker keys are test keys held by this local server (stated in the UI). */
export async function runAction(action: Action, args: { decisionId?: Hex; caseId?: string; amount?: string }) {
  const needOrder = () => {
    if (!args.decisionId) throw new Error("decisionId required");
    const o = getOrder(args.decisionId);
    if (!o?.order_id) throw new Error("no on-chain order for this decision");
    return o.order_id;
  };
  const ctx: Ctx | null = ["rule-update", "rule-reset"].includes(action) ? null : context(NETWORK);
  switch (action) {
    case "fill":
      return bookAction(ctx!, "maker", "fillOrder", [needOrder()], args.decisionId);
    case "cancel":
      return bookAction(ctx!, "owner", "cancelOrder", [needOrder()], args.decisionId);
    case "expire":
      return bookAction(ctx!, "agent", "expireOrder", [needOrder()], args.decisionId);
    case "withdraw": {
      const l = await readLedger(ctx!.pc, ctx!.dep);
      const amt = args.amount === "all" || !args.amount ? BigInt(l.free) : BigInt(args.amount);
      if (amt === 0n) throw new Error("free balance is 0");
      return bookAction(ctx!, "owner", "withdrawFreeBalance", [amt]);
    }
    case "pause":
      return bookAction(ctx!, "owner", "setPaused", [true]);
    case "unpause":
      return bookAction(ctx!, "owner", "setPaused", [false]);
    case "activate": {
      if (!args.caseId) throw new Error("caseId required");
      const c = loadCase(args.caseId, { useCurrentRule: true });
      const dep = ctx!.dep;
      return bookAction(ctx!, "owner", "setPolicy", [toOnchainPolicy(c.policy, c.rule.hashes.text_sha256, { agent: dep.agent, maker: dep.maker })]);
    }
    case "rule-update": {
      if (!args.caseId) throw new Error("caseId required");
      const c = loadCase(args.caseId);
      const p = ruleOverridePath(c.manifest.rule.source);
      mkdirSync(path.dirname(p), { recursive: true });
      const addition =
        c.policy.policy_id === "strat-nimbus-aster2"
          ? "\n\n7. Clarification added December 4, 2026 (synthetic demo revision): an open beta counts only if it is available in at least two countries."
          : "\n\n5. Clarification added December 4, 2026 (synthetic demo revision): a conditional approval counts only if the NMA press release uses the word \"approval\".";
      writeFileSync(p, c.rule.text + addition);
      return { status: "rule_updated", note: "Synthetic rule source revised. Existing passes for this rule are now stale; the owner must re-approve the new rule version on-chain." };
    }
    case "rule-reset": {
      if (!args.caseId) throw new Error("caseId required");
      const c = loadCase(args.caseId);
      rmSync(ruleOverridePath(c.manifest.rule.source), { force: true });
      return { status: "rule_reset" };
    }
  }
}

export interface CaseView {
  c: LoadedCase;
  decisions: (StoredDecision & { effective: EffectiveState })[];
  ruleCurrent: { ok: true; text: string; text_sha256: Hex; revised: boolean } | { ok: false; error: string };
}

export function caseView(caseId: string): CaseView {
  const c = loadCase(caseId);
  const rf = refetchRule(c.manifest);
  const decisions = decisionsForCase(caseId).map((d) => ({ ...d, effective: currentEffective(c, d.decision, d.origin) }));
  return {
    c,
    decisions,
    ruleCurrent: rf.ok ? { ok: true, text: rf.text, text_sha256: rf.text_sha256, revised: existsSync(ruleOverridePath(c.manifest.rule.source)) } : { ok: false, error: rf.error },
  };
}

export function caseSummaries() {
  return listCases().map((m) => {
    const ds = decisionsForCase(m.case_id);
    return { manifest: m, latest: ds[0] ?? null, count: ds.length };
  });
}

export { formatUnits6 };
