/**
 * Quote verification. Offsets from a model are never trusted: we search the stored normalised
 * text for an exact match and compute the span ourselves. A quote that occurs more than once must
 * be disambiguated with a 1-based `occurrence`, otherwise it is rejected as ambiguous.
 * This checks that the quote EXISTS. Whether it SUPPORTS the conclusion is a separate question
 * (graded in evals, shown to the user to judge).
 */
export const MIN_QUOTE_CHARS = 4;
export const MAX_QUOTE_CHARS = 500;
/**
 * A quote that carries a "satisfied" answer must be a real sentence fragment, not a keyword: a 4-character
 * quote such as "beta" exists in almost any text and proves nothing (independent review, 2026-12-05).
 */
export const MIN_SATISFIED_QUOTE_CHARS = 20;

export type QuoteCheck =
  | { ok: true; start: number; end: number; count: number }
  | { ok: false; code: "empty_quote" | "quote_not_found" | "quote_ambiguous" | "bad_occurrence"; detail: string; count: number };

export function findAll(haystack: string, needle: string): number[] {
  const out: number[] = [];
  if (!needle) return out;
  let i = haystack.indexOf(needle);
  while (i !== -1) {
    out.push(i);
    i = haystack.indexOf(needle, i + 1);
  }
  return out;
}

export function verifyQuote(text: string, quote: string, occurrence?: number | null): QuoteCheck {
  const q = quote ?? "";
  if (q.replace(/\s/g, "").length < MIN_QUOTE_CHARS) {
    return { ok: false, code: "empty_quote", detail: `quote shorter than ${MIN_QUOTE_CHARS} non-space characters`, count: 0 };
  }
  if (q.length > MAX_QUOTE_CHARS) {
    return { ok: false, code: "empty_quote", detail: `quote longer than ${MAX_QUOTE_CHARS} characters`, count: 0 };
  }
  const hits = findAll(text, q);
  if (hits.length === 0) return { ok: false, code: "quote_not_found", detail: "quote is not an exact substring of the stored text", count: 0 };
  if (occurrence != null) {
    if (!Number.isInteger(occurrence) || occurrence < 1 || occurrence > hits.length) {
      return { ok: false, code: "bad_occurrence", detail: `occurrence ${occurrence} but the quote appears ${hits.length} time(s)`, count: hits.length };
    }
    const start = hits[occurrence - 1]!;
    return { ok: true, start, end: start + q.length, count: hits.length };
  }
  if (hits.length > 1) {
    return { ok: false, code: "quote_ambiguous", detail: `quote appears ${hits.length} times; occurrence is required`, count: hits.length };
  }
  return { ok: true, start: hits[0]!, end: hits[0]! + q.length, count: 1 };
}
