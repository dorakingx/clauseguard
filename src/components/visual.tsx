/** Visual-first building blocks (docs/ui-visual-language.md): the guard padlock, clause cells, mode chips, budget ring. */
import type { ClauseStatus, Verdict } from "@/lib/core/types";
import { Icon, KIND_ICON, KIND_WORD, type IconName } from "./icons";
import { StatusIcon } from "./ui";

export type GuardState = { icon: IconName; tone: "pass" | "hold" | "review" | "past" | "none"; word: string; badge: "clock" | null; verdict: Verdict | null };

/** The app's single answer as one picture: an open padlock lets an order through, nothing else does. */
export function guardState(verdict: Verdict | null, current: boolean, past: "Recorded" | "Stale" | null): GuardState {
  if (!verdict) return { icon: "circle", tone: "none", word: "Not checked", badge: null, verdict: null };
  // One silhouette per verdict: open lock + check, closed lock + cross, dashed lock + question mark.
  const icon: IconName = verdict === "pass" ? "lock-pass" : verdict === "hold" ? "lock-hold" : "lock-review";
  if (current) return { icon, tone: verdict, word: verdict === "pass" ? "Matched" : verdict === "hold" ? "Held" : "Needs review", badge: null, verdict };
  // History: the same silhouette in grey with a clock badge (it is a record, not a live answer).
  if (past === "Stale") return { icon, tone: "past", word: "Stale", badge: "clock", verdict };
  return { icon, tone: "past", word: `Recorded: ${verdict === "pass" ? "Matched" : verdict === "hold" ? "Held" : "Needs review"}`, badge: "clock", verdict };
}

export function Guard({ g, size = 56 }: { g: GuardState; size?: number }) {
  return (
    <span className={`guard ${g.tone}${g.tone === "past" && g.verdict ? ` was-${g.verdict}` : ""}`} style={{ width: size, height: size }} aria-hidden="true">
      <Icon name={g.icon} size={Math.round(size * 0.64)} strokeWidth={2.2} />
      {g.badge && (
        <span className="guard-badge">
          <Icon name="clock" size={Math.max(14, Math.round(size * 0.32))} strokeWidth={2.4} />
        </span>
      )}
    </span>
  );
}

type Cell = { clause_id: string; status: ClauseStatus | null; kind: string; inferred?: boolean };

/** One clause = kind pictogram (what it asks) + status mark (what was found). */
export function ClauseCell({ c, past = false, size = 34, caption = false, mark = true }: { c: Cell; past?: boolean; size?: number; caption?: boolean; mark?: boolean }) {
  const st = c.status === null ? "none" : c.inferred ? "inferred" : c.status;
  const word = c.status === null ? "not checked" : c.inferred ? "inferred" : c.status === "satisfied" ? "met" : c.status === "not_satisfied" ? "not met" : "can't tell";
  return (
    <span className={`ccell ${past ? "past" : st}`} title={`${c.clause_id} ${KIND_WORD[c.kind] ?? c.kind}: ${word}`}>
      <span className="ccell-box" style={{ width: size, height: size }}>
        <Icon name={KIND_ICON[c.kind] ?? "rule"} size={Math.round(size * 0.56)} />
        {c.status === null && (
          <span className="ccell-mark">
            <StatusIcon kind="none" size={Math.max(18, Math.round(size * 0.5))} />
          </span>
        )}
        {mark && c.status !== null && (
          <span className="ccell-mark">
            <StatusIcon kind={c.inferred ? "inferred" : c.status} size={Math.max(18, Math.round(size * 0.5))} past={past} />
          </span>
        )}
      </span>
      {caption && <span className="ccell-cap">{KIND_WORD[c.kind] ?? c.clause_id}</span>}
      <span className="sr-only">
        {c.clause_id} {KIND_WORD[c.kind] ?? c.kind}: {word}
        {past ? " (as recorded)" : ""}
      </span>
    </span>
  );
}

