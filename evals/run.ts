/**
 * Eval runner. Passes ONLY case inputs (rule text, news text, policy, metadata) to the method under test.
 * Labels are read afterwards by the grader. Every trial is recorded, including failures.
 *
 *   npm run eval -- --split development,selection --method both --trials 1
 */
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { callsUsed, DEFAULT_MODEL, maxCalls, modelConfigured } from "../src/lib/judge/gemini";
import { runJudge, type Method } from "../src/lib/judge/judge";
import { listCases, loadCase } from "../src/lib/sources/cases";
import { grade, loadExpected, passHatK, summarize, type Grade } from "./grade";

function arg(name: string, def: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1]! : def;
}

async function main() {
  const splits = arg("split", "development,selection").split(",");
  if (splits.includes("holdout") && process.env.CG_QA_ROLE !== "independent") {
    throw new Error("Holdout runs are reserved for the independent QA phase (set CG_QA_ROLE=independent there).");
  }
  const methods: Method[] = arg("method", "both") === "both" ? ["baseline", "candidate"] : [arg("method", "baseline") as Method];
  const trials = Number(arg("trials", "1"));
  const label = arg("label", "build");
  if (!modelConfigured()) throw new Error("No model key configured; nothing was run.");

  const cases = listCases().filter((c) => splits.includes(c.split));
  const planned = cases.length * trials * methods.reduce((s, m) => s + (m === "baseline" ? 1 : 2), 0);
  console.log(`cases=${cases.length} methods=${methods.join("+")} trials=${trials} planned_calls<=${planned} cap=${maxCalls()} model=${DEFAULT_MODEL}`);
  if (planned > maxCalls()) throw new Error(`Planned calls ${planned} exceed the cap ${maxCalls()}; raise CG_MAX_MODEL_CALLS deliberately.`);

  const commit = execSync("git rev-parse --short HEAD").toString().trim();
  const dirty = execSync("git status --porcelain").toString().trim().length > 0;
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outDir = path.join("artifacts", "evals", `${stamp}-${label}`);
  mkdirSync(path.join(outDir, "raw"), { recursive: true });

  const results: { method: Method; trial: number; case_id: string; split: string; grade: Grade; decision: unknown }[] = [];
  for (const method of methods) {
    for (let t = 1; t <= trials; t++) {
      for (const m of cases) {
        const c = loadCase(m.case_id);
        const run = await runJudge({ method, policy: c.policy, rule: c.rule, news: c.news, evaluatedAt: new Date(m.evaluation_time) });
        for (const r of run.raw_outputs) writeFileSync(path.join(outDir, "raw", `${m.case_id}.${method}.t${t}.${r.step}.json`), r.text);
        const g = grade(run.decision, loadExpected(m.case_id));
        results.push({ method, trial: t, case_id: m.case_id, split: m.split, grade: g, decision: run.decision });
        const tok = run.decision.calls.reduce((s, x) => s + (x.input_tokens ?? 0) + (x.output_tokens ?? 0) + (x.thinking_tokens ?? 0), 0);
        const ms = run.decision.calls.reduce((s, x) => s + x.latency_ms, 0);
        console.log(`${method.padEnd(9)} t${t} ${m.case_id.padEnd(16)} expected=${g.expected.padEnd(6)} got=${g.got.padEnd(6)} success=${g.case_success ? "yes" : "NO "} tokens=${tok} ms=${ms} ${g.notes.join(" | ")}`);
      }
    }
  }

  const byMethod = Object.fromEntries(
    methods.map((m) => {
      const gs = results.filter((r) => r.method === m).map((r) => r.grade);
      const decisions = results.filter((r) => r.method === m).map((r) => r.decision as any);
      const calls = decisions.flatMap((d) => d.calls);
      return [
        m,
        {
          ...summarize(gs),
          pass_hat_k: trials > 1 ? passHatK(gs) : null,
          model_calls: calls.length,
          failed_calls: calls.filter((x: any) => !x.ok).length,
          retries: calls.reduce((s: number, x: any) => s + Math.max(0, (x.attempts ?? 1) - 1), 0),
          input_tokens: calls.reduce((s: number, x: any) => s + (x.input_tokens ?? 0), 0),
          output_tokens: calls.reduce((s: number, x: any) => s + (x.output_tokens ?? 0), 0),
          thinking_tokens: calls.reduce((s: number, x: any) => s + (x.thinking_tokens ?? 0), 0),
          latency_ms_total: calls.reduce((s: number, x: any) => s + (x.latency_ms ?? 0), 0),
        },
      ];
    }),
  );
  const summary = { commit, dirty_worktree: dirty, model: DEFAULT_MODEL, splits, methods, trials, total_model_calls_this_process: callsUsed(), by_method: byMethod, ran_at: new Date().toISOString() };
  writeFileSync(path.join(outDir, "results.json"), JSON.stringify({ summary, results }, null, 2));
  console.log(JSON.stringify(summary, null, 2));
  console.log(`saved ${outDir}`);
}

main().catch((e) => {
  console.error(String(e?.message ?? e));
  process.exit(1);
});
