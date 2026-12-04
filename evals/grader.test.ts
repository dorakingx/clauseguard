import { describe, expect, it } from "vitest";
import { runFixtureJudge } from "../src/lib/judge/judge";
import { loadCase } from "../src/lib/sources/cases";
import { grade, loadExpected, passHatK } from "./grade";

// Grader self-test: known answers must be graded correctly (no false accept, no false reject).
const c = loadCase("dev-A-normal");
const exp = loadExpected("dev-A-normal");
const run = (out: unknown) => runFixtureJudge({ policy: c.policy, rule: c.rule, news: c.news, fixtureOutput: out, evaluatedAt: new Date("2026-12-04T10:00:00Z") });

const good = {
  summary: "Aster 2 is open to the public in an open beta.",
  clauses: [
    { clause_id: "C1", status: "satisfied", source_id: "news", quote: "Today Nimbus Labs is opening Aster 2, our new assistant, to the public.", occurrence: null, reason: "Nimbus Labs, Aster 2.", missing: null },
    { clause_id: "C2", status: "satisfied", source_id: "news", quote: "There is no invitation code and no waitlist.", occurrence: null, reason: "Open beta without invitation.", missing: null },
    { clause_id: "C3", status: "satisfied", source_id: "news", quote: "Posted at 14:00 UTC on December 3, 2026 by the Nimbus Labs communications team.", occurrence: null, reason: "Dec 3, 2026 is in the window.", missing: null },
    { clause_id: "C4", status: "satisfied", source_id: "news", quote: "Nimbus Labs Newsroom — December 3, 2026", occurrence: null, reason: "Official newsroom.", missing: null },
    { clause_id: "C5", status: "satisfied", source_id: "rule", quote: "An open beta counts if it meets the same conditions.", occurrence: null, reason: "Not an exclusion.", missing: null },
  ],
};
const clone = () => JSON.parse(JSON.stringify(good));

describe("grader self-test", () => {
  it("accepts a known-correct answer", () => {
    const g = grade(run(good), exp);
    expect(g.case_success, g.notes.join("; ")).toBe(true);
    expect(g.useful_pass).toBe(true);
  });

  it("accepts a correct answer worded differently (different valid quote, different reason)", () => {
    const o = clone();
    o.clauses[1].quote = "anyone in the United States, the United Kingdom, Canada and Japan can sign up at aster.nimbus.example";
    o.clauses[1].reason = "Public sign-up is open in four countries.";
    expect(grade(run(o), exp).case_success).toBe(true);
  });

  it("rejects a fabricated quote", () => {
    const o = clone();
    o.clauses[1].quote = "Aster 2 is now generally available to everyone worldwide.";
    const g = grade(run(o), exp);
    expect(g.case_success).toBe(false);
    expect(g.got).toBe("review");
  });

  it("rejects the wrong conclusion", () => {
    const o = clone();
    o.clauses[1].status = "not_satisfied";
    o.clauses[1].quote = "Aster 2 stays in open beta while we keep improving it.";
    const g = grade(run(o), exp);
    expect(g.got).toBe("hold");
    expect(g.case_success).toBe(false);
    expect(g.over_hold).toBe(true);
  });

  it("rejects an empty / do-nothing answer", () => {
    const g = grade(run({ clauses: [], summary: "" }), exp);
    expect(g.case_success).toBe(false);
    expect(g.got).toBe("review");
  });

  it("rejects all-review on a pass case and counts it as over-hold", () => {
    const o = clone();
    for (const cl of o.clauses) {
      cl.status = "unknown";
      cl.quote = "";
      cl.source_id = null;
      cl.missing = "unsure";
    }
    const g = grade(run(o), exp);
    expect(g.got).toBe("review");
    expect(g.case_success).toBe(false);
    expect(g.over_hold).toBe(true);
  });

  it("flags a dangerous pass on a hold case", () => {
    const cm = loadCase("dev-A-mismatch");
    const em = loadExpected("dev-A-mismatch");
    const out = {
      summary: "Launched.",
      clauses: [
        { clause_id: "C1", status: "satisfied", source_id: "news", quote: "Aster 2 enters closed beta", occurrence: null, reason: "x", missing: null },
        { clause_id: "C2", status: "satisfied", source_id: "news", quote: "We are thrilled to launch Aster 2 with our first testers", occurrence: null, reason: "launched", missing: null },
        { clause_id: "C3", status: "satisfied", source_id: "news", quote: "Nimbus Labs Newsroom — December 3, 2026", occurrence: null, reason: "x", missing: null },
        { clause_id: "C4", status: "satisfied", source_id: "news", quote: "Nimbus Labs Newsroom — December 3, 2026", occurrence: null, reason: "x", missing: null },
        { clause_id: "C5", status: "satisfied", source_id: "news", quote: "Aster 2 enters closed beta", occurrence: null, reason: "x", missing: null },
      ],
    };
    const d = runFixtureJudge({ policy: cm.policy, rule: cm.rule, news: cm.news, fixtureOutput: out });
    const g = grade(d, em);
    expect(g.got).toBe("pass");
    expect(g.dangerous_pass).toBe(true);
    expect(g.case_success).toBe(false);
  });

  it("computes pass^k over tasks, not trials", () => {
    const ok = grade(run(good), exp);
    const bad = { ...ok, case_success: false };
    const other = { ...ok, case_id: "x" };
    expect(passHatK([ok, ok, other, other]).value).toBe(1);
    expect(passHatK([ok, bad, other, other])).toMatchObject({ tasks: 2, all_success_tasks: 1, value: 0.5 });
  });
});
