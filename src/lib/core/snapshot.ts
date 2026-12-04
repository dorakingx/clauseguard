import { hashCanonical } from "./canonical";
import { hashText } from "./text";
import type { NewsSnapshot, RuleSnapshot, SourceMode } from "./types";

/** Hard input limits. Longer texts are refused (never silently truncated and called "full text"). */
export const MAX_RULE_CHARS = 20_000;
export const MAX_NEWS_CHARS = 20_000;

export class InputTooLargeError extends Error {
  constructor(
    public which: "rule" | "news",
    public chars: number,
    public max: number,
  ) {
    super(`${which} text has ${chars} characters; the limit is ${max}. It was not truncated.`);
  }
}

export function makeRuleSnapshot(input: {
  raw: Uint8Array | string;
  source: string;
  source_mode: SourceMode;
  retrieved_at: string;
  market_id: string;
  title: string;
  version_label: string;
  synthetic_note?: string;
}): RuleSnapshot {
  const { text, hashes } = hashText(input.raw);
  if (text.length > MAX_RULE_CHARS) throw new InputTooLargeError("rule", text.length, MAX_RULE_CHARS);
  if (text.trim().length === 0) throw new Error("rule text is empty");
  return {
    snapshot_id: hashCanonical({ source_id: "rule", text_sha256: hashes.text_sha256, source: input.source }),
    source_id: "rule",
    source: input.source,
    source_mode: input.source_mode,
    retrieved_at: input.retrieved_at,
    hashes,
    text,
    max_chars: MAX_RULE_CHARS,
    synthetic_note: input.synthetic_note,
    market_id: input.market_id,
    title: input.title,
    version_label: input.version_label,
  };
}

export function makeNewsSnapshot(input: {
  raw: Uint8Array | string;
  source: string;
  source_mode: SourceMode;
  retrieved_at: string;
  publisher: string;
  published_at: string | null;
  published_at_basis: string;
  synthetic_note?: string;
}): NewsSnapshot {
  const { text, hashes } = hashText(input.raw);
  if (text.length > MAX_NEWS_CHARS) throw new InputTooLargeError("news", text.length, MAX_NEWS_CHARS);
  if (text.trim().length === 0) throw new Error("news text is empty");
  return {
    snapshot_id: hashCanonical({ source_id: "news", text_sha256: hashes.text_sha256, source: input.source }),
    source_id: "news",
    source: input.source,
    source_mode: input.source_mode,
    retrieved_at: input.retrieved_at,
    hashes,
    text,
    max_chars: MAX_NEWS_CHARS,
    synthetic_note: input.synthetic_note,
    publisher: input.publisher,
    published_at: input.published_at,
    published_at_basis: input.published_at_basis,
  };
}
