/**
 * The one hero object: a 2.5D padlock (front face, darker side extrusion, one highlight band, soft floor shadow).
 * Shape carries the verdict (open + check / shut + cross / dashed + question / ring = not checked);
 * colour only on a CURRENT verdict — history is greyscale with a clock badge (docs/ui-visual-language.md).
 */
import type { ClauseStatus, Verdict } from "@/lib/core/types";
import { StatusIcon } from "./ui";
import { Icon } from "./icons";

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
    face: `color-mix(in oklab, var(--${h}) var(--past-hue), var(--past-base))`,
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
      <ellipse cx="100" cy="182" rx="58" ry="9" fill="var(--ink)" opacity="0.10" />
      {/* shackle: open = lifted and swung right; shut = seated */}
      {(brand || state !== "none") && (
      <g transform={open ? "translate(18 -14) rotate(14 128 62)" : undefined}>
        <path
          d="M62 92 V64 a38 38 0 0 1 76 0 V92"
          fill="none"
          stroke={state === "none" ? "var(--recorded)" : past ? t.face : t.side}
          strokeWidth="16"
          strokeLinecap={past && state !== "none" ? "butt" : "round"}
          strokeDasharray={past && state !== "none" ? "34 13.8" : undefined}
        />
        <path d="M62 92 V64 a38 38 0 0 1 76 0 V92" fill="none" stroke="var(--surface)" strokeOpacity="0.22" strokeWidth="4" strokeLinecap="round" transform="translate(-3 -2)" />
      </g>
      )}
      {/* body: side extrusion then face */}
      <rect x="40" y="88" width="126" height="92" rx="24" fill={t.side} />
      <rect x="34" y="82" width="126" height="92" rx="24" fill={t.face} stroke={outlined ? "var(--step-idle)" : "none"} strokeWidth={outlined ? 4 : 0} />
      {/* highlight band */}
      <rect x="46" y="90" width="102" height="14" rx="7" fill="var(--surface)" opacity="0.28" />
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
        {!brand && state === "none" && <circle cx="0" cy="0" r="14" strokeWidth="6" />}
      </g>
      {/* history badge */}
      {past && state !== "none" && (
        <g transform={`translate(156 158) scale(${size < 80 ? 1.5 : 1})`}>
          <circle r="22" fill="var(--surface)" />
          <circle r="16" fill="none" stroke="var(--recorded)" strokeWidth="5" />
          <path d="M0 -8 V0 L6 5" stroke="var(--recorded)" strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>
      )}
    </svg>
  );
}

/** One axis, one bar: how the clauses came out. Segments are labelled outside the bar (never colour alone). */
export function SegBar({ clauses, inferred = [], past = false, width = 240 }: { clauses: { clause_id: string; status: ClauseStatus }[]; inferred?: string[]; past?: boolean; width?: number | string }) {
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
      <span className="sb-track" aria-hidden="true">
        {segs.map((s) => (
          <span key={s.k} className={`sb-${s.k}`} style={{ width: `${(s.v / n) * 100}%` }} />
        ))}
      </span>
      <span className="sb-labels">
        {segs.map((s) => (
          <span key={s.k} className={`sb-l sb-l-${s.k}`}>
            <StatusIcon kind={s.k === "met" ? "satisfied" : s.k === "inf" ? "inferred" : s.k === "unk" ? "unknown" : "not_satisfied"} size={16} past={past} />
            <b className="sb-n">{s.v}</b>
            <span className="sb-w"> {s.label.replace(/^\d+ /, "")}</span>
          </span>
        ))}
        <span className="sr-only"> of {clauses.length} clauses{inf ? ` (${inf} inferred)` : ""}</span>
      </span>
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

/** Home focal mass = the answer, drawn: one hero card with the sentence that matters and one padlock per scenario,
 * grouped under captions that say what they are ("Recorded", "Not checked"), so no ticked padlock reads as current. */
export function Summary({ counts, live }: { counts: { pass: number; hold: number; review: number; none: number }; live: number }) {
  const total = counts.pass + counts.hold + counts.review + counts.none;
  const rec: ("pass" | "hold" | "review")[] = [
    ...Array<"pass">(counts.pass).fill("pass"),
    ...Array<"hold">(counts.hold).fill("hold"),
    ...Array<"review">(counts.review).fill("review"),
  ];
  const words: string[] = [];
  if (counts.pass) words.push(`${counts.pass} matched`);
  if (counts.hold) words.push(`${counts.hold} held`);
  if (counts.review) words.push(`${counts.review} review`);
  return (
    <div className="summary">
      <h1 className="sum-lead">
        <b>{live}</b> of {total} scenarios can order now
      </h1>
      <div className="tally">
        {rec.length > 0 && (
          <figure className="tg tg-rec">
            <figcaption>
              <Icon name="clock" size={16} /> {live ? "Results" : "Recorded"} · {rec.length}
            </figcaption>
            <span className="tg-locks" aria-hidden="true">
              {rec.map((k, i) => (
                <HeroLock key={i} state={k} past={!live} size={48} />
              ))}
            </span>
            <span className="tg-word">{words.join(" · ")}</span>
          </figure>
        )}
        {counts.none > 0 && (
          <figure className="tg tg-none">
            <figcaption>Not checked · {counts.none}</figcaption>
            <span className="tg-locks" aria-hidden="true">
              {Array.from({ length: counts.none }, (_, i) => (
                <HeroLock key={i} state="none" size={48} />
              ))}
            </span>
          </figure>
        )}
      </div>
    </div>
  );
}
