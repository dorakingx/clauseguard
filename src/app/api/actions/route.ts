import { NextResponse } from "next/server";
import { bigintJson, guardOperatorPost, isCaseId, isHex32, jsonError } from "@/lib/http";
import { runAction, type Action } from "@/lib/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ACTIONS: Action[] = ["fill", "cancel", "expire", "withdraw", "pause", "unpause", "activate", "rule-update", "rule-reset"];

/** POST { action, decisionId?, caseId?, amount? } — operator only (demo keys held by this server). */
export async function POST(req: Request) {
  const g = await guardOperatorPost(req);
  if ("res" in g) return g.res;
  const { action, decisionId, caseId, amount } = g.body ?? {};
  if (!ACTIONS.includes(action)) return jsonError(400, "unknown action");
  if (decisionId !== undefined && !isHex32(decisionId)) return jsonError(400, "bad decisionId");
  if (caseId !== undefined && !isCaseId(caseId)) return jsonError(400, "bad caseId");
  if (amount !== undefined && amount !== "all" && !/^[0-9]{1,30}$/.test(String(amount))) return jsonError(400, "bad amount");
  try {
    return NextResponse.json(bigintJson({ ok: true, result: await runAction(action, { decisionId, caseId, amount }) }));
  } catch (e: any) {
    return jsonError(400, String(e?.shortMessage ?? e?.message ?? e).slice(0, 300));
  }
}
