import { aggregate } from "../core/aggregate";
import { buildDecision } from "../core/decision";
import { RESPONSE_SCHEMA } from "../core/modelOutput";
import type { Decision, Hex, ModelCallRecord, NewsSnapshot, RuleSnapshot, StrategyPolicy } from "../core/types";
import { DEFAULT_MODEL, generateJson, type GeminiResult } from "./gemini";
import { CHECKLIST_PROMPT_VERSION, CHECKLIST_RESPONSE_SCHEMA, CHECKLIST_SYSTEM, checklistUserPrompt, JUDGE_PROMPT_VERSION, JUDGE_SYSTEM, judgeUserPrompt } from "./prompts";

export type Method = "baseline" | "candidate";

export interface RawOutput {
  step: ModelCallRecord["step"];
  sha256: Hex;
  text: string;
}

export interface JudgeRun {
  decision: Decision;
  raw_outputs: RawOutput[];
}

/** Injected model caller (tests use a fake; production uses Gemini). */
export type ModelCaller = (args: { system: string; user: string; responseSchema: unknown; model: string }) => Promise<GeminiResult>;

export const geminiCaller: ModelCaller = (a) => generateJson(a);

function callRecord(step: ModelCallRecord["step"], model: string, promptVersion: string, started: Date, r: GeminiResult | null, err?: string): ModelCallRecord {
  return {
    step,
    model,
    prompt_version: promptVersion,
    started_at: started.toISOString(),
    latency_ms: r?.latency_ms ?? Date.now() - started.getTime(),
    ok: !!r && !err,
    error: err,
    input_tokens: r?.usage.input_tokens,
    output_tokens: r?.usage.output_tokens,
    thinking_tokens: r?.usage.thinking_tokens,
    attempts: r?.attempts ?? 1,
    raw_output_sha256: r?.raw_sha256,
  };
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return { __unparseable: text.slice(0, 200) };
  }
}

/**
 * Runs Baseline (1 call) or Candidate (checklist call + judge call). The model only reads; the final
 * verdict always comes from `aggregate` (schema + quote checks + rules) outside the model.
 * Model errors become a "review" decision with the error recorded — never a pass.
 */
export async function runJudge(input: {
  method: Method;
  policy: StrategyPolicy;
  rule: RuleSnapshot;
  news: NewsSnapshot;
  evaluatedAt?: Date;
  model?: string;
  caller?: ModelCaller;
}): Promise<JudgeRun> {
  const model = input.model ?? DEFAULT_MODEL;
  const caller = input.caller ?? geminiCaller;
  const evaluatedAt = input.evaluatedAt ?? new Date();
  const calls: ModelCallRecord[] = [];
  const raws: RawOutput[] = [];
  const promptVersion = input.method === "baseline" ? JUDGE_PROMPT_VERSION : `${CHECKLIST_PROMPT_VERSION}+${JUDGE_PROMPT_VERSION}`;

  let checklist: string | null = null;
  let judgeText: string | null = null;
  let error: string | null = null;

  if (input.method === "candidate") {
    const s = new Date();
    try {
      const r = await caller({ system: CHECKLIST_SYSTEM, user: checklistUserPrompt({ policy: input.policy, rule: input.rule }), responseSchema: CHECKLIST_RESPONSE_SCHEMA, model });
      calls.push(callRecord("checklist", model, CHECKLIST_PROMPT_VERSION, s, r));
      raws.push({ step: "checklist", sha256: r.raw_sha256, text: r.text });
      const parsed = safeJson(r.text) as any;
      checklist = Array.isArray(parsed?.items)
        ? parsed.items
            .map((it: any) => `${String(it.clause_id).slice(0, 8)}: counts: ${String(it.counts).slice(0, 400)} | does not count: ${String(it.does_not_count).slice(0, 400)} | sources/time: ${String(it.sources_and_time).slice(0, 300)}`)
            .join("\n")
        : null;
    } catch (e: any) {
      calls.push(callRecord("checklist", model, CHECKLIST_PROMPT_VERSION, s, null, String(e?.message ?? e)));
      error = `checklist step failed: ${String(e?.message ?? e)}`;
    }
  }

  if (!error) {
    const s = new Date();
    const step = input.method === "baseline" ? "single" : "judge";
    try {
      const r = await caller({
        system: JUDGE_SYSTEM,
        user: judgeUserPrompt({ policy: input.policy, rule: input.rule, news: input.news, evaluationTime: evaluatedAt.toISOString(), checklist }),
        responseSchema: RESPONSE_SCHEMA,
        model,
      });
      calls.push(callRecord(step, model, JUDGE_PROMPT_VERSION, s, r));
      raws.push({ step, sha256: r.raw_sha256, text: r.text });
      judgeText = r.text;
    } catch (e: any) {
      calls.push(callRecord(step, model, JUDGE_PROMPT_VERSION, s, null, String(e?.message ?? e)));
      error = `judge step failed: ${String(e?.message ?? e)}`;
    }
  }

  const agg = judgeText
    ? aggregate(safeJson(judgeText), input.policy.clauses, { rule: input.rule, news: input.news })
    : {
        verdict: "review" as const,
        raw_verdict: null,
        clauses: [],
        issues: [{ clause_id: null, code: "model_error" as const, detail: error ?? "no model output" }],
        summary: "The model could not be used, so nothing was decided.",
      };

  const decision = buildDecision({
    agg,
    policy: input.policy,
    rule: input.rule,
    news: input.news,
    method: input.method,
    judge_mode: "live_ai",
    model,
    prompt_version: promptVersion,
    calls,
    evaluated_at: evaluatedAt,
    raw_output_refs: raws.map((r) => r.sha256),
  });
  return { decision, raw_outputs: raws };
}

/** Deterministic fixture judge: replays a hand-written model-shaped answer through the same checks. */
export function runFixtureJudge(input: { policy: StrategyPolicy; rule: RuleSnapshot; news: NewsSnapshot; fixtureOutput: unknown; evaluatedAt?: Date }): Decision {
  const agg = aggregate(input.fixtureOutput, input.policy.clauses, { rule: input.rule, news: input.news });
  return buildDecision({
    agg,
    policy: input.policy,
    rule: input.rule,
    news: input.news,
    method: "fixture",
    judge_mode: "fixture",
    model: null,
    prompt_version: "fixture-v1",
    calls: [],
    evaluated_at: input.evaluatedAt ?? new Date(),
    raw_output_refs: [],
  });
}
