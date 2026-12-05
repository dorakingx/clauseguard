import { hashCanonical } from "./canonical";
import type { AggregateResult } from "./aggregate";
import { policyHash } from "./policy";
import type { Decision, Hex, JudgeMode, ModelCallRecord, NewsSnapshot, RuleSnapshot, StrategyPolicy, Verdict } from "./types";

/** One sentence shown next to the verdict, chosen in code from the deciding clause. */
export function verdictReason(agg: AggregateResult): string {
  if (agg.issues.length > 0) {
    const first = agg.issues[0]!;
    return `Evidence check failed${first.clause_id ? ` on ${first.clause_id}` : ""}: ${first.detail}.`;
  }
  if (agg.verdict === "hold") {
    const c = agg.clauses.find((x) => x.required && x.status === "not_satisfied")!;
    return `${c.clause_id} not met: ${c.reason}`;
  }
  if (agg.verdict === "review") {
    const c = agg.clauses.find((x) => x.required && x.status === "unknown");
    return c ? `${c.clause_id} cannot be confirmed: ${c.missing ?? c.reason}` : agg.summary;
  }
  return agg.summary;
}

export function buildDecision(input: {
  agg: AggregateResult;
  policy: StrategyPolicy;
  rule: RuleSnapshot;
  news: NewsSnapshot;
  method: Decision["method"];
  judge_mode: JudgeMode;
  model: string | null;
  prompt_version: string;
  calls: ModelCallRecord[];
  evaluated_at: Date;
  raw_output_refs: Hex[];
}): Decision {
  const { agg, policy, rule, news } = input;
  const pHash = policyHash(policy);
  const ttl = Number(policy.limits.decision_ttl_seconds);
  const evaluatedAt = input.evaluated_at.toISOString();
  const validUntil = new Date(input.evaluated_at.getTime() + ttl * 1000).toISOString();
  const evidence = {
    rule_text_sha256: rule.hashes.text_sha256,
    news_text_sha256: news.hashes.text_sha256,
    policy_hash: pHash,
    clauses: agg.clauses.map((c) => ({ id: c.clause_id, status: c.status, source_id: c.source_id, span: c.quote_span ? [c.quote_span.start, c.quote_span.end] : null })),
  };
  const evidence_digest = hashCanonical(evidence);
  const core = {
    schema: "cg-decision-v1",
    evidence_digest,
    verdict: agg.verdict,
    method: input.method,
    model: input.model,
    prompt_version: input.prompt_version,
    evaluated_at: evaluatedAt,
    valid_until: validUntil,
    raw_output_refs: input.raw_output_refs,
  };
  const decision_id = hashCanonical(core);
  return {
    schema: "cg-decision-v1",
    decision_id,
    evidence_digest,
    verdict: agg.verdict,
    summary: verdictReason(agg),
    clauses: agg.clauses,
    issues: agg.issues,
    method: input.method,
    judge_mode: input.judge_mode,
    model: input.model,
    prompt_version: input.prompt_version,
    calls: input.calls,
    policy: { policy_id: policy.policy_id, version: policy.version, policy_hash: pHash },
    rule: { snapshot_id: rule.snapshot_id, text_sha256: rule.hashes.text_sha256, raw_sha256: rule.hashes.raw_sha256, source: rule.source, source_mode: rule.source_mode },
    news: { snapshot_id: news.snapshot_id, text_sha256: news.hashes.text_sha256, raw_sha256: news.hashes.raw_sha256, source: news.source, source_mode: news.source_mode },
    evaluated_at: evaluatedAt,
    valid_until: validUntil,
    raw_output_refs: input.raw_output_refs,
  };
}

/**
 * Recomputes the evidence digest and the decision id from a stored decision's own fields. A stored record
 * whose verdict, clauses, times or hashes were edited after the fact no longer matches its ids.
 */
export function recomputeIds(d: Decision): { evidence_digest: Hex; decision_id: Hex } {
  const evidence = {
    rule_text_sha256: d.rule.text_sha256,
    news_text_sha256: d.news.text_sha256,
    policy_hash: d.policy.policy_hash,
    clauses: d.clauses.map((c) => ({ id: c.clause_id, status: c.status, source_id: c.source_id, span: c.quote_span ? [c.quote_span.start, c.quote_span.end] : null })),
  };
  const evidence_digest = hashCanonical(evidence);
  const decision_id = hashCanonical({
    schema: "cg-decision-v1",
    evidence_digest,
    verdict: d.verdict,
    method: d.method,
    model: d.model,
    prompt_version: d.prompt_version,
    evaluated_at: d.evaluated_at,
    valid_until: d.valid_until,
    raw_output_refs: d.raw_output_refs,
  });
  return { evidence_digest, decision_id };
}

export type EffectiveState =
  | { label: "pass"; current: true }
  | { label: "hold" | "review"; current: true }
  | { label: "review"; current: false; stale_reasons: string[]; original: Verdict };

/**
 * What the UI and the executor may treat as CURRENT. A pass that expired, or whose policy / rule /
 * news hash no longer matches what is current, is no longer "Trigger matched": it becomes
 * "Needs review" with the reasons, and the original stays visible as history.
 */
export function effectiveState(
  d: Decision,
  now: Date,
  current: { policy_hash: Hex; rule_text_sha256: Hex | null; news_text_sha256: Hex | null },
): EffectiveState {
  const reasons: string[] = [];
  const validUntil = Date.parse(d.valid_until);
  // An unparseable validity time is treated as expired, never as "valid for ever".
  if (!Number.isFinite(validUntil) || now.getTime() >= validUntil) reasons.push("decision expired");
  if (current.policy_hash !== d.policy.policy_hash) reasons.push("strategy changed");
  if (current.rule_text_sha256 === null) reasons.push("rule text could not be re-read");
  else if (current.rule_text_sha256 !== d.rule.text_sha256) reasons.push("market rule text changed");
  if (current.news_text_sha256 === null) reasons.push("news text could not be re-read");
  else if (current.news_text_sha256 !== d.news.text_sha256) reasons.push("news text changed");
  if (reasons.length === 0) return d.verdict === "pass" ? { label: "pass", current: true } : { label: d.verdict, current: true };
  return { label: "review", current: false, stale_reasons: reasons, original: d.verdict };
}
