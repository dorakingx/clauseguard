import { NextResponse } from "next/server";
import { isOperator, operatorEnabled, rateLimited } from "@/lib/http";

export const dynamic = "force-dynamic";

/** POST with Authorization header → { operator: boolean }. Used by the sign-in box. */
export async function POST(req: Request) {
  if (rateLimited(req, 10)) return NextResponse.json({ ok: false, error: "Too many attempts." }, { status: 429 });
  return NextResponse.json({ ok: true, enabled: operatorEnabled(), operator: isOperator(req) });
}
