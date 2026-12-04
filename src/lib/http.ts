import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

/**
 * Operator gate for anything that spends money (model calls) or signs (chain writes).
 * - Disabled entirely unless CG_OPERATOR_TOKEN is set (read-only public mode).
 * - Bearer token compared in constant time.
 * - Per-IP fixed-window rate limit (in memory) and a request body size limit.
 * The browser never sends verdicts or amounts that the server trusts: routes take ids only.
 */
export const MAX_BODY_BYTES = 64 * 1024;

export function operatorEnabled(): boolean {
  return (process.env.CG_OPERATOR_TOKEN ?? "").length >= 16;
}

export function isOperator(req: Request): boolean {
  const want = process.env.CG_OPERATOR_TOKEN ?? "";
  if (want.length < 16) return false;
  const got = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(got);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

const hits = new Map<string, { n: number; t: number }>();
export function rateLimited(req: Request, limit = 30, windowMs = 60_000): boolean {
  const ip = `${new URL(req.url).pathname}|${req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"}`;
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.t > windowMs) {
    hits.set(ip, { n: 1, t: now });
    return false;
  }
  h.n++;
  return h.n > limit;
}

export function jsonError(status: number, error: string, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: false, error, ...extra }, { status });
}

/** Common guard for operator POST routes. Returns a response to send, or the parsed body. */
export async function guardOperatorPost(req: Request): Promise<{ res: NextResponse } | { body: any }> {
  if (rateLimited(req, 60)) return { res: jsonError(429, "Too many requests. Wait a minute.") };
  if (!operatorEnabled()) return { res: jsonError(403, "Operator actions are disabled on this server (read-only demo).") };
  if (!isOperator(req)) return { res: jsonError(401, "Operator sign-in required.") };
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BODY_BYTES) return { res: jsonError(413, "Request too large.") };
  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) return { res: jsonError(413, "Request too large.") };
  try {
    return { body: text ? JSON.parse(text) : {} };
  } catch {
    return { res: jsonError(400, "Body must be JSON.") };
  }
}

export const isHex32 = (v: unknown): v is `0x${string}` => typeof v === "string" && /^0x[0-9a-f]{64}$/i.test(v);
export const isCaseId = (v: unknown): v is string => typeof v === "string" && /^[a-zA-Z0-9-]{3,64}$/.test(v);

export function bigintJson(x: unknown) {
  return JSON.parse(JSON.stringify(x, (_k, v) => (typeof v === "bigint" ? v.toString() : v)));
}
