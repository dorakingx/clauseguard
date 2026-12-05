import { z } from "zod";
import type { TextHashes } from "./text";

export type Hex = `0x${string}`;

// ------------------------------------------------------------------ data provenance labels
/** Where the source texts came from. */
export type SourceMode = "synthetic" | "saved_snapshot" | "live_fetch";
/** How the decision was produced. */
export type JudgeMode = "fixture" | "recorded" | "live_ai";
/** Where an order was (or was not) executed. */
export type ExecutionMode = "none" | "local_simulation" | "hedera_testnet";

// ------------------------------------------------------------------ snapshots
export interface SnapshotBase {
  snapshot_id: Hex; // = text_sha256 of the normalised text + source id (see snapshot.ts)
  source_id: "rule" | "news";
  source: string; // e.g. "synthetic:rule-nimbus-aster2-v1", "pasted", "https://…"
  source_mode: SourceMode;
  retrieved_at: string; // ISO 8601
  hashes: TextHashes;
  text: string; // normalised text (cg-text-v1)
  max_chars: number;
  synthetic_note?: string;
}

export interface RuleSnapshot extends SnapshotBase {
  source_id: "rule";
  market_id: string;
  title: string;
  version_label: string;
}

export interface NewsSnapshot extends SnapshotBase {
  source_id: "news";
  publisher: string;
  published_at: string | null;
  published_at_basis: string;
}

// ------------------------------------------------------------------ policy
const DecimalString = z.string().regex(/^[0-9]+$/, "decimal integer string");

export const ClauseSchema = z.object({
  id: z.string().regex(/^C[0-9]{1,2}$/),
  kind: z.enum(["entity", "event_stage", "time", "additional_condition", "source", "exception"]),
  required: z.boolean(),
  text: z.string().min(5).max(600),
});
export type Clause = z.infer<typeof ClauseSchema>;

export const StrategyPolicySchema = z
  .object({
    schema: z.literal("cg-policy-v1"),
    policy_id: z.string().regex(/^[a-z0-9-]{3,64}$/),
    version: z.number().int().positive(),
    title: z.string().min(3).max(200),
    market_id: z.string().regex(/^[A-Z0-9-]{3,64}$/),
    market_title: z.string().min(3).max(300),
    rule_source: z.string().min(3).max(300),
    trigger_summary: z.string().min(10).max(600),
    mapping_note: z.string().min(10).max(800),
    clauses: z.array(ClauseSchema).min(1).max(12),
    allowed_sources: z.array(z.string().min(2).max(200)).min(1).max(10),
    order: z.object({
      side: z.literal("buy_base_with_quote"),
      quote_symbol: z.string(),
      base_symbol: z.string(),
      token_decimals: z.literal(6),
      quote_amount: DecimalString,
      base_amount: DecimalString,
    }),
    limits: z.object({
      total_cap: DecimalString,
      per_order_cap: DecimalString,
      max_price_num: DecimalString,
      max_price_den: DecimalString,
      max_ttl_seconds: DecimalString,
      decision_ttl_seconds: DecimalString,
    }),
    approval: z.object({ approved_by: z.string(), note: z.string().optional() }),
  })
  .strict()
  .superRefine((p, ctx) => {
    const ids = p.clauses.map((c) => c.id);
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", message: "duplicate clause id" });
    const q = BigInt(p.order.quote_amount);
    const b = BigInt(p.order.base_amount);
    const L = p.limits;
    if (q <= 0n || b <= 0n) ctx.addIssue({ code: "custom", message: "order amounts must be > 0" });
    if (q > BigInt(L.per_order_cap)) ctx.addIssue({ code: "custom", message: "order quote exceeds per-order cap" });
    if (BigInt(L.per_order_cap) > BigInt(L.total_cap)) ctx.addIssue({ code: "custom", message: "per-order cap > total cap" });
    if (q * BigInt(L.max_price_den) > b * BigInt(L.max_price_num))
      ctx.addIssue({ code: "custom", message: "order price exceeds max price" });
    if (BigInt(L.max_ttl_seconds) <= 0n || BigInt(L.max_ttl_seconds) > 7n * 24n * 3600n)
      ctx.addIssue({ code: "custom", message: "max TTL out of range" });
  });
