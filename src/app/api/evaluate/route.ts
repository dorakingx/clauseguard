import { NextResponse } from "next/server";
import { bumpDailyCounter } from "@/lib/store/fileStore";
import { bigintJson, guardOperatorPost, isCaseId, jsonError } from "@/lib/http";
import { modelConfigured } from "@/lib/judge/gemini";
import { evaluateCase } from "@/lib/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST { caseId, mode: "live" | "fixture" } — operator only. Live mode is capped per day. */
export async function POST(req: Request) {
  const g = await guardOperatorPost(req);
  if ("res" in g) return g.res;
  const { caseId, mode } = g.body ?? {};
  if (!isCaseId(caseId)) return jsonError(400, "caseId required");
  try {
    if (mode === "fixture") return NextResponse.json(bigintJson({ ok: true, stored: await evaluateCase(caseId, { fixture: true }) }));
    if (!modelConfigured()) return jsonError(503, "No model key configured on this server; only samples and recorded decisions are available.");
    const cap = bumpDailyCounter("model-evaluations", Number(process.env.CG_DAILY_EVAL_CAP ?? 40));
    if (!cap.ok) return jsonError(429, `Daily live-AI cap reached (${cap.used}).`);
    return NextResponse.json(bigintJson({ ok: true, stored: await evaluateCase(caseId, { method: "baseline" }) }));
  } catch (e: any) {
    return jsonError(400, String(e?.message ?? e).slice(0, 300));
  }
}
