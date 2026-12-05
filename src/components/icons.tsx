/**
 * ClauseGuard icon set: hand-drawn for this app (no third-party paths), 24 × 24 grid, 2 px round strokes,
 * currentColor. One icon = one meaning across the whole app (see docs/ui-visual-language.md).
 * Icons are decorative (aria-hidden) unless `title` is given; every use sits next to a word or has a label.
 */
import type { ReactNode } from "react";

export type IconName =
  | "news" | "rule" | "entity" | "stage" | "time" | "source" | "exception"
  | "gate-open" | "gate-closed" | "gate-unknown" | "coins" | "swap" | "flask" | "replay" | "live"
  | "chain" | "key" | "quote" | "eye" | "arrow-right" | "clock" | "calendar-off" | "shield" | "history" | "spark"
  | "token" | "order" | "trigger" | "checklist" | "info" | "megaphone" | "steps" | "list-minus" | "circle" | "alert"
  | "lock-pass" | "lock-hold" | "lock-review" | "rocket" | "condition" | "search" | "clipboard" | "progress" | "order-off" | "login";

const P: Record<IconName, ReactNode> = {
  // documents
  news: (<><rect x="4" y="3" width="13" height="18" rx="2" /><path d="M17 8h3v10a3 3 0 0 1-3 3" /><path d="M8 7h5M8 11h5M8 15h3" /></>),
  rule: (<><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4" /><path d="M9 12l2 2 4-4" /></>),
  // clause kinds
  entity: (<><path d="M4 21V8l6-4 6 4v13" /><path d="M16 11h4v10" /><path d="M8 10h4M8 14h4M8 18h4M3 21h18" /></>),
  stage: (<><path d="M5 20V5" /><path d="M5 5h11l-2 4 2 4H5" /><path d="M3 20h5" /></>),
  time: (<><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /><path d="M8 14h2M12 14h2M8 17h2" /></>),
  source: (<><circle cx="12" cy="9" r="5" /><path d="M9 13.5L7.5 21l4.5-2.5 4.5 2.5-1.5-7.5" /><path d="M10 9l1.5 1.5L14 8" /></>),
  exception: (<><circle cx="12" cy="12" r="8.5" /><path d="M6 6l12 12" /></>),
  // the guard (verdict)
  "gate-open": (<><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 7.6-1.8" /><circle cx="12" cy="16" r="1.4" /></>),
  "gate-closed": (<><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /><circle cx="12" cy="16" r="1.4" /></>),
  "gate-unknown": (<><rect x="4" y="11" width="16" height="10" rx="2" strokeDasharray="3 2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /><path d="M10.6 14.6a1.5 1.5 0 1 1 2 1.4c-.4.2-.6.5-.6.9" /><circle cx="12" cy="19" r=".6" /></>),
  // order / money
  coins: (<><ellipse cx="9" cy="7" rx="5" ry="2.5" /><path d="M4 7v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V7" /><path d="M10 15.5c.8 2 3 3.5 5.5 3.5 3 0 5-1.6 5-3.5V12c0-1.9-2.2-3.5-5-3.5" /></>),
  swap: (<><path d="M4 8h14l-3-3M20 16H6l3 3" /></>),
  // data modes
  flask: (<><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3" /><path d="M7.5 15h9" /></>),
  replay: (<><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4h4" /><path d="M10.5 9.5v5l4-2.5z" /></>),
  live: (<><circle cx="12" cy="12" r="2.5" /><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" /></>),
  chain: (<><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>),
  key: (<><circle cx="8" cy="15" r="4" /><path d="M11 12l8-8M16 7l2 2M14 9l2 2" /></>),
  // evidence
  quote: (<><path d="M5 11h4v6H4v-5c0-3 1.5-5 4-6" /><path d="M15 11h4v6h-5v-5c0-3 1.5-5 4-6" /></>),
  eye: (<><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>),
  "arrow-right": (<><path d="M4 12h15M14 7l5 5-5 5" /></>),
  clock: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  "calendar-off": (<><rect x="3.5" y="5" width="17" height="15" rx="2" strokeDasharray="3 2" /><path d="M3.5 10h17M8 3v4M16 3v4" /><path d="M10.4 14.2a1.6 1.6 0 1 1 2.2 1.5c-.4.2-.6.5-.6.9" /></>),
  shield: (<><path d="M12 3l8 3v6c0 5-3.4 8.3-8 9.5C7.4 20.3 4 17 4 12V6z" /><path d="M8.5 12l2.5 2.5L15.5 10" /></>),
  history: (<><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v4h4" /></>),
  spark: (<><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" /></>),
  token: (<><circle cx="12" cy="12" r="8.5" /><path d="M8.5 8.5h7M12 8.5v8" /></>),
  order: (<><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6M9 16h3" /></>),
  trigger: (<><path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z" /></>),
  checklist: (<><path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17" /><path d="M11 6.5h9M11 12.5h9M11 18.5h9" /></>),
  info: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5" /><circle cx="12" cy="8" r=".6" /></>),
  megaphone: (<><path d="M3 10v4h4l7 4V6l-7 4z" /><path d="M7 14l1.5 5h2.5L10 14.5" /><path d="M17.5 9.5a3.5 3.5 0 0 1 0 5" /></>),
  steps: (<><path d="M3 20h5v-5h5v-5h5V5h3" /><path d="M3 20h18" /></>),
  "list-minus": (<><path d="M4 6.5h11M4 12h11M4 17.5h7" /><circle cx="18" cy="17.5" r="3.5" /><path d="M16.3 17.5h3.4" /></>),
  circle: (<><circle cx="12" cy="12" r="8.5" /></>),
  alert: (<><path d="M12 3.5l9.5 16.5h-19z" /><path d="M12 10v4.5" /><circle cx="12" cy="17.2" r=".6" /></>),
  // verdict padlocks: the verdict glyph is drawn large inside the lock body
  "lock-pass": (<><path d="M7.5 10.5V7a4.5 4.5 0 0 1 8.6-1.9" /><rect x="3.5" y="10.5" width="17" height="11" rx="2.5" /><path d="M8.5 16l2.5 2.5 4.5-4.8" /></>),
  "lock-hold": (<><path d="M7.5 10.5V7a4.5 4.5 0 0 1 9 0v3.5" /><rect x="3.5" y="10.5" width="17" height="11" rx="2.5" /><path d="M9.5 13.5l5 5M14.5 13.5l-5 5" /></>),
  "lock-review": (<><path d="M7.5 10.5V7a4.5 4.5 0 0 1 9 0v3.5" /><rect x="3.5" y="10.5" width="17" height="11" rx="2.5" strokeDasharray="3 2.2" /><path d="M10.2 14.6a1.9 1.9 0 1 1 2.6 1.8c-.5.2-.8.6-.8 1.1" /><circle cx="12" cy="19.4" r=".5" /></>),
  rocket: (<><path d="M12 2.5c3.5 2.5 5 6.5 4.5 11.5h-9C7 9 8.5 5 12 2.5z" /><circle cx="12" cy="9" r="1.6" /><path d="M7.5 14l-3 3.5h4M16.5 14l3 3.5h-4" /><path d="M10.5 17.5l1.5 4 1.5-4" /></>),
  condition: (<><path d="M4 5h16l-6 7.5V19l-4 2v-8.5z" /></>),
  search: (<><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></>),
  progress: (<><path d="M3 12h18" /><circle cx="5" cy="12" r="2.6" fill="currentColor" /><circle cx="12" cy="12" r="2.6" fill="currentColor" /><circle cx="19" cy="12" r="2.6" fill="var(--surface)" /></>),
  "order-off": (<><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M3 3l18 18" /></>),
  login: (<><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M4 12h11M11 8l4 4-4 4" /></>),
  clipboard: (<><rect x="5" y="4.5" width="14" height="17" rx="2" /><path d="M9 4.5V3h6v1.5" /><path d="M8.5 10h7M8.5 14h7M8.5 18h4" /></>),
};

export function Icon({ name, size = 20, title, className, strokeWidth = 2 }: { name: IconName; size?: number; title?: string; className?: string; strokeWidth?: number }) {
  return (
    <svg
      className={`ico${className ? ` ${className}` : ""}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {P[name]}
    </svg>
  );
}

/** Clause kind → pictogram (one meaning each). */
export const KIND_ICON: Record<string, IconName> = { entity: "entity", event_stage: "steps", time: "time", source: "megaphone", exception: "list-minus", additional_condition: "condition" };
export const KIND_WORD: Record<string, string> = { entity: "Who", event_stage: "Stage", time: "When", source: "Source", exception: "Exclude", additional_condition: "Condition" };
