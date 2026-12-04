import { marketIdBytes32, policyHash } from "./policy";
import type { Decision, Hex, StrategyPolicy } from "./types";

export interface CreateParams {
  epoch: bigint;
  marketId: Hex;
  strategyHash: Hex;
  ruleHash: Hex;
  quoteAmount: bigint;
  baseAmount: bigint;
  expiry: bigint;
  nonce: bigint;
  decisionId: Hex;
  evidenceDigest: Hex;
}

/** Safety margin so the order never outlives the decision or the on-chain max TTL because of clock drift. */
export const EXPIRY_MARGIN_SECONDS = 30n;

/**
 * Deterministic order construction. Every value comes from the approved policy, the decision ids,
 * the on-chain epoch, a persisted business nonce and the clock — never from model output.
 * expiry = min(decision.valid_until, now + maxTtl) - margin, and must still be in the future.
 */
export function buildCreateParams(input: {
  policy: StrategyPolicy;
  decision: Decision;
  epoch: bigint;
  nonce: bigint;
  nowSeconds: bigint;
}): CreateParams {
  const { policy, decision } = input;
  const decisionEnd = BigInt(Math.floor(Date.parse(decision.valid_until) / 1000));
  const ttlEnd = input.nowSeconds + BigInt(policy.limits.max_ttl_seconds);
  const expiry = (decisionEnd < ttlEnd ? decisionEnd : ttlEnd) - EXPIRY_MARGIN_SECONDS;
  if (expiry <= input.nowSeconds) throw new Error("decision is too close to expiry to place an order");
  return {
    epoch: input.epoch,
    marketId: marketIdBytes32(policy),
    strategyHash: policyHash(policy),
    ruleHash: decision.rule.text_sha256,
    quoteAmount: BigInt(policy.order.quote_amount),
    baseAmount: BigInt(policy.order.base_amount),
    expiry,
    nonce: input.nonce,
    decisionId: decision.decision_id,
    evidenceDigest: decision.evidence_digest,
  };
}

/** price check identical to the contract: quote * den <= base * num */
export function priceWithinLimit(quote: bigint, base: bigint, num: bigint, den: bigint): boolean {
  return quote * den <= base * num;
}
