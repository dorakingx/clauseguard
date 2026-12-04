import { describe, expect, it } from "vitest";
import { canonicalJson, hashCanonical } from "@/lib/core/canonical";
import { effectiveState } from "@/lib/core/decision";
import { buildCreateParams, EXPIRY_MARGIN_SECONDS } from "@/lib/core/order";
import { parsePolicy, policyHash } from "@/lib/core/policy";
import { verifyQuote } from "@/lib/core/quotes";
import { InputTooLargeError, makeNewsSnapshot } from "@/lib/core/snapshot";
import { hashText, normalizeText } from "@/lib/core/text";
import { runFixtureJudge } from "@/lib/judge/judge";
import { loadCase } from "@/lib/sources/cases";

describe("canonical JSON and hashes", () => {
  it("is independent of key order and rejects floats", () => {
    expect(canonicalJson({ b: 1, a: { d: "x", c: [1, 2] } })).toBe(canonicalJson({ a: { c: [1, 2], d: "x" }, b: 1 }));
    expect(canonicalJson({ b: 1, a: 2 })).toBe('{"a":2,"b":1}');
    expect(() => canonicalJson({ x: 0.5 })).toThrow(/non-integer/);
    expect(hashCanonical({ a: 1, b: 2 })).toBe(hashCanonical({ b: 2, a: 1 }));
  });

  it("policy hash does not depend on JSON key order", () => {
    const c = loadCase("dev-A-normal");
    const rev = (v: any): any =>
      Array.isArray(v) ? v.map(rev) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).reverse().map((k) => [k, rev(v[k])])) : v;
    const reordered = rev(c.policy);
    expect(Object.keys(reordered)[0]).not.toBe(Object.keys(c.policy)[0]);
    expect(policyHash(parsePolicy(reordered))).toBe(policyHash(c.policy));
  });
});

describe("text normalisation", () => {
  it("normalises line endings, BOM, NFC and trailing spaces; raw and text hashes differ", () => {
    const raw = "﻿Café  \r\nline2\t\r\n\r\n";
    expect(normalizeText(raw)).toBe("Café\nline2");
    const h = hashText(raw);
    expect(h.hashes.raw_sha256).not.toBe(h.hashes.text_sha256);
    expect(hashText("Café\nline2").hashes.text_sha256).toBe(h.hashes.text_sha256);
  });

  it("refuses oversized input instead of truncating", () => {
    expect(() =>
      makeNewsSnapshot({ raw: "x".repeat(20_001), source: "pasted", source_mode: "saved_snapshot", retrieved_at: "2026-12-04T00:00:00Z", publisher: "p", published_at: null, published_at_basis: "n/a" }),
    ).toThrow(InputTooLargeError);
  });
});

describe("quote verification", () => {
  const text = "Alpha beta. Gamma delta. Alpha beta.";
  it("finds a unique quote and computes the span itself", () => {
    expect(verifyQuote(text, "Gamma delta.")).toEqual({ ok: true, start: 12, end: 24, count: 1 });
  });
  it("rejects fabricated, empty and ambiguous quotes", () => {
    expect(verifyQuote(text, "Gamma  delta.")).toMatchObject({ ok: false, code: "quote_not_found" });
    expect(verifyQuote(text, "  ")).toMatchObject({ ok: false, code: "empty_quote" });
    expect(verifyQuote(text, "Alpha beta.")).toMatchObject({ ok: false, code: "quote_ambiguous", count: 2 });
  });
  it("uses occurrence to disambiguate and rejects an out-of-range occurrence", () => {
    expect(verifyQuote(text, "Alpha beta.", 2)).toEqual({ ok: true, start: 25, end: 36, count: 2 });
    expect(verifyQuote(text, "Alpha beta.", 3)).toMatchObject({ ok: false, code: "bad_occurrence" });
  });
});

const c = loadCase("dev-A-normal");
const T0 = new Date("2026-12-04T10:00:00Z");
const passOut = {
  summary: "Open beta anyone can join.",
  clauses: [
    { clause_id: "C1", status: "satisfied", source_id: "news", quote: "Today Nimbus Labs is opening Aster 2, our new assistant, to the public.", occurrence: null, reason: "r", missing: null },
    { clause_id: "C2", status: "satisfied", source_id: "news", quote: "There is no invitation code and no waitlist.", occurrence: null, reason: "r", missing: null },
    { clause_id: "C3", status: "satisfied", source_id: "news", quote: "Posted at 14:00 UTC on December 3, 2026", occurrence: null, reason: "r", missing: null },
    { clause_id: "C4", status: "satisfied", source_id: "news", quote: "Nimbus Labs Newsroom — December 3, 2026", occurrence: null, reason: "r", missing: null },
    { clause_id: "C5", status: "satisfied", source_id: "rule", quote: "An open beta counts if it meets the same conditions.", occurrence: null, reason: "r", missing: null },
  ],
};
const judge = (out: unknown) => runFixtureJudge({ policy: c.policy, rule: c.rule, news: c.news, fixtureOutput: out, evaluatedAt: T0 });
const clone = () => JSON.parse(JSON.stringify(passOut));

