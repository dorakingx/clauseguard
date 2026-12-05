/**
 * The one hero object: a 2.5D padlock (front face, darker side extrusion, one highlight band, soft floor shadow).
 * Shape carries the verdict (open + check / shut + cross / dashed + question / ring = not checked);
 * colour only on a CURRENT verdict — history is greyscale with a clock badge (docs/ui-visual-language.md).
 */
import type { ClauseStatus, Verdict } from "@/lib/core/types";
import { StatusIcon } from "./ui";
import { Icon } from "./icons";
import type { ReactNode } from "react";

export type HeroState = "pass" | "hold" | "review" | "none";

const TONE: Record<HeroState | "past" | "brand", { face: string; side: string; glyph: string }> = {
  brand: { face: "var(--brand-face)", side: "var(--brand-side)", glyph: "var(--surface)" },
  pass: { face: "var(--pass)", side: "var(--pass-deep)", glyph: "var(--surface)" },
  hold: { face: "var(--held)", side: "var(--held-deep)", glyph: "var(--surface)" },
  review: { face: "var(--review)", side: "var(--review-deep)", glyph: "var(--surface)" },
  none: { face: "var(--recorded-soft)", side: "var(--hairline)", glyph: "var(--recorded)" },
  past: { face: "var(--recorded)", side: "var(--recorded-deep)", glyph: "var(--surface)" },
};

/** History keeps a desaturated hint of its verdict hue (45 %) so matched / held / review differ at a blur,
 * while the clock badge, dashed shackle and greyed face say "recorded, not current". */
const HUE: Record<"pass" | "hold" | "review", string> = { pass: "pass", hold: "held", review: "review" };
function pastTone(state: "pass" | "hold" | "review") {
  const h = HUE[state];
  return {
    // Held sits one luminance step darker than Needs review so the two shut padlocks differ beyond hue.
    face: state === "hold" ? `color-mix(in oklab, var(--${h}) var(--past-hue), var(--past-held-base))` : `color-mix(in oklab, var(--${h}) var(--past-hue), var(--past-base))`,
    side: `color-mix(in oklab, var(--${h}-deep) var(--past-hue), var(--past-base-deep))`,
    glyph: "var(--surface)",
  };
}

