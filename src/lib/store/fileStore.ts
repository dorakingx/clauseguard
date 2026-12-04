import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "../sources/cases";

/**
 * Minimal persistent store: one JSON document per file under data/<collection>/<id>.json,
 * written atomically (temp file + rename). Local-only; a host without a persistent disk would
 * lose it (see docs/architecture.md). Not safe for concurrent writers across processes.
 */
const DATA = () => process.env.CG_DATA_DIR ?? path.join(ROOT, "data");

function safeId(id: string): string {
  if (!/^[a-zA-Z0-9._-]{1,128}$/.test(id)) throw new Error(`bad id: ${id.slice(0, 20)}`);
  return id;
}

export function docPath(collection: string, id: string): string {
  return path.join(DATA(), safeId(collection), `${safeId(id)}.json`);
}

export function putDoc<T>(collection: string, id: string, doc: T): T {
  const p = docPath(collection, id);
  mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, JSON.stringify(doc, null, 2));
  renameSync(tmp, p);
  return doc;
}

export function getDoc<T>(collection: string, id: string): T | null {
  const p = docPath(collection, id);
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as T) : null;
}

export function listDocs<T>(collection: string): T[] {
  const dir = path.join(DATA(), safeId(collection));
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")) as T);
}

/** Allocates the next business nonce and persists the counter BEFORE the nonce is used. */
export function allocateNonce(network: string): bigint {
  const cur = getDoc<{ next: string }>("counters", `nonce-${network}`);
  const n = BigInt(cur?.next ?? "1");
  putDoc("counters", `nonce-${network}`, { next: (n + 1n).toString() });
  return n;
}

/** Simple fixed-window counter persisted on disk (daily model-call cap for the API). */
export function bumpDailyCounter(name: string, limit: number): { ok: boolean; used: number } {
  const day = new Date().toISOString().slice(0, 10);
  const id = `${name}-${day}`;
  const cur = getDoc<{ used: number }>("counters", id)?.used ?? 0;
  if (cur >= limit) return { ok: false, used: cur };
  putDoc("counters", id, { used: cur + 1 });
  return { ok: true, used: cur + 1 };
}
