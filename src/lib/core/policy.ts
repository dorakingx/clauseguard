import { keccak256, toBytes } from "viem";
import { hashCanonical } from "./canonical";
import { StrategyPolicySchema, type Hex, type StrategyPolicy } from "./types";

export function parsePolicy(json: unknown): StrategyPolicy {
  return StrategyPolicySchema.parse(json);
}

/** Deterministic policy hash: sha256 over canonical JSON of the whole validated policy. */
export function policyHash(p: StrategyPolicy): Hex {
  return hashCanonical(p);
}

/** On-chain market id: keccak256 of the UTF-8 market id string. */
export function marketIdBytes32(p: StrategyPolicy): Hex {
  return keccak256(toBytes(p.market_id));
}

export interface OnchainPolicy {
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
}

/** The struct the Owner sets on-chain, derived only from the approved policy and the rule snapshot. */
export function toOnchainPolicy(p: StrategyPolicy, ruleTextHash: Hex, roles: { agent: Hex; maker: Hex }): OnchainPolicy {
  return {
    agent: roles.agent,
    maker: roles.maker,
    marketId: marketIdBytes32(p),
    strategyHash: policyHash(p),
    ruleHash: ruleTextHash,
    totalCap: BigInt(p.limits.total_cap),
    perOrderCap: BigInt(p.limits.per_order_cap),
    maxPriceNum: BigInt(p.limits.max_price_num),
    maxPriceDen: BigInt(p.limits.max_price_den),
    maxTtl: BigInt(p.limits.max_ttl_seconds),
  };
}

export function formatUnits6(v: string | bigint): string {
  const n = typeof v === "bigint" ? v : BigInt(v);
  const whole = n / 1_000_000n;
  const frac = (n % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
}
