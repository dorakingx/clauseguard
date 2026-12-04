import { NextResponse } from "next/server";
import { bigintJson, guardOperatorPost, isHex32, jsonError } from "@/lib/http";
import { placeOrderFor, reconcileFor, retryFor } from "@/lib/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST { decisionId, op: "place" | "reconcile" | "retry" } — operator only. Amounts are never taken from the client. */
export async function POST(req: Request) {
  const g = await guardOperatorPost(req);
  if ("res" in g) return g.res;
  const { decisionId, op } = g.body ?? {};
  if (!isHex32(decisionId)) return jsonError(400, "decisionId required");
  try {
    const rec = op === "reconcile" ? await reconcileFor(decisionId) : op === "retry" ? await retryFor(decisionId) : await placeOrderFor(decisionId);
    return NextResponse.json(bigintJson({ ok: true, order: rec }));
  } catch (e: any) {
    return jsonError(400, String(e?.shortMessage ?? e?.message ?? e).slice(0, 300));
  }
}
