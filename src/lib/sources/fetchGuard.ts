import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * Guarded source fetch. NOT a general URL fetcher:
 *  - only https, only hosts on an explicit allow-list (CG_FETCH_ALLOWLIST, comma separated; empty by default
 *    because no public host was verified for this MVP), default port only;
 *  - every DNS answer must be a public address (no loopback, private, link-local, CGNAT, metadata, multicast);
 *  - redirects are followed manually (max 2) and each hop is re-checked;
 *  - text/plain or text/markdown only, size and time limited; no cookies, no auth.
 * Unsupported URLs are refused with a reason; users can paste text instead.
 * Note: the DNS check and the connection are separate lookups (DNS rebinding is narrowed, not eliminated).
 */
export const MAX_FETCH_BYTES = 200_000;

export function allowlist(): string[] {
  return (process.env.CG_FETCH_ALLOWLIST ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function isPublicIp(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split(".").map(Number) as [number, number, number, number];
    if (a === 10 || a === 127 || a === 0) return false;
    if (a === 169 && b === 254) return false; // link-local incl. 169.254.169.254 metadata
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false; // CGNAT
    if (a >= 224) return false; // multicast / reserved
    return true;
  }
  if (v === 6) {
    const s = ip.toLowerCase();
    if (s === "::1" || s === "::") return false;
    if (s.startsWith("fe8") || s.startsWith("fe9") || s.startsWith("fea") || s.startsWith("feb")) return false;
    if (s.startsWith("fc") || s.startsWith("fd")) return false;
    if (s.startsWith("ff")) return false;
    if (s.startsWith("::ffff:")) return isPublicIp(s.slice(7));
    return true;
  }
  return false;
}

export type FetchCheck = { ok: true; url: URL } | { ok: false; reason: string };

export function checkUrl(raw: string, hosts = allowlist()): FetchCheck {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return { ok: false, reason: "not a valid URL" };
  }
  if (u.protocol !== "https:") return { ok: false, reason: "only https URLs are supported" };
  if (u.username || u.password) return { ok: false, reason: "credentials in URLs are not allowed" };
  if (u.port && u.port !== "443") return { ok: false, reason: "non-default ports are not allowed" };
  const host = u.hostname.toLowerCase();
  if (isIP(host)) return { ok: false, reason: "IP-address URLs are not allowed" };
  if (!hosts.includes(host)) return { ok: false, reason: `host ${host} is not on the verified allow-list; paste the text instead` };
  return { ok: true, url: u };
}

export async function guardedFetchText(raw: string, opts: { hosts?: string[]; timeoutMs?: number } = {}): Promise<
  { ok: true; finalUrl: string; bytes: Uint8Array; contentType: string } | { ok: false; reason: string }
> {
  let current = raw;
  for (let hop = 0; hop < 3; hop++) {
    const chk = checkUrl(current, opts.hosts);
    if (!chk.ok) return chk;
    try {
      const addrs = await lookup(chk.url.hostname, { all: true });
      if (addrs.length === 0 || addrs.some((a) => !isPublicIp(a.address))) return { ok: false, reason: "host resolves to a non-public address" };
    } catch {
      return { ok: false, reason: "DNS lookup failed" };
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 10_000);
    try {
      const res = await fetch(chk.url, { redirect: "manual", signal: ctrl.signal, headers: { accept: "text/plain, text/markdown" } });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) return { ok: false, reason: "redirect without location" };
        current = new URL(loc, chk.url).toString();
        continue;
      }
      if (!res.ok) return { ok: false, reason: `HTTP ${res.status}` };
      const ct = (res.headers.get("content-type") ?? "").toLowerCase();
      if (!ct.startsWith("text/plain") && !ct.startsWith("text/markdown")) return { ok: false, reason: `unsupported content type ${ct || "(none)"}` };
      const len = Number(res.headers.get("content-length") ?? 0);
      if (len > MAX_FETCH_BYTES) return { ok: false, reason: "document too large" };
      const buf = new Uint8Array(await res.arrayBuffer());
      if (buf.byteLength > MAX_FETCH_BYTES) return { ok: false, reason: "document too large" };
      return { ok: true, finalUrl: chk.url.toString(), bytes: buf, contentType: ct };
    } catch (e: any) {
      return { ok: false, reason: e?.name === "AbortError" ? "timeout" : "fetch failed" };
    } finally {
      clearTimeout(t);
    }
  }
  return { ok: false, reason: "too many redirects" };
}