/** News → five clause cells → guard → order: the whole product in one line. */
export function FlowStrip({ cells, g, past, ordered }: { cells: Cell[]; g: GuardState; past: boolean; ordered: boolean }) {
  return (
    <div className="flowstrip" role="group" aria-label="News, clause checks, guard, order">
      <span className="fs-node" aria-hidden="true">
        <Icon name="news" size={22} />
      </span>
      <span className="fs-arrow" aria-hidden="true" />
      <span className="fs-cells">
        {cells.map((c) => (
          <ClauseCell key={c.clause_id} c={c} past={past} size={34} caption />
        ))}
      </span>
      <span className="fs-arrow" aria-hidden="true" />
      <Guard g={g} size={40} />
      <span className={`fs-arrow${g.icon === "gate-open" && !past ? "" : " cut"}`} aria-hidden="true" />
      <span className={`fs-node${ordered ? " on" : " off"}`} aria-hidden="true">
        <Icon name="coins" size={22} />
      </span>
      <span className="sr-only">{ordered ? "An order exists for this decision." : "No order for this decision."}</span>
    </div>
  );
}

export function ModeChip({ icon, word, title, tone }: { icon: IconName; word: string; title?: string; tone?: "warn" | "live" }) {
  return (
    <span className={`mchip${tone ? ` ${tone}` : ""}`} title={title}>
      <Icon name={icon} size={16} />
      {word}
    </span>
  );
}

/** Budget as length on a fixed 0 → cap scale (length reads more accurately than angle; no ring look-alikes).
 *  Spent is solid, reserved is striped, the cap is the end tick. */
export function BudgetBar({ spent, reserved, cap, width = 240, label, capLabel, planned = 0 }: { spent: number; reserved: number; cap: number; width?: number; label: string; capLabel?: string; planned?: number }) {
  const fs = cap > 0 ? Math.min(1, spent / cap) : 0;
  const fr = cap > 0 ? Math.min(1 - fs, reserved / cap) : 0;
  const fp = cap > 0 ? Math.min(1 - fs - fr, planned / cap) : 0;
  return (
    <span className="bbar" style={{ width }} role="img" aria-label={label}>
      <span className="bb-track">
        <span className="bb-spent" style={{ width: `${fs * 100}%` }} />
        {fr > 0 && <span className="bb-res" style={{ left: `${fs * 100}%`, width: `${fr * 100}%` }} />}
        {fp > 0 && <span className="bb-plan" style={{ left: `${(fs + fr) * 100}%`, width: `${fp * 100}%` }} />}
        <span className="bb-tick" title="cap" />
      </span>
      {fp > 0 && (
        <span className="bb-note" aria-hidden="true">
          a match would add {Math.round(planned / 1e6)} → {Math.round((spent + reserved + planned) / 1e6)} of {Math.round(cap / 1e6)}
        </span>
      )}
      {capLabel && (
        <span className="bb-cap" aria-hidden="true">
          {capLabel}
        </span>
      )}
    </span>
  );
}

/** (unused) ring variant kept for reference; prefer BudgetBar. */
export function BudgetRing({ spent, reserved, cap, size = 72, label }: { spent: number; reserved: number; cap: number; size?: number; label: string }) {
  const r = 15.5;
  const C = 2 * Math.PI * r;
  const fs = cap > 0 ? Math.min(1, spent / cap) : 0;
  const fr = cap > 0 ? Math.min(1 - fs, reserved / cap) : 0;
  return (
    <span className="ring" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
        <circle cx="18" cy="18" r={r} fill="none" stroke="var(--grey-soft)" strokeWidth="4.5" />
        <circle cx="18" cy="18" r={r} fill="none" stroke="var(--step-idle)" strokeWidth="0.8" />
        <circle cx="18" cy="18" r={r} fill="none" stroke="var(--navy)" strokeWidth="4.5" strokeDasharray={`${fs * C} ${C}`} transform="rotate(-90 18 18)" />
        {fr > 0 && (
          <circle cx="18" cy="18" r={r} fill="none" stroke="var(--amber)" strokeWidth="4.5" strokeDasharray={`0 ${fs * C} ${fr * C} ${C}`} transform="rotate(-90 18 18)" />
        )}
      </svg>
      <span className="ring-txt" aria-hidden="true">
        {Math.round(fs * 100)}%
      </span>
    </span>
  );
}

/** Price vs the owner's max as a bullet bar (one axis: price per base token). */
export function PriceBar({ price, max, label }: { price: number; max: number; label: string }) {
  const top = Math.max(max * 1.25, price * 1.1, 0.01);
  return (
    <span className="pricebar" role="img" aria-label={label}>
      <span className="pb-track">
        <span className="pb-fill" style={{ width: `${(price / top) * 100}%` }} />
        <span className="pb-max" style={{ left: `${(max / top) * 100}%` }} />
      </span>
    </span>
  );
}