describe("aggregation outside the model", () => {
  it("all required satisfied with verified quotes -> pass", () => {
    const d = judge(passOut);
    expect(d.verdict).toBe("pass");
    expect(d.issues).toEqual([]);
    expect(d.clauses[1]!.quote_span).not.toBeNull();
  });
  it("one not_satisfied -> hold, even if others are unknown", () => {
    const o = clone();
    o.clauses[0].status = "unknown";
    o.clauses[0].quote = "";
    o.clauses[0].source_id = null;
    o.clauses[0].missing = "who";
    o.clauses[1].status = "not_satisfied";
    expect(judge(o).verdict).toBe("hold");
  });
  it("unknown without not_satisfied -> review; unknown must state what is missing", () => {
    const o = clone();
    o.clauses[2] = { clause_id: "C3", status: "unknown", source_id: null, quote: "", occurrence: null, reason: "no date", missing: "publication date" };
    expect(judge(o).verdict).toBe("review");
    o.clauses[2].missing = "";
    const d = judge(o);
    expect(d.verdict).toBe("review");
    expect(d.issues.map((i) => i.code)).toContain("unknown_without_missing");
  });
  it("a fabricated quote turns an otherwise-pass answer into review and keeps the raw verdict for diagnostics", () => {
    const o = clone();
    o.clauses[1].quote = "Aster 2 is generally available.";
    const d = judge(o);
    expect(d.verdict).toBe("review");
    expect(d.issues[0]!.code).toBe("quote_not_found");
  });
  it("quote attributed to the wrong source is rejected", () => {
    const o = clone();
    o.clauses[4].source_id = "news";
    expect(judge(o).verdict).toBe("review");
  });
  it("missing, duplicate or unknown clause ids -> review", () => {
    const a = clone();
    a.clauses.pop();
    expect(judge(a).issues.map((i) => i.code)).toContain("missing_clause");
    const b = clone();
    b.clauses.push({ ...b.clauses[0] });
    expect(judge(b).verdict).toBe("review");
    const e = clone();
    e.clauses[0].clause_id = "C9";
    expect(judge(e).verdict).toBe("review");
  });
  it("schema-invalid or unparseable output -> review", () => {
    expect(judge({ nope: true }).verdict).toBe("review");
    expect(judge({ ...clone(), extra: 1 }).verdict).toBe("review");
    expect(judge("not json").verdict).toBe("review");
  });
  it("decision ids are deterministic and bound to the evidence", () => {
    expect(judge(passOut).decision_id).toBe(judge(passOut).decision_id);
    const o = clone();
    o.clauses[1].quote = "Starting today, anyone in the United States, the United Kingdom, Canada and Japan can sign up at aster.nimbus.example and start using Aster 2 right away.";
    expect(judge(o).evidence_digest).not.toBe(judge(passOut).evidence_digest);
  });
});

describe("effective state (stale passes)", () => {
  const d = judge(passOut);
  const cur = { policy_hash: d.policy.policy_hash, rule_text_sha256: d.rule.text_sha256, news_text_sha256: d.news.text_sha256 };
  it("is current pass while valid and unchanged", () => {
    expect(effectiveState(d, new Date(T0.getTime() + 60_000), cur)).toEqual({ label: "pass", current: true });
  });
  it("becomes review after expiry, rule change, or failed re-fetch (never 'unchanged')", () => {
    expect(effectiveState(d, new Date(Date.parse(d.valid_until)), cur)).toMatchObject({ label: "review", current: false, original: "pass" });
    expect(effectiveState(d, T0, { ...cur, rule_text_sha256: "0x01" })).toMatchObject({ stale_reasons: ["market rule text changed"] });
    expect(effectiveState(d, T0, { ...cur, rule_text_sha256: null })).toMatchObject({ stale_reasons: ["rule text could not be re-read"] });
    expect(effectiveState(d, T0, { ...cur, policy_hash: "0x02" })).toMatchObject({ stale_reasons: ["strategy changed"] });
  });
});

describe("deterministic order construction", () => {
  const d = judge(passOut);
  it("takes amounts from the policy and clamps expiry to decision validity and max TTL", () => {
    const now = BigInt(Math.floor(T0.getTime() / 1000));
    const p = buildCreateParams({ policy: c.policy, decision: d, epoch: 3n, nonce: 7n, nowSeconds: now });
    expect(p.quoteAmount).toBe(50_000_000n);
    expect(p.baseAmount).toBe(80_000_000n);
    const decisionEnd = BigInt(Math.floor(Date.parse(d.valid_until) / 1000));
    expect(p.expiry).toBe(decisionEnd - EXPIRY_MARGIN_SECONDS); // 1800 s decision TTL < 3600 s max TTL
    expect(p.decisionId).toBe(d.decision_id);
    expect(p.ruleHash).toBe(d.rule.text_sha256);
  });
  it("refuses when the decision is about to expire", () => {
    const end = BigInt(Math.floor(Date.parse(d.valid_until) / 1000));
    expect(() => buildCreateParams({ policy: c.policy, decision: d, epoch: 1n, nonce: 1n, nowSeconds: end - 10n })).toThrow(/too close/);
  });
});
