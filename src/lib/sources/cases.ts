import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parsePolicy } from "../core/policy";
import { makeNewsSnapshot, makeRuleSnapshot } from "../core/snapshot";
import { hashText } from "../core/text";
import type { Hex, NewsSnapshot, RuleSnapshot, StrategyPolicy } from "../core/types";

export const ROOT = process.env.CG_ROOT ?? process.cwd();
const rel = (p: string) => path.join(ROOT, p);

export interface CaseManifest {
  schema: "cg-case-v1";
  case_id: string;
  split: "development" | "selection" | "holdout" | "demo";
  group: string;
  synthetic: boolean;
  synthetic_note?: string;
  policy: string;
  rule: { file: string; source: string; retrieved_at: string };
  news: { file: string; source: string; retrieved_at: string; publisher: string; published_at: string | null; published_at_basis: string };
  evaluation_time: string;
}

export interface LoadedCase {
  manifest: CaseManifest;
  policy: StrategyPolicy;
  rule: RuleSnapshot;
  news: NewsSnapshot;
}

/** Case ids that the public UI and the demo may load. Holdout cases are never listed here. */
export const CASE_DIRS = ["evals/cases/development", "evals/cases/selection", "scenarios/demo"];

/**
 * Holdout cases (written and run by independent QA). They are discoverable only when the process is
 * started with CG_QA_ROLE=independent (the eval runner in the QA phase); the app never sets it.
 */
export const HOLDOUT_CASE_DIR = "evals/holdout/cases";

export function caseDirs(): string[] {
  return process.env.CG_QA_ROLE === "independent" ? [...CASE_DIRS, HOLDOUT_CASE_DIR] : CASE_DIRS;
}

export function listCases(): CaseManifest[] {
  const out: CaseManifest[] = [];
  for (const d of caseDirs()) {
    const dir = rel(d);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).sort()) {
      const f = path.join(dir, name, "case.json");
      if (existsSync(f)) out.push(JSON.parse(readFileSync(f, "utf8")));
    }
  }
  return out;
}

export function loadPolicyFile(p: string): StrategyPolicy {
  return parsePolicy(JSON.parse(readFileSync(rel(p), "utf8")));
}

/** Rule text as currently published by its (synthetic) source; a demo "rule update" writes an override. */
export function ruleOverridePath(ruleSource: string): string {
  return path.join(process.env.CG_DATA_DIR ?? rel("data"), "rule-overrides", `${ruleSource.replace(/[^a-z0-9-]/gi, "_")}.txt`);
}

export function readRuleSourceBytes(m: CaseManifest): Buffer {
  const o = ruleOverridePath(m.rule.source);
  return existsSync(o) ? readFileSync(o) : readFileSync(rel(m.rule.file));
}

export function loadCase(caseId: string, opts: { useCurrentRule?: boolean } = {}): LoadedCase {
  if (!/^[a-zA-Z0-9-]{3,64}$/.test(caseId)) throw new Error("bad case id");
  const m = listCases().find((c) => c.case_id === caseId);
  if (!m) throw new Error(`unknown case ${caseId}`);
  const policy = loadPolicyFile(m.policy);
  const ruleBytes = opts.useCurrentRule ? readRuleSourceBytes(m) : readFileSync(rel(m.rule.file));
  const rule = makeRuleSnapshot({
    raw: ruleBytes,
    source: m.rule.source,
    source_mode: m.synthetic ? "synthetic" : "saved_snapshot",
    retrieved_at: opts.useCurrentRule ? new Date().toISOString() : m.rule.retrieved_at,
    market_id: policy.market_id,
    title: policy.market_title,
    version_label: opts.useCurrentRule && existsSync(ruleOverridePath(m.rule.source)) ? "revised" : "v1",
    synthetic_note: m.synthetic_note,
  });
  const news = makeNewsSnapshot({
    raw: readFileSync(rel(m.news.file)),
    source: m.news.source,
    source_mode: m.synthetic ? "synthetic" : "saved_snapshot",
    retrieved_at: m.news.retrieved_at,
    publisher: m.news.publisher,
    published_at: m.news.published_at,
    published_at_basis: m.news.published_at_basis,
    synthetic_note: m.synthetic_note,
  });
  return { manifest: m, policy, rule, news };
}

/**
 * Re-read the monitored rule source right before execution. For synthetic sources this is the repo
 * file or its demo override. Any read error is returned as a failure — never as "unchanged".
 */
export function refetchRule(m: CaseManifest): { ok: true; text_sha256: Hex; text: string } | { ok: false; error: string } {
  try {
    const { text, hashes } = hashText(readRuleSourceBytes(m));
    return { ok: true, text_sha256: hashes.text_sha256, text };
  } catch (e: any) {
    return { ok: false, error: String(e?.message ?? e) };
  }
}

export function rereadNews(m: CaseManifest): { ok: true; text_sha256: Hex } | { ok: false; error: string } {
  try {
    return { ok: true, text_sha256: hashText(readFileSync(rel(m.news.file))).hashes.text_sha256 };
  } catch (e: any) {
    return { ok: false, error: String(e?.message ?? e) };
  }
}