export type StrategyPolicy = z.infer<typeof StrategyPolicySchema>;

// ------------------------------------------------------------------ decisions
export type ClauseStatus = "satisfied" | "not_satisfied" | "unknown";
export type Verdict = "pass" | "hold" | "review";

export interface VerifiedClause {
  clause_id: string;
  required: boolean;
  status: ClauseStatus;
  source_id: "rule" | "news" | null;
  quote: string;
  quote_span: { start: number; end: number } | null; // offsets in the normalised text of source_id
  reason: string;
  missing: string | null;
}

export interface ValidationIssue {
  clause_id: string | null;
  code:
    | "schema"
    | "missing_clause"
    | "duplicate_clause"
    | "unknown_clause"
    | "bad_source"
    | "empty_quote"
    | "quote_not_found"
    | "quote_ambiguous"
    | "bad_occurrence"
    | "unknown_without_missing"
    | "evidence_source"
    | "quote_too_short"
    | "model_error"
    | "input";
  detail: string;
}

export interface ModelCallRecord {
  step: "single" | "checklist" | "judge";
  model: string;
  prompt_version: string;
  started_at: string;
  latency_ms: number;
  ok: boolean;
  error?: string;
  input_tokens?: number;
  output_tokens?: number;
  thinking_tokens?: number;
  attempts: number;
  raw_output_sha256?: Hex;
}

export interface Decision {
  schema: "cg-decision-v1";
  decision_id: Hex;
  evidence_digest: Hex;
  verdict: Verdict;
  summary: string;
  clauses: VerifiedClause[];
  issues: ValidationIssue[];
  method: "baseline" | "candidate" | "fixture";
  judge_mode: JudgeMode;
  model: string | null;
  prompt_version: string;
  calls: ModelCallRecord[];
  policy: { policy_id: string; version: number; policy_hash: Hex };
  rule: { snapshot_id: Hex; text_sha256: Hex; raw_sha256: Hex; source: string; source_mode: SourceMode };
  news: { snapshot_id: Hex; text_sha256: Hex; raw_sha256: Hex; source: string; source_mode: SourceMode };
  evaluated_at: string;
  valid_until: string;
  /** raw model outputs are stored next to the decision (see store), referenced by hash */
  raw_output_refs: Hex[];
}

// ------------------------------------------------------------------ orders
export type SendState =
  | "prepared"
  | "blocked"
  | "simulated"
  | "sending" // signed; hash computed; broadcast in progress
  | "pending" // broadcast acknowledged, waiting for receipt
  | "confirmed"
  | "reverted"
  | "unknown"; // no receipt and no proof either way

export type OrderChainStatus = "None" | "Open" | "Filled" | "Cancelled" | "Expired";

export interface TxRef {
  action: string;
  hash: Hex;
  status: "pending" | "success" | "reverted" | "unknown";
  block?: string;
  gas_used?: string;
  explorer_url?: string;
  at: string;
}

export interface OrderRecord {
  schema: "cg-order-v1";
  decision_id: Hex;
  business_nonce: string;
  chain_id: number;
  execution_mode: ExecutionMode;
  book: Hex;
  agent: Hex;
  order_id: Hex | null;
  params: {
    epoch: string;
    marketId: Hex;
    strategyHash: Hex;
    ruleHash: Hex;
    quoteAmount: string;
    baseAmount: string;
    expiry: string;
    nonce: string;
    decisionId: Hex;
    evidenceDigest: Hex;
  };
  send_state: SendState;
  eoa_nonce: number | null;
  tx_hash: Hex | null;
  chain_status: OrderChainStatus | null;
  chain_read_at: string | null;
  txs: TxRef[];
  balances?: {
    before?: Record<string, string>;
    after?: Record<string, string>;
    read_at?: string;
  };
  history: { at: string; event: string; detail?: string }[];
  blocked_reasons?: string[];
}

/** Reason given when a committed record (Replay) is still inside its validity window: history, never "can order now". */
export const REPLAY_REASON = "recorded replay: evaluate again to act on it";
