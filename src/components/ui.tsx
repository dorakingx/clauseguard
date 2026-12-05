import type { ClauseStatus, ExecutionMode, JudgeMode, SourceMode, Verdict } from "@/lib/core/types";
import { REPLAY_REASON } from "@/lib/core/types";

export const VERDICT_LABEL: Record<Verdict, string> = { pass: "Trigger matched", hold: "Held — trigger mismatch", review: "Needs review" };
export const SHORT_VERDICT: Record<Verdict, string> = { pass: "Trigger matched", hold: "Held", review: "Needs review" };

/** How a non-current decision is named: one that only expired is history ("Recorded"); one invalidated by a
 *  strategy / rule / news change is "Stale". The origin (replay or local) does not change the name. */
export function pastName(_origin: "local" | "replay" | null, reasons: string[]): "Recorded" | "Stale" {
  // Expired, or a committed record still inside its window (history either way, never "can order now").
  const history = new Set(["decision expired", REPLAY_REASON]);
  return reasons.length > 0 && reasons.every((r) => history.has(r)) ? "Recorded" : "Stale";
}
export const CLAUSE_LABEL: Record<ClauseStatus, string> = { satisfied: "Met", not_satisfied: "Not met", unknown: "Can't tell" };
export const SOURCE_MODE_LABEL: Record<SourceMode, string> = { synthetic: "Synthetic scenario", saved_snapshot: "Saved source snapshot", live_fetch: "Live fetched source" };
export const EXEC_LABEL: Record<ExecutionMode, string> = { none: "No execution", local_simulation: "Local simulation", hedera_testnet: "Hedera testnet" };

export function judgeLabel(mode: JudgeMode | "none", origin: "local" | "replay" | null, model?: string | null): string {
  if (mode === "none") return "Not evaluated";
  if (origin === "replay" || mode === "recorded") return "Recorded decision (Replay)";
  if (mode === "fixture") return "Deterministic fixture";
  return `Live AI · ${model ?? "model"}`;
}

