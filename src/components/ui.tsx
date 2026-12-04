import type { ClauseStatus, ExecutionMode, JudgeMode, SourceMode, Verdict } from "@/lib/core/types";

export const VERDICT_LABEL: Record<Verdict, string> = { pass: "Trigger matched", hold: "Held — trigger mismatch", review: "Needs review" };
export const CLAUSE_LABEL: Record<ClauseStatus, string> = { satisfied: "Met", not_satisfied: "Not met", unknown: "Can't tell" };
export const SOURCE_MODE_LABEL: Record<SourceMode, string> = { synthetic: "Synthetic scenario", saved_snapshot: "Saved source snapshot", live_fetch: "Live fetched source" };
export const EXEC_LABEL: Record<ExecutionMode, string> = { none: "No execution", local_simulation: "Local simulation", hedera_testnet: "Hedera testnet" };

export function judgeLabel(mode: JudgeMode | "none", origin: "local" | "replay" | null, model?: string | null): string {
  if (mode === "none") return "Not evaluated";
  if (origin === "replay" || mode === "recorded") return `Recorded decision (Replay)${model ? ` · ${model}` : ""}`;
  if (mode === "fixture") return "Deterministic fixture";
  return `Live AI · ${model ?? "model"}`;
}

/** Shape + colour + word: check circle, x octagon, question circle, clock. */
export function StatusIcon({ kind, size = 18 }: { kind: ClauseStatus | Verdict | "stale"; size?: number }) {
  const k = kind === "satisfied" || kind === "pass" ? "ok" : kind === "not_satisfied" || kind === "hold" ? "bad" : kind === "stale" ? "stale" : "unk";
  const color = k === "ok" ? "var(--teal)" : k === "bad" ? "var(--rose)" : k === "stale" ? "var(--grey)" : "var(--amber)";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {k === "ok" && (
        <>
          <circle cx="12" cy="12" r="10" fill={color} />
          <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="var(--surface)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {k === "bad" && (
        <>
          <path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z" fill={color} />
          <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="var(--surface)" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {k === "unk" && (
        <>
          <circle cx="12" cy="12" r="10" fill="none" stroke={color} strokeWidth="2.4" strokeDasharray="4 2.2" />
          <path d="M9.4 9.3a2.7 2.7 0 1 1 3.7 2.5c-.7.3-1.1.9-1.1 1.6v.6" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="17.3" r="1.3" fill={color} />
        </>
      )}
      {k === "stale" && (
        <>
          <circle cx="12" cy="12" r="10" fill="none" stroke={color} strokeWidth="2.2" />
          <path d="M12 6.5V12l3.5 2.5" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function ClauseChip({ status }: { status: ClauseStatus }) {
  return (
    <span className={`chip ${status}`}>
      <StatusIcon kind={status} />
      {CLAUSE_LABEL[status]}
    </span>
  );
}

export function VerdictChip({ verdict, stale }: { verdict: Verdict; stale?: boolean }) {
  if (stale)
    return (
      <span className="chip stale">
        <StatusIcon kind="stale" />
        Stale — was {VERDICT_LABEL[verdict]}
      </span>
    );
  return (
    <span className={`chip ${verdict}`}>
      <StatusIcon kind={verdict} />
      {VERDICT_LABEL[verdict]}
    </span>
  );
}

export function ModePills({ source, judge, exec }: { source: string; judge: string; exec: string }) {
  return (
    <div className="pills" aria-label="Data and execution modes">
      <span className="pill">
        <span className="k">Source:</span> {source}
      </span>
      <span className="pill">
        <span className="k">Judge:</span> {judge}
      </span>
      <span className="pill">
        <span className="k">Execution:</span> {exec}
      </span>
    </div>
  );
}

export function fmtTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 19)} UTC`;
}

export function units6(v: string | bigint | null | undefined): string {
  if (v === null || v === undefined) return "—";
  const n = BigInt(v);
  const whole = n / 1_000_000n;
  const frac = (n % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
}

export function short(h: string | null | undefined, n = 6): string {
  if (!h) return "—";
  return h.length > 2 * n + 2 ? `${h.slice(0, n + 2)}…${h.slice(-n)}` : h;
}

export function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 3l11 4v8c0 7-4.7 12-11 14C9.7 27 5 22 5 15V7z" fill="var(--navy)" />
      <path d="M10.5 16l3.6 3.6 7.4-7.6" fill="none" stroke="var(--surface)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const DATE_ONLY = /^(?:[A-Z][a-z]+day,? )?(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}$/;
/** Story headline: first line that is not a masthead ("X — Y"), a bare date, or a label line. */
export function storyHeadline(text: string): string {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 5);
  return lines.find((l) => !l.includes(" — ") && !DATE_ONLY.test(l) && l.split(" ").length >= 3) ?? lines[0] ?? "";
}
