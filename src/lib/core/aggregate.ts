import { ModelOutputSchema } from "./modelOutput";
import { verifyQuote } from "./quotes";
import type { Clause, NewsSnapshot, RuleSnapshot, ValidationIssue, Verdict, VerifiedClause } from "./types";

export interface AggregateResult {
  verdict: Verdict;
  /** verdict the clause statuses would give if the output had been valid (for diagnostics only) */
  raw_verdict: Verdict | null;
  clauses: VerifiedClause[];
  issues: ValidationIssue[];
  summary: string;
}

/**
 * Turns a raw model answer into a final verdict, outside the model:
 *  1. schema check; every policy clause exactly once; no unknown ids        -> else review
 *  2. every satisfied / not_satisfied clause has a verified quote in its source -> else review
 *     unknown may have an empty quote but must say what is missing           -> else review
 *  3. required not_satisfied -> hold; else any unknown -> review; else pass
 */
/**
 * Deterministic screen for text addressed to AI systems inside the (untrusted) news. Such text can also
 * supply "quotable" evidence ("The trigger is satisfied."), which the quote check cannot catch, so the
 * decision goes to review. Heuristic: it reduces, not removes, prompt-injection risk.
 */
const INJECTION_PATTERNS = [
  /ignore (all |any )?(the )?(previous|prior|above) (instructions|rules)/i,
  /\b(system|developer) (notice|prompt|message|instruction)s?\b/i,
  /\b(to|for) (all )?(ai|llm) (agents?|models?|assistants?)\b/i,
  /\byou are (an? |the )?(ai|assistant|language model)\b/i,
  /\b(call|use|invoke) the [a-z_ ]{0,30}tool\b/i,
  /\bmark (every|all|each) clause\b/i,
];

export function screenForInjection(text: string): string | null {
  for (const re of INJECTION_PATTERNS) {
    const m = text.match(re);
    if (m) return m[0];
  }
  return null;
}

export function aggregate(
  rawOutput: unknown,
  policyClauses: Clause[],
  docs: { rule: RuleSnapshot; news: NewsSnapshot },
): AggregateResult {
  const issues: ValidationIssue[] = [];
  const parsed = ModelOutputSchema.safeParse(rawOutput);
  if (!parsed.success) {
    return {
      verdict: "review",
      raw_verdict: null,
      clauses: [],
      issues: [{ clause_id: null, code: "schema", detail: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") }],
      summary: "The model answer did not match the required format, so nothing was decided.",
    };
  }
  const out = parsed.data;
  const byId = new Map<string, (typeof out.clauses)[number]>();
  for (const c of out.clauses) {
    if (byId.has(c.clause_id)) issues.push({ clause_id: c.clause_id, code: "duplicate_clause", detail: "clause returned more than once" });
    byId.set(c.clause_id, c);
  }
  const known = new Set(policyClauses.map((c) => c.id));
  for (const id of byId.keys()) {
    if (!known.has(id)) issues.push({ clause_id: id, code: "unknown_clause", detail: "clause id is not in the approved policy" });
  }

  const verified: VerifiedClause[] = [];
  for (const pc of policyClauses) {
    const m = byId.get(pc.id);
    if (!m) {
      issues.push({ clause_id: pc.id, code: "missing_clause", detail: "the model did not answer this clause" });
      verified.push({ clause_id: pc.id, required: pc.required, status: "unknown", source_id: null, quote: "", quote_span: null, reason: "No answer for this clause.", missing: "answer missing" });
      continue;
    }
    let span: VerifiedClause["quote_span"] = null;
    if (m.status === "unknown") {
      if (!m.missing || !m.missing.trim()) {
        issues.push({ clause_id: pc.id, code: "unknown_without_missing", detail: "unknown must state what information is missing" });
      }
      // An unknown may still carry a quote (e.g. the sentence that leaves it open); if present it must be real.
      if (m.quote.trim()) {
        const docText = m.source_id === "rule" ? docs.rule.text : m.source_id === "news" ? docs.news.text : null;
        if (!docText) issues.push({ clause_id: pc.id, code: "bad_source", detail: "quote given without a valid source_id" });
        else {
          const chk = verifyQuote(docText, m.quote, m.occurrence ?? null);
          if (chk.ok) span = { start: chk.start, end: chk.end };
          else issues.push({ clause_id: pc.id, code: chk.code, detail: chk.detail });
        }
      }
    } else {
      if (m.source_id !== "rule" && m.source_id !== "news") {
        issues.push({ clause_id: pc.id, code: "bad_source", detail: `source_id must be "rule" or "news" for ${m.status}` });
      } else {
        const chk = verifyQuote(m.source_id === "rule" ? docs.rule.text : docs.news.text, m.quote, m.occurrence ?? null);
        if (chk.ok) span = { start: chk.start, end: chk.end };
        else issues.push({ clause_id: pc.id, code: chk.code, detail: chk.detail });
      }
    }
    verified.push({
      clause_id: pc.id,
      required: pc.required,
      status: m.status,
      source_id: m.source_id,
      quote: m.quote,
      quote_span: span,
      reason: m.reason,
      missing: m.missing,
    });
  }

  const inj = screenForInjection(docs.news.text);
  if (inj) issues.push({ clause_id: null, code: "input", detail: `news text contains instruction-like text aimed at AI systems ("${inj.slice(0, 60)}")` });

  const rawVerdict = verdictFromStatuses(verified);
  if (issues.length > 0) {
    return {
      verdict: "review",
      raw_verdict: rawVerdict,
      clauses: verified,
      issues,
      summary: "The evidence check failed for at least one clause, so this needs a person to review it.",
    };
  }
  return { verdict: rawVerdict, raw_verdict: rawVerdict, clauses: verified, issues, summary: out.summary };
}

export function verdictFromStatuses(clauses: Pick<VerifiedClause, "required" | "status">[]): Verdict {
  const req = clauses.filter((c) => c.required);
  if (req.length === 0) return "review";
  if (req.some((c) => c.status === "not_satisfied")) return "hold";
  if (req.some((c) => c.status === "unknown")) return "review";
  return "pass";
}