export function HeroLock({ state, past = false, size = 160, title, brand = false }: { state: HeroState; past?: boolean; size?: number; title?: string; brand?: boolean }) {
  const t = brand ? TONE.brand : past && state !== "none" ? pastTone(state) : TONE[state];
  const open = state === "pass" && !brand;
  // Dashes mean "recorded" only (the shackle of a past verdict). Not checked = plain outline + ring.
  const outlined = state === "none" && !brand;
  return (
    <svg className={`herolock ${brand ? "brand" : past ? "past" : state}`} width={size} height={size} viewBox="0 0 200 200" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {/* floor shadow */}
      {/* shackle: open = lifted and swung right; shut = seated */}
      <g transform={open ? "translate(18 -14) rotate(14 128 62)" : undefined}>
        {past && state !== "none" ? (
          <>
            {/* history: one continuous shackle in the greyed tone (breaks read as a broken lock); the clock badge and the
                greyed body carry "recorded" */}
            <path d="M62 92 V64 a38 38 0 0 1 76 0 V92" fill="none" stroke={t.face} strokeWidth="16" strokeLinecap="round" />
          </>
        ) : (
          <path
            d="M62 92 V64 a38 38 0 0 1 76 0 V92"
            fill="none"
            stroke={state === "none" ? "var(--step-idle)" : t.side}
            strokeWidth={state === "none" ? (size < 40 ? 17 : 10) : 16}
            strokeLinecap="round"
          />
        )}
        {state !== "none" && <path d="M62 92 V64 a38 38 0 0 1 76 0 V92" fill="none" stroke="var(--surface)" strokeOpacity="0.22" strokeWidth="4" strokeLinecap="round" transform="translate(-3 -2)" />}
      </g>
      {/* body: side extrusion then face */}
      {!outlined && <rect x="40" y="88" width="126" height="92" rx="24" fill={t.side} />}
      <rect x="34" y="82" width="126" height="92" rx="24" fill={outlined ? "var(--surface)" : t.face} stroke={outlined ? "var(--step-idle)" : "none"} strokeWidth={outlined ? (size < 40 ? 17 : 10) : 0} />
      {/* highlight band */}
      {!outlined && <rect x="46" y="90" width="102" height="14" rx="7" fill="var(--surface)" opacity="0.28" />}
      {/* state glyph in the keyhole */}
      <g transform="translate(97 128)" stroke={t.glyph} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {brand && (
          <>
            <circle cx="0" cy="-6" r="9" fill={t.glyph} stroke="none" />
            <path d="M0 0 V18" strokeWidth="9" />
          </>
        )}
        {!brand && state === "pass" && <path d="M-22 0 l14 14 l30 -30" />}
        {!brand && state === "hold" && <path d="M-17 -17 l34 34 M17 -17 l-34 34" />}
        {!brand && state === "review" && (
          <>
            <path d="M-11 -10 a12 12 0 1 1 16 11 c-4 2 -5 5 -5 9" />
            <circle cx="0" cy="24" r="2.5" fill={t.glyph} />
          </>
        )}
        {!brand && state === "none" && <path d="M-16 0 H16" stroke="var(--step-idle)" strokeWidth={size < 40 ? 17 : 10} />}
      </g>
      {/* history badge */}
      {past && state !== "none" && (
        <g transform={size < 80 ? "translate(166 166) scale(1.6)" : "translate(160 160) scale(1.45)"}>
          <circle r={size < 80 ? 24 : 22} fill="var(--surface)" />
          <circle r="16" fill="none" stroke={size < 80 ? "var(--muted)" : "var(--recorded)"} strokeWidth={size < 80 ? 6 : 5} />
          <path d="M0 -8 V0 L6 5" stroke={size < 80 ? "var(--muted)" : "var(--recorded)"} strokeWidth={size < 80 ? 6 : 5} strokeLinecap="round" fill="none" />
        </g>
      )}
    </svg>
  );
}

/** One axis, one bar: how the clauses came out. Segments are labelled outside the bar (never colour alone). */
export function SegBar({ clauses, inferred = [], past = false, width = 240, tallies = true }: { clauses: { clause_id: string; status: ClauseStatus }[]; inferred?: string[]; past?: boolean; width?: number | string; tallies?: boolean }) {
  const n = clauses.length || 1;
  const met = clauses.filter((c) => c.status === "satisfied" && !inferred.includes(c.clause_id)).length;
  const inf = clauses.filter((c) => c.status === "satisfied" && inferred.includes(c.clause_id)).length;
  const bad = clauses.filter((c) => c.status === "not_satisfied").length;
  const unk = clauses.length - met - inf - bad;
  const segs = [
    { k: "met", v: met, label: `${met} met` },
    { k: "inf", v: inf, label: `${inf} inferred` },
    { k: "unk", v: unk, label: `${unk} can't tell` },
    { k: "bad", v: bad, label: `${bad} not met` },
  ].filter((s) => s.v > 0);
  return (
    <span className={`segbar${past ? " past" : ""}`} style={{ width }}>
      <span className="sb-row" aria-hidden="true">
        {/* One cell per clause (2 px gaps), in clause order, so "2 of 5" can be counted and cell n is clause n. */}
        <span className="sb-track sb-cells">
          {clauses.map((c) => {
            // Clause order (C1, C2, …), so cell n is clause n — the same order as the clause list beside it.
            const k = c.status === "satisfied" ? (inferred.includes(c.clause_id) ? "inf" : "met") : c.status === "not_satisfied" ? "bad" : "unk";
            return <span key={c.clause_id} className={`sb-cell sb-${k}`} />;
          })}
        </span>
        {!tallies && <span className="sb-count">{met}/{clauses.length}</span>}
      </span>
      {!tallies ? (
        <span className="sr-only">{segs.map((s) => s.label).join(", ")} of {clauses.length} clauses</span>
      ) : (
      <span className="sb-labels">
        {segs.map((s) => (
          <span key={s.k} className={`sb-l sb-l-${s.k}`}>
            <StatusIcon kind={s.k === "met" ? "satisfied" : s.k === "inf" ? "inferred" : s.k === "unk" ? "unknown" : "not_satisfied"} size={20} past={past} />
            <b className="sb-n">{s.v}</b>
            <span className="sb-w"> {s.label.replace(/^\d+ /, "")}</span>
            <span className="sr-only sb-sr"> {s.label.replace(/^\d+ /, "")}</span>
          </span>
        ))}
        <span className="sr-only"> of {clauses.length} clauses{inf ? ` (${inf} inferred)` : ""}</span>
      </span>
      )}
    </span>
  );
}

