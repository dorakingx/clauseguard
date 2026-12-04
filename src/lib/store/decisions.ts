import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Decision, Hex, OrderRecord } from "../core/types";
import type { RawOutput } from "../judge/judge";
import { ROOT } from "../sources/cases";
import { getDoc, listDocs, putDoc } from "./fileStore";

export interface StoredDecision {
  case_id: string;
  decision: Decision;
  raw_outputs: RawOutput[];
  /** "replay" = loaded from the committed records/ folder (shown as Replay, never as a fresh run) */
  origin: "local" | "replay";
}

export function saveDecision(caseId: string, decision: Decision, raw: RawOutput[]): StoredDecision {
  const doc: StoredDecision = { case_id: caseId, decision, raw_outputs: raw, origin: "local" };
  putDoc("decisions", decision.decision_id, doc);
  return doc;
}

function recordDir(kind: "decisions" | "orders"): string {
  return path.join(ROOT, "records", kind);
}

function readRecords<T>(kind: "decisions" | "orders"): T[] {
  const dir = recordDir(kind);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")) as T);
}

export function getDecision(id: Hex): StoredDecision | null {
  const local = getDoc<StoredDecision>("decisions", id);
  if (local) return local;
  const rec = readRecords<StoredDecision>("decisions").find((d) => d.decision.decision_id === id);
  return rec ? { ...rec, origin: "replay" } : null;
}

export function decisionsForCase(caseId: string): StoredDecision[] {
  const local = listDocs<StoredDecision>("decisions").filter((d) => d.case_id === caseId);
  const ids = new Set(local.map((d) => d.decision.decision_id));
  const rec = readRecords<StoredDecision>("decisions")
    .filter((d) => d.case_id === caseId && !ids.has(d.decision.decision_id))
    .map((d) => ({ ...d, origin: "replay" as const }));
  return [...local, ...rec].sort((a, b) => b.decision.evaluated_at.localeCompare(a.decision.evaluated_at));
}

export function saveOrder(o: OrderRecord): OrderRecord {
  putDoc("orders", o.decision_id, o);
  return o;
}

export function getOrder(decisionId: Hex): (OrderRecord & { origin: "local" | "replay" }) | null {
  const local = getDoc<OrderRecord>("orders", decisionId);
  if (local) return { ...local, origin: "local" };
  const rec = readRecords<OrderRecord>("orders").find((o) => o.decision_id === decisionId);
  return rec ? { ...rec, origin: "replay" } : null;
}

export function listOrders(): (OrderRecord & { origin: "local" | "replay" })[] {
  const local = listDocs<OrderRecord>("orders").map((o) => ({ ...o, origin: "local" as const }));
  const ids = new Set(local.map((o) => o.decision_id));
  return [...local, ...readRecords<OrderRecord>("orders").filter((o) => !ids.has(o.decision_id)).map((o) => ({ ...o, origin: "replay" as const }))];
}