/** Shape + colour + word: check circle, x octagon, dotted ring (can't tell), question circle (needs review), clock. */
export function StatusIcon({ kind, size = 18, past = false }: { kind: ClauseStatus | Verdict | "stale" | "none" | "inferred"; size?: number; past?: boolean }) {
  const k = kind === "satisfied" || kind === "pass" ? "ok" : kind === "not_satisfied" || kind === "hold" ? "bad" : kind === "stale" ? "stale" : kind === "none" ? "none" : kind === "inferred" ? "inf" : "unk";
  const color = past || k === "stale" || k === "none" ? "var(--grey)" : k === "ok" ? "var(--teal)" : k === "bad" ? "var(--rose)" : "var(--amber)";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {k === "ok" && (
        <>
          <circle cx="12" cy="12" r="10" fill={color} />
          <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="var(--surface)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {k === "bad" && !past && (
        <>
          <path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z" fill={color} />
          <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="var(--surface)" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {k === "bad" && past && (
        <>
          {/* Filled like the recorded ✓ circle, so Not met weighs the same as Met and its flat sides read at 20 px. */}
          <path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z" fill={color} />
          <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="var(--surface)" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {k === "inf" && (
        <>
          <circle cx="12" cy="12" r="9.6" fill="var(--surface)" stroke={color} strokeWidth="2.4" />
          <path d="M12 2.4 A9.6 9.6 0 0 0 12 21.6 Z" fill={color} />
        </>
      )}
      {k === "unk" && kind === "unknown" && (
        <>
          {/* Clause-level "Can't tell": a ring with three dots, so "?" stays the Needs review verdict only. */}
          <circle cx="12" cy="12" r="10" fill="none" stroke={color} strokeWidth="2.4" />
          <circle cx="7.6" cy="12" r="1.7" fill={color} />
          <circle cx="12" cy="12" r="1.7" fill={color} />
          <circle cx="16.4" cy="12" r="1.7" fill={color} />
        </>
      )}
      {k === "unk" && kind !== "unknown" && (
        <>
          <circle cx="12" cy="12" r="10" fill="none" stroke={color} strokeWidth="2.4" />
          <path d="M9.4 9.3a2.7 2.7 0 1 1 3.7 2.5c-.7.3-1.1.9-1.1 1.6v.6" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="17.3" r="1.3" fill={color} />
        </>
      )}
      {k === "none" && <path d="M6 12h12" stroke={color} strokeWidth="3" strokeLinecap="round" />}
      {k === "stale" && (
        <>
          <circle cx="12" cy="12" r="10" fill="none" stroke={color} strokeWidth="2.2" />
          <path d="M12 6.5V12l3.5 2.5" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** Exception clauses are phrased negatively ("none of the exclusions applies"); name the outcome, not a double negative. */
function clauseWord(status: ClauseStatus, kind?: string): string {
  // One word per glyph: the exclusion clause uses Met / Not met like every other clause (round 83, both critics);
  // what was excluded is said in the opened clause. `kind` is kept for callers.
  void kind;
  return CLAUSE_LABEL[status];
}

/** `past`: the decision is not current, so the clause result is history: grey, clock badge, no pass/fail colour.
 *  `inferred`: met only by inference (e.g. no stated date) — its own state, never shown as a plain "Met". */
export function ClauseChip({ status, past = false, kind, inferred = false, plain = false }: { status: ClauseStatus; past?: boolean; kind?: string; inferred?: boolean; plain?: boolean }) {
  const label = inferred ? "Inferred" : clauseWord(status, kind);
  return (
    <span className={`chip ${past ? "past" : inferred ? "unknown" : status} st-${inferred ? "inf" : status}${plain ? " plain" : ""}`}>
      {plain ? null : <StatusIcon kind={inferred ? "inferred" : status} past={past} size={20} />}
      <span className="chip-txt">{label}</span>
      {past && <span className="sr-only"> (as recorded)</span>}
    </span>
  );
}

/** Old verdict as its own shape (grey) with a clock badge: readable at a glance, never in pass/fail colour. */
export function PastIcon({ verdict, size = 18 }: { verdict: Verdict | ClauseStatus | "inferred"; size?: number }) {
  const b = Math.round(size * 0.55);
  return (
    <span className="past-ico" style={{ width: size, height: size }} aria-hidden="true">
      <StatusIcon kind={verdict} size={size} past />
      <span className="badge" style={{ width: b, height: b }}>
        <StatusIcon kind="stale" size={b} />
      </span>
    </span>
  );
}

/** One cell per clause (GitHub-checks style): shape carries the state, the count line carries the words. */
export function ClauseStrip({ clauses, past = false, inferred = [], cells = true, short = false }: { clauses: { clause_id: string; status: ClauseStatus }[]; past?: boolean; inferred?: string[]; cells?: boolean; short?: boolean }) {
  const isInf = (c: { clause_id: string; status: ClauseStatus }) => c.status === "satisfied" && inferred.includes(c.clause_id);
  const met = clauses.filter((c) => c.status === "satisfied" && !isInf(c)).length;
  const inf = clauses.filter(isInf).length;
  const bad = clauses.filter((c) => c.status === "not_satisfied").length;
  const unk = clauses.length - met - inf - bad;
  const words = short
    ? `${met}/${clauses.length} met`
    : [`${met} of ${clauses.length} met`, inf && `${inf} inferred`, bad && `${bad} not met`, unk && `${unk} can't tell`].filter(Boolean).join(" · ");
  return (
    <span className={`strip${past ? " past" : ""}`}>
      {cells && <span className="cells" aria-hidden="true">
        {clauses.map((c) => (
          <span key={c.clause_id} className="cell">
            <StatusIcon kind={isInf(c) ? "inferred" : c.status} size={18} past={past} />
            <span className="cid">{c.clause_id}</span>
          </span>
        ))}
      </span>}
      <span className="strip-words">
        {words}
        <span className="sr-only">
          {" "}
          ({[`${met} of ${clauses.length} met`, inf && `${inf} inferred`, bad && `${bad} not met`, unk && `${unk} can't tell`].filter(Boolean).join(", ")})
        </span>
      </span>
    </span>
  );
}

export function NotCheckedChip() {
  return (
    <span className="chip stale st-none">
      <StatusIcon kind="none" size={16} />
      Not checked
    </span>
  );
}

export function VerdictChip({ verdict, stale, past = "Stale", plain = false }: { verdict: Verdict; stale?: boolean; past?: "Recorded" | "Stale"; plain?: boolean }) {
  if (stale)
    return (
      <span className={`chip stale${plain ? " plain" : ""}`}>
        {!plain && <PastIcon verdict={verdict} size={22} />}
        {past === "Recorded" ? `Recorded: ${SHORT_VERDICT[verdict]}` : `Stale: was ${SHORT_VERDICT[verdict]}`}
      </span>
    );
  return (
    <span className={`chip ${verdict}${plain ? " plain" : ""}`}>
      {!plain && <StatusIcon kind={verdict} />}
      {VERDICT_LABEL[verdict]}
    </span>
  );
}

/** Data and execution modes, as one quiet line (each part keeps its label). */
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

/** "4 Dec 10:30 UTC" — short, unambiguous, always UTC. */
export function fmtShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()];
  return `${d.getUTCDate()} ${m} ${d.toISOString().slice(11, 16)} UTC`;
}

export function fmtHm(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)} UTC`;
}

/** Plain name of the chain the server reads, so a local test chain is never mistaken for Hedera. */
export function chainName(chainId: number): string {
  return chainId === 296 ? "Hedera testnet (chain 296)" : chainId === 31337 ? "Local test chain (chain 31337), not Hedera" : `chain ${chainId}`;
}

/** Split a clause into a one-line title and the rest (shown on demand). */
export function clauseTitle(text: string): { title: string; rest: string } {
  const m = text.match(/^(.{12,140}?)(?::\s|\.\s|\.$)/);
  if (!m) return { title: text, rest: "" };
  const title = m[1]!;
  const rest = text.slice(m[0].length).trim();
  return { title, rest };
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
      <path d="M16 3l11 4v8c0 7-4.7 12-11 14C9.7 27 5 22 5 15V7z" fill="var(--brand-face)" />
      <path d="M11 12h10M11 16.5h10M11 21h6" stroke="var(--surface)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

const DATE_ONLY = /^(?:[A-Z][a-z]+day,? )?(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}$/;
/** Story headline: first line that is not a masthead ("X — Y"), a bare date, or a label line. */
export function storyHeadline(text: string): string {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 5);
  const h = lines.find((l) => !l.includes(" — ") && !DATE_ONLY.test(l) && l.split(" ").length >= 3) ?? lines[0] ?? "";
  // A body line used as a headline: its first sentence only (whole words, no mid-word cut).
  const first = h.match(/^(.+?[.!?])\s/);
  return (first?.[1] && h.length > 90 ? first[1] : h).replace(/\.$/, "");
}

/** Clauses met only by inference: a time clause met while the news states no publication date. */
export function inferredClauses(clauses: { clause_id: string; status: ClauseStatus }[], kinds: Record<string, string>, publishedAt: string | null): string[] {
  if (publishedAt) return [];
  return clauses.filter((c) => c.status === "satisfied" && kinds[c.clause_id] === "time").map((c) => c.clause_id);
}