/** One shared key for the home bars, so each row draws its clauses once (bar only, no repeated tally). */
export function BarLegend() {
  const keys = [["met", "met"], ["bad", "not met"], ["inf", "inferred"], ["unk", "can't tell"]] as const;
  return (
    <span className="segbar past bar-legend" aria-hidden="true">
      {keys.map(([k, w]) => (
        <span key={k} className="bl-item">
          <span className="sb-track"><span className={`sb-${k}`} style={{ width: "100%" }} /></span>
          {w}
        </span>
      ))}
    </span>
  );
}

export function heroState(verdict: Verdict | null): HeroState {
  return verdict ?? "none";
}

/** Brand illustration (never a verdict): a 2.5D shield guarding three clause lines. */
export function HeroShield({ size = 176 }: { size?: number }) {
  return (
    <svg className="herolock brand" width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <ellipse cx="100" cy="186" rx="56" ry="8" fill="var(--ink)" opacity="0.10" />
      <path d="M106 22 l66 24 v52 c0 42 -28 70 -66 82 c-38 -12 -66 -40 -66 -82 v-52 z" fill="var(--brand-side)" />
      <path d="M100 16 l66 24 v52 c0 42 -28 70 -66 82 c-38 -12 -66 -40 -66 -82 v-52 z" fill="var(--brand-face)" />
      <path d="M100 28 l52 19 v8 l-52 -19 l-52 19 v-8 z" fill="var(--surface)" opacity="0.22" />
      <g stroke="var(--surface)" strokeWidth="9" strokeLinecap="round">
        <path d="M70 78 h60" />
        <path d="M70 104 h60" />
        <path d="M70 130 h38" />
      </g>
    </svg>
  );
}

/** Home hero: the verdict vocabulary itself — three padlocks, each with its word. */
export function HeroTrio({ size = 104 }: { size?: number }) {
  const items: { state: HeroState; word: string }[] = [
    { state: "pass", word: "Trigger matched" },
    { state: "hold", word: "Held" },
    { state: "review", word: "Needs review" },
  ];
  return (
    <ul className="trio" aria-label="The three answers">
      {items.map((it) => (
        <li key={it.state} className={`trio-${it.state}`}>
          <HeroLock state={it.state} size={size} />
          <b>{it.word}</b>
        </li>
      ))}
    </ul>
  );
}

/** The current answer, drawn: a row of slots, one per scenario; a slot fills only when that scenario can order now.
 * Not a padlock (padlocks are verdicts). Empty slots: heavy outline in the muted ink (≥ 6:1). */
function NowRow({ live, total }: { live: number; total: number }) {
  // One recessed slot per scenario (a well, never a padlock: padlocks are verdicts). A slot fills only when that
  // scenario can order now.
  return (
    <span className="nowtrack" aria-hidden="true">
      <b className="nt-num">{live}/{total}</b>
      <span className="nt-cells">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < live ? "nt-slot on" : "nt-slot"} />
        ))}
      </span>
    </span>
  );
}

/** Home focal mass = the answer, drawn: one socket per scenario. A socket fills (brand colour) only when that scenario
 * can order now, so "0 of 7" is seven visibly empty sockets (outline ≥ 3:1). Recorded verdicts are counted underneath,
 * never drawn inside the sockets (a ticked padlock under "can order now" reads as "go"). */
export type HeroVariant = "a" | "b" | "c";

/** Home hero. The answer is the numeral (docs/ui-decisions.md #2); history sits apart and is marked as recorded.
 *  a = display numeral left, verdict groups right · b = numeral + sentence, one compact history line ·
 *  c = numeral, then one recorded padlock per scenario under the "Recorded" tag. */
