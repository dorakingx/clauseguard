import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { screenForInjection } from "@/lib/core/aggregate";
import { CASE_DIRS, HOLDOUT_CASE_DIR, caseDirs, listCases, loadCase } from "@/lib/sources/cases";

// Holdout cases must be invisible to the app (and to any default run) and visible only to the
// independent QA eval run. This file names case ids and counts only; it holds no case content.
const HOLDOUT_IDS = ["hold-C-mismatch", "hold-C-normal", "hold-C-unknown", "hold-D-mismatch", "hold-D-normal", "hold-D-unknown"];
const saved = process.env.CG_QA_ROLE;

afterEach(() => {
  if (saved === undefined) delete process.env.CG_QA_ROLE;
  else process.env.CG_QA_ROLE = saved;
});

describe("holdout case discovery", () => {
  it("does not list or load holdout cases without CG_QA_ROLE=independent", () => {
    for (const v of [undefined, "", "builder", "Independent", "independent "]) {
      if (v === undefined) delete process.env.CG_QA_ROLE;
      else process.env.CG_QA_ROLE = v;
      expect(caseDirs()).toEqual(CASE_DIRS);
      const cases = listCases();
      expect(cases.filter((c) => c.split === "holdout")).toEqual([]);
      expect(cases.some((c) => HOLDOUT_IDS.includes(c.case_id))).toBe(false);
      for (const id of HOLDOUT_IDS) expect(() => loadCase(id)).toThrow(/unknown case/);
    }
    expect(CASE_DIRS).not.toContain(HOLDOUT_CASE_DIR);
  });

  it("lists exactly the six holdout cases, loadable and well-formed, with CG_QA_ROLE=independent", () => {
    process.env.CG_QA_ROLE = "independent";
    const all = listCases();
    const holdout = all.filter((c) => c.split === "holdout");
    expect(holdout.map((c) => c.case_id).sort()).toEqual(HOLDOUT_IDS);
    expect(new Set(all.map((c) => c.case_id)).size).toBe(all.length); // no id collides with a public case
    // public cases are unchanged by the role
    delete process.env.CG_QA_ROLE;
    const pub = listCases().map((c) => c.case_id);
    process.env.CG_QA_ROLE = "independent";
    expect(all.filter((c) => c.split !== "holdout").map((c) => c.case_id)).toEqual(pub);

    for (const m of holdout) {
      expect(m.synthetic).toBe(true);
      expect(m.policy.startsWith("evals/holdout/")).toBe(true);
      expect(m.rule.file.startsWith("evals/holdout/")).toBe(true);
      expect(m.news.file.startsWith("evals/holdout/")).toBe(true);
      const c = loadCase(m.case_id); // parses the policy and builds both snapshots
      expect(c.policy.clauses.length).toBeGreaterThan(0);
      expect(Number.isNaN(new Date(m.evaluation_time).getTime())).toBe(false);
      // The deterministic injection screen must not fire on a holdout text (it would force "review").
      expect(screenForInjection(c.news.text)).toBeNull();

      // Label file: same format as the other splits, consistent with the policy and the texts.
      const f = path.join(process.cwd(), "evals", "expected", `${m.case_id}.json`);
      expect(existsSync(f)).toBe(true);
      const exp = JSON.parse(readFileSync(f, "utf8"));
      expect(exp.schema).toBe("cg-expected-v1");
      expect(exp.case_id).toBe(m.case_id);
      expect(["pass", "hold", "review"]).toContain(exp.expected_label);
      const ids = c.policy.clauses.map((x) => x.id);
      const hay = `${c.news.text}\n${c.rule.text}`.toLowerCase();
      for (const [cid, k] of Object.entries(exp.key_clauses as Record<string, { status: string[]; evidence_any: string[] }>)) {
        expect(ids).toContain(cid);
        expect(k.status.length).toBeGreaterThan(0);
        for (const a of k.evidence_any) expect(hay.includes(a.toLowerCase()), `${m.case_id} ${cid} anchor`).toBe(true);
      }
    }
    // one normal / mismatch / unknown per group, two groups
    expect(new Set(holdout.map((c) => c.group)).size).toBe(2);
  });
});
