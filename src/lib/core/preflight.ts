import { verdictFromStatuses } from "./aggregate";
import { effectiveState, recomputeIds } from "./decision";
import type { CreateParams } from "./order";
import { priceWithinLimit } from "./order";
import { marketIdBytes32, policyHash } from "./policy";
import type { Decision, Hex, StrategyPolicy } from "./types";

export interface ChainView {
  chainId: number;
  epoch: bigint;
  paused: boolean;
  policy: {
    agent: Hex;
    maker: Hex;
    marketId: Hex;
    strategyHash: Hex;
    ruleHash: Hex;
    totalCap: bigint;
    perOrderCap: bigint;
    maxPriceNum: bigint;
    maxPriceDen: bigint;
    maxTtl: bigint;
  };
  freeBalance: bigint;
  reserved: bigint;
  spent: bigint;
  nonceUsed: boolean;
  existingOrderForDecision: Hex | null;
}

export type Refetch = { ok: true; text_sha256: Hex } | { ok: false; error: string };

export interface PreflightInput {
  decision: Decision;
  policy: StrategyPolicy; // the policy currently approved off-chain
  ruleRefetch: Refetch; // re-read of the monitored rule source right before execution
  newsReread: Refetch;
  chain: ChainView;
  expectedChainId: number;
  agentAddress: Hex;
  params: CreateParams;
  now: Date;
  /**
   * Decision id of another order for the SAME approved strategy and the SAME news text that is still in flight
   * (prepared, sending, pending, unknown, or Open on-chain). A re-evaluation of unchanged news gets a new decision
   * id, so "one order per decision" alone would allow a second order while the first is unresolved.
   */
  inFlightOrderForSameNews?: Hex | null;
}

/** Chain id of the local development chain: the only place a scripted (fixture) judge may lead to an order. */
export const LOCAL_CHAIN_ID = 31337;

export interface PreflightResult {
  ok: boolean;
  reasons: { code: string; detail: string }[];
}

/**
 * Independent pre-execution checks (separate code from the model and from the order builder).
 * Any failure blocks the order. A failed re-fetch is a failure, never "unchanged".
 */
export function preflight(i: PreflightInput): PreflightResult {
  const r: PreflightResult["reasons"] = [];
  const add = (code: string, detail: string) => r.push({ code, detail });
  const d = i.decision;
  const nowS = BigInt(Math.floor(i.now.getTime() / 1000));

  if (d.verdict !== "pass") add("not_pass", `decision verdict is ${d.verdict}`);
  if (d.issues.length > 0) add("invalid_decision", "decision has evidence-check issues");
  // Do not trust the stored verdict or ids: recompute both from the clauses and fields actually stored.
  if (verdictFromStatuses(d.clauses) !== "pass") add("verdict_recompute", "the stored clauses do not add up to a pass");
  const ids = recomputeIds(d);
  if (ids.decision_id !== d.decision_id || ids.evidence_digest !== d.evidence_digest) add("decision_tampered", "decision id or evidence digest does not match the stored content");
  if (d.judge_mode === "fixture" && i.expectedChainId !== LOCAL_CHAIN_ID) add("fixture_on_public_chain", "a scripted (fixture) decision can only be executed on the local chain");
  if (!i.ruleRefetch.ok) add("rule_refetch_failed", `could not re-read the rule source: ${i.ruleRefetch.error}`);
  if (!i.newsReread.ok) add("news_reread_failed", `could not re-read the news snapshot: ${i.newsReread.error}`);

  const eff = effectiveState(d, i.now, {
    policy_hash: policyHash(i.policy),
    rule_text_sha256: i.ruleRefetch.ok ? i.ruleRefetch.text_sha256 : null,
    news_text_sha256: i.newsReread.ok ? i.newsReread.text_sha256 : null,
  });
  if (!eff.current) for (const s of eff.stale_reasons) add("stale", s);

  if (i.chain.chainId !== i.expectedChainId) add("wrong_chain", `connected chain ${i.chain.chainId}, expected ${i.expectedChainId}`);
  if (i.chain.epoch === 0n) add("no_policy", "no policy set on-chain");
  if (i.chain.paused) add("paused", "execution is paused on-chain");

  const p = i.chain.policy;
  if (p.agent.toLowerCase() !== i.agentAddress.toLowerCase()) add("agent_mismatch", "on-chain agent is not this executor");
  if (p.strategyHash !== policyHash(i.policy) || p.strategyHash !== d.policy.policy_hash) add("strategy_mismatch", "on-chain strategy hash differs from the approved policy / decision");
  if (p.ruleHash !== d.rule.text_sha256) add("rule_mismatch", "on-chain rule hash differs from the rule text the decision used");
  if (p.marketId !== marketIdBytes32(i.policy)) add("market_mismatch", "on-chain market id differs");

  const q = i.params;
  if (q.epoch !== i.chain.epoch) add("epoch_mismatch", `params epoch ${q.epoch} vs on-chain ${i.chain.epoch}`);
  if (q.decisionId !== d.decision_id || q.evidenceDigest !== d.evidence_digest) add("binding_mismatch", "order is not bound to this decision");
  if (q.strategyHash !== p.strategyHash || q.ruleHash !== p.ruleHash || q.marketId !== p.marketId) add("version_mismatch", "order versions differ from on-chain policy");
  if (q.quoteAmount <= 0n || q.baseAmount <= 0n) add("zero_amount", "zero amount");
  if (q.quoteAmount !== BigInt(i.policy.order.quote_amount) || q.baseAmount !== BigInt(i.policy.order.base_amount)) add("amount_not_from_policy", "amounts differ from the approved policy");
  if (q.quoteAmount > p.perOrderCap) add("per_order_cap", "quote exceeds the per-order cap");
  if (i.chain.spent + i.chain.reserved + q.quoteAmount > p.totalCap) add("total_cap", "order would exceed the cumulative cap");
  if (q.quoteAmount > i.chain.freeBalance) add("insufficient_deposit", "not enough deposited free balance");
  if (!priceWithinLimit(q.quoteAmount, q.baseAmount, p.maxPriceNum, p.maxPriceDen)) add("price", "price above the owner's maximum");
  if (q.expiry <= nowS) add("expiry_past", "expiry is not in the future");
  if (q.expiry > nowS + p.maxTtl) add("expiry_ttl", "expiry beyond the on-chain max TTL");
  if (q.expiry > BigInt(Math.floor(Date.parse(d.valid_until) / 1000))) add("expiry_decision", "expiry beyond the decision's validity");
  if (i.chain.nonceUsed) add("nonce_used", "business nonce already used");
  if (i.chain.existingOrderForDecision) add("decision_used", "an order already exists for this decision");
  if (i.inFlightOrderForSameNews) add("news_in_flight", `another order for the same strategy and news is still unresolved (decision ${i.inFlightOrderForSameNews.slice(0, 10)}…): reconcile, cancel or let it finish first`);

  return { ok: r.length === 0, reasons: r };
}
