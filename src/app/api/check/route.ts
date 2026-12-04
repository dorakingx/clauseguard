import { NextResponse } from "next/server";
import { makeNewsSnapshot, makeRuleSnapshot, InputTooLargeError } from "@/lib/core/snapshot";
import { bigintJson, guardOperatorPost, jsonError } from "@/lib/http";
import { modelConfigured } from "@/lib/judge/gemini";
import { runJudge } from "@/lib/judge/judge";
import { loadPolicyFile } from "@/lib/sources/cases";
import { bumpDailyCounter } from "@/lib/store/fileStore";
import { saveDecision } from "@/lib/store/decisions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const POLICIES: Record<string, string> = {
  "strat-nimbus-aster2": "scenarios/policies/strat-nimbus-aster2.json",
  "strat-nma-velorin": "scenarios/policies/strat-nma-velorin.json",
};

/**
 * POST { policyId, ruleText, newsText, publisher, publishedAt } — operator only.
 * Pasted text is stored as a fixed snapshot ("Saved source snapshot"); later edits of the original page are
 * not detected. Evaluation only: orders are placed only for scenario strategies whose rule version the Owner
 * approved on-chain.
 */
export async function POST(req: Request) {
  const g = await guardOperatorPost(req);
  if ("res" in g) return g.res;
  const { policyId, ruleText, newsText, publisher, publishedAt } = g.body ?? {};
  if (!POLICIES[policyId]) return jsonError(400, "unknown strategy");
  if (typeof ruleText !== "string" || typeof newsText !== "string") return jsonError(400, "ruleText and newsText are required");
  if (!modelConfigured()) return jsonError(503, "No model key configured on this server.");
  try {
    const policy = loadPolicyFile(POLICIES[policyId]!);
    const now = new Date().toISOString();
    const rule = makeRuleSnapshot({ raw: ruleText, source: "pasted", source_mode: "saved_snapshot", retrieved_at: now, market_id: policy.market_id, title: policy.market_title, version_label: "pasted" });
    const news = makeNewsSnapshot({
      raw: newsText,
      source: "pasted",
      source_mode: "saved_snapshot",
      retrieved_at: now,
      publisher: typeof publisher === "string" && publisher.trim() ? publisher.slice(0, 120) : "not stated",
      published_at: typeof publishedAt === "string" && publishedAt.trim() ? publishedAt.slice(0, 40) : null,
      published_at_basis: "entered by the operator with the pasted text (not verified)",
    });
    const cap = bumpDailyCounter("model-evaluations", Number(process.env.CG_DAILY_EVAL_CAP ?? 40));
    if (!cap.ok) return jsonError(429, `Daily live-AI cap reached (${cap.used}).`);
    const run = await runJudge({ method: "baseline", policy, rule, news });
    saveDecision(`pasted-${run.decision.decision_id.slice(2, 10)}`, run.decision, run.raw_outputs);
    return NextResponse.json(bigintJson({ ok: true, decision: run.decision, ruleText: rule.text, newsText: news.text, policy }));
  } catch (e: any) {
    if (e instanceof InputTooLargeError) return jsonError(413, e.message);
    return jsonError(400, String(e?.message ?? e).slice(0, 300));
  }
}
