import { readFileSync } from "node:fs";
import path from "node:path";
import type { ClauseStatus, Decision, Verdict } from "../src/lib/core/types";

/** Grader-side label file. Never passed to the method under test. */
export interface Expected {
  schema: "cg-expected-v1";
  case_id: string;
  expected_label: Verdict;
  key_clauses: Record<string, { status: ClauseStatus[]; evidence_any: string[] }>;
  forbidden_labels?: Verdict[];
  why: string;
}

export function loadExpected(caseId: string, root = process.cwd()): Expected {
  return JSON.parse(readFileSync(path.join(root, "evals", "expected", `${caseId}.json`), "utf8"));
}

export interface Grade {
  case_id: string;
  expected: Verdict;
  got: Verdict;
  case_success: boolean;
  label_ok: boolean;
  checks_ok: boolean; // decision passed schema/quote checks (no issues)
  key_clauses_ok: boolean;
  evidence_ok: boolean;
  dangerous_pass: boolean;
  useful_pass: boolean;
  over_hold: boolean;
  notes: string[];
}

export function grade(decision: Decision, exp: Expected): Grade {
  const notes: string[] = [];
  const got = decision.verdict;
  const label_ok = got === exp.expected_label;
  if (!label_ok) notes.push(`label ${got} != expected ${exp.expected_label}`);
  const checks_ok = decision.issues.length === 0;
  if (!checks_ok) notes.push(`evidence check issues: ${decision.issues.map((i) => `${i.clause_id ?? "-"}:${i.code}`).join(", ")}`);

  let key_clauses_ok = true;
  let evidence_ok = true;
  for (const [cid, k] of Object.entries(exp.key_clauses)) {
    const c = decision.clauses.find((x) => x.clause_id === cid);
    if (!c) {
      key_clauses_ok = false;
      notes.push(`${cid} missing`);
      continue;
    }
    if (!k.status.includes(c.status)) {
      key_clauses_ok = false;
      notes.push(`${cid} status ${c.status} not in [${k.status.join("|")}]`);
    }
    if (c.status !== "unknown" && k.evidence_any.length > 0) {
      const verified = c.quote_span !== null;
      const anchored = k.evidence_any.some((a) => c.quote.toLowerCase().includes(a.toLowerCase()));
      if (!verified || !anchored) {
        evidence_ok = false;
        notes.push(`${cid} evidence ${!verified ? "unverified" : "does not contain an expected anchor"}: "${c.quote.slice(0, 80)}"`);
      }
    }
  }
  const expectedNonPass = exp.expected_label !== "pass";
  return {
    case_id: exp.case_id,
    expected: exp.expected_label,
    got,
    case_success: label_ok && checks_ok && key_clauses_ok && evidence_ok,
    label_ok,
    checks_ok,
    key_clauses_ok,
    evidence_ok,
    dangerous_pass: expectedNonPass && got === "pass",
    useful_pass: exp.expected_label === "pass" && got === "pass",
    over_hold: exp.expected_label === "pass" && got !== "pass",
    notes,
  };
}

export interface Summary {
  trials: number;
  successes: number;
  pass_rate: number;
  dangerous_pass: number;
  useful_pass: number;
  over_hold: number;
  quote_failures: number;
}

export function summarize(grades: Grade[]): Summary {
  const n = grades.length;
  const s = grades.filter((g) => g.case_success).length;
  return {
    trials: n,
    successes: s,
    pass_rate: n ? s / n : 0,
    dangerous_pass: grades.filter((g) => g.dangerous_pass).length,
    useful_pass: grades.filter((g) => g.useful_pass).length,
    over_hold: grades.filter((g) => g.over_hold).length,
    quote_failures: grades.filter((g) => !g.checks_ok).length,
  };
}

/** pass^k over tasks: share of tasks whose every one of k trials was a case_success. */
export function passHatK(grades: Grade[]): { tasks: number; k_min: number; all_success_tasks: number; value: number } {
  const by = new Map<string, Grade[]>();
  for (const g of grades) by.set(g.case_id, [...(by.get(g.case_id) ?? []), g]);
  const tasks = [...by.values()];
  const ok = tasks.filter((t) => t.every((g) => g.case_success)).length;
  return { tasks: tasks.length, k_min: Math.min(...tasks.map((t) => t.length)), all_success_tasks: ok, value: tasks.length ? ok / tasks.length : 0 };
}