export function Summary({ counts, live, when, variant = "a", children }: { counts: { pass: number; hold: number; review: number; none: number }; live: number; when?: string; variant?: HeroVariant; children?: ReactNode }) {
  const total = counts.pass + counts.hold + counts.review + counts.none;
  const groups = ([["pass", counts.pass, "Trigger matched"], ["hold", counts.hold, "Held"], ["review", counts.review, "Needs review"]] as const).filter(([, v]) => v > 0);
  const recorded = counts.pass + counts.hold + counts.review;
  const tag = (
    <span className="lr-head">
      <Icon name="clock" size={16} /> {recorded} expired{when ? ` · recorded ${when}` : ""}
    </span>
  );
  const nc = counts.none > 0 && (
    <span className="lr-nc">
      <HeroLock state="none" size={56} />
      <span className="sg-w"><b>{counts.none}</b> Not checked</span>
    </span>
  );
  return (
    <div className={`summary one-row hv hv-${variant}`}>
      <h1 className="sum-lead">
        <span className="sr-only">{live} of {total} scenarios </span>
        <span className="sl-txt">Can order now</span>
      </h1>
      <div className="hv-answer" aria-hidden="true">
        <b className="hv-num">{live}{variant !== "b" && <span className="hv-den">/{total}</span>}</b>
        {variant === "b" && <span className="hv-say">of {total} scenarios can place an order now</span>}
      </div>
      {variant === "a" && (
        <p className="sr-only">{counts.none} not checked, {recorded} expired.</p>
      )}
      {variant === "a" && (
        <ul className="hv-acct" aria-hidden="true">
          {counts.none > 0 && <li className="hv-unit"><HeroLock state="none" size={24} /> {counts.none} not checked</li>}
          {recorded > 0 && <li className="hv-unit"><Icon name="clock" size={18} /> {recorded} expired</li>}
        </ul>
      )}
      {variant === "a" && recorded > 0 && (
        <div className="hv-key" aria-hidden="true">
          <span className="hv-key-h">One cell per clause</span>
          <BarLegend />
        </div>
      )}
      {variant !== "a" && <div className="hist-row" aria-hidden="true">
        {variant === "c" ? (
          <>
            {tag}
            <span className="lr-locks hv-rail">
              {groups.flatMap(([k, v]) => Array.from({ length: v }, (_, i) => <HeroLock key={`${k}${i}`} state={k} past={!live} size={56} />))}
            </span>
            {nc}
          </>
        ) : variant === "b" ? (
          <>
            {tag}
            <span className="hv-line">
              {groups.map(([k, v, w], i) => (
                <span key={k}>{i ? " · " : ""}<b>{v}</b> {w}</span>
              ))}
            </span>
            {nc}
          </>
        ) : (
          <>
            {tag}
            <span className="lr-locks lr-groups">
              {groups.map(([k, v, w]) => (
                <span key={k} className="lr-g">
                  <HeroLock state={k} past={!live} size={56} />
                  <span className="sg-w"><b>{v}</b><span className="sg-word"> {w}</span></span>
                </span>
              ))}
            </span>
          </>
        )}
      </div>}
      <span className="sr-only">{counts.pass} trigger matched, {counts.hold} held, {counts.review} needs review — recorded and expired; {counts.none} not checked. None can order now.</span>
      {children}
    </div>
  );
}

/** History, outside the "Can order now" card (its own surface): recorded verdicts grouped, each a greyed padlock with a
 *  clock badge, a count and the spec name. Never counted as "now". */
export function RecordedTray({ counts, when }: { counts: { pass: number; hold: number; review: number }; when?: string }) {
  const recorded = counts.pass + counts.hold + counts.review;
  // A plain label that scopes the rows below it; the per-verdict counts only repeated those rows (round 82, both critics).
  return (
    <div className="rec-tray">
      <h2 className="rt-h" aria-label={`${recorded} recorded results${when ? `, ${when}` : ""}, expired`}>
        <Icon name="clock" size={16} /><span>Recorded{when ? ` ${when}` : ""}</span>
      </h2>
      <BarLegend />
    </div>
  );
}
