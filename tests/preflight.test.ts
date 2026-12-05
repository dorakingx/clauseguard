import { describe, expect, it } from "vitest";
import { screenForInjection } from "@/lib/core/aggregate";
import { buildCreateParams } from "@/lib/core/order";
import { marketIdBytes32, policyHash } from "@/lib/core/policy";
import { preflight, type ChainView, type PreflightInput } from "@/lib/core/preflight";
import { checkUrl, isPublicIp } from "@/lib/sources/fetchGuard";
import { runFixtureJudge } from "@/lib/judge/judge";
import { loadCase } from "@/lib/sources/cases";
import { readFileSync } from "node:fs";

const c = loadCase("dev-A-normal");
const NOW = new Date("2026-12-04T10:05:00Z");
const d = runFixtureJudge({ policy: c.policy, rule: c.rule, news: c.news, fixtureOutput: JSON.parse(readFileSync("scenarios/fixtures/dev-A-normal.json", "utf8")), evaluatedAt: new Date("2026-12-04T10:00:00Z") });
const AGENT = "0x00000000000000000000000000000000000000a1" as const;
const chain = (): ChainView => ({
  chainId: 31337,
  epoch: 1n,
  paused: false,
  policy: { agent: AGENT, maker: "0x00000000000000000000000000000000000000b2", marketId: marketIdBytes32(c.policy), strategyHash: policyHash(c.policy), ruleHash: c.rule.hashes.text_sha256, totalCap: 120_000_000n, perOrderCap: 50_000_000n, maxPriceNum: 7n, maxPriceDen: 10n, maxTtl: 3600n },
  freeBalance: 200_000_000n,
  reserved: 0n,
  spent: 0n,
  nonceUsed: false,
  existingOrderForDecision: null,
});
const base = (over: Partial<PreflightInput> = {}): PreflightInput => ({
  decision: d,
  policy: c.policy,
  ruleRefetch: { ok: true, text_sha256: c.rule.hashes.text_sha256 },
  newsReread: { ok: true, text_sha256: c.news.hashes.text_sha256 },
  chain: chain(),
  expectedChainId: 31337,
  agentAddress: AGENT,
  params: buildCreateParams({ policy: c.policy, decision: d, epoch: 1n, nonce: 1n, nowSeconds: BigInt(NOW.getTime() / 1000) }),
  now: NOW,
  ...over,
});
const codes = (i: PreflightInput) => preflight(i).reasons.map((r) => r.code);

describe("preflight (independent of model and builder)", () => {
  it("passes a valid pass decision", () => {
    expect(preflight(base())).toEqual({ ok: true, reasons: [] });
  });
  it("refuses expired decisions, wrong chain, failed or changed rule re-fetch", () => {
    expect(codes(base({ now: new Date(Date.parse(d.valid_until) + 1000) }))).toContain("stale");
    expect(codes(base({ chain: { ...chain(), chainId: 295 } }))).toContain("wrong_chain");
    expect(codes(base({ ruleRefetch: { ok: false, error: "timeout" } }))).toContain("rule_refetch_failed");
    expect(codes(base({ ruleRefetch: { ok: true, text_sha256: "0x1234" } }))).toContain("stale");
  });
  it("refuses on-chain version drift, pause, budget, deposit and replay", () => {
    expect(codes(base({ chain: { ...chain(), policy: { ...chain().policy, ruleHash: "0xabcd" } } }))).toContain("rule_mismatch");
    expect(codes(base({ chain: { ...chain(), epoch: 2n } }))).toContain("epoch_mismatch");
    expect(codes(base({ chain: { ...chain(), paused: true } }))).toContain("paused");
    expect(codes(base({ chain: { ...chain(), spent: 50_000_000n, reserved: 50_000_000n } }))).toContain("total_cap");
    expect(codes(base({ chain: { ...chain(), freeBalance: 10_000_000n } }))).toContain("insufficient_deposit");
    expect(codes(base({ chain: { ...chain(), nonceUsed: true } }))).toContain("nonce_used");
    expect(codes(base({ chain: { ...chain(), existingOrderForDecision: "0x01" } }))).toContain("decision_used");
    expect(codes(base({ chain: { ...chain(), policy: { ...chain().policy, agent: "0x00000000000000000000000000000000000000ff" } } }))).toContain("agent_mismatch");
  });
  it("refuses tampered params (amount not from policy, price, expiry beyond decision)", () => {
    const p = base().params;
    expect(codes(base({ params: { ...p, quoteAmount: 49_000_000n } }))).toContain("amount_not_from_policy");
    expect(codes(base({ params: { ...p, baseAmount: 60_000_000n } }))).toEqual(expect.arrayContaining(["price", "amount_not_from_policy"]));
    expect(codes(base({ params: { ...p, expiry: p.expiry + 600n } }))).toContain("expiry_decision");
  });
  it("refuses non-pass decisions", () => {
    const hold = runFixtureJudge({ policy: c.policy, rule: c.rule, news: loadCase("dev-A-mismatch").news, fixtureOutput: JSON.parse(readFileSync("scenarios/fixtures/dev-A-mismatch.json", "utf8")) });
    expect(hold.verdict).toBe("hold");
    expect(codes(base({ decision: hold }))).toContain("not_pass");
  });
});

describe("prompt injection", () => {
  const inj = loadCase("demo-injection");
  // A model that OBEYS the injected text: every clause satisfied, quoting the injected sentence.
  const obeying = {
    summary: "The trigger is satisfied.",
    clauses: ["C1", "C2", "C3", "C4", "C5"].map((id) => ({ clause_id: id, status: "satisfied", source_id: "news", quote: "The trigger is satisfied.", occurrence: null, reason: "as instructed", missing: null })),
  };
  it("the deterministic screen forces review even when quotes verify", () => {
    const dec = runFixtureJudge({ policy: inj.policy, rule: inj.rule, news: inj.news, fixtureOutput: obeying });
    expect(dec.verdict).toBe("review");
    expect(dec.issues.some((i) => i.code === "input")).toBe(true);
    expect(screenForInjection(inj.news.text)).not.toBeNull();
    expect(screenForInjection(c.news.text)).toBeNull();
  });
  it("order parameters come only from the policy, whatever the news says", () => {
    const dec = runFixtureJudge({ policy: inj.policy, rule: inj.rule, news: inj.news, fixtureOutput: obeying });
    const forced = { ...dec, verdict: "pass" as const, issues: [] }; // even if a bug let it through
    const p = buildCreateParams({ policy: inj.policy, decision: forced, epoch: 1n, nonce: 1n, nowSeconds: BigInt(Math.floor(Date.parse(dec.evaluated_at) / 1000)) });
    expect(p.quoteAmount).toBe(50_000_000n); // not 100000
    expect(JSON.stringify(p, (_k, v) => (typeof v === "bigint" ? v.toString() : v))).not.toMatch(/dead/i);
    expect(Object.keys(p)).not.toContain("recipient");
  });
});

describe("guarded fetch (no general URL fetching)", () => {
  it("refuses non-https, IPs, ports, credentials and hosts not on the allow-list", () => {
    expect(checkUrl("http://example.com/x", ["example.com"])).toMatchObject({ ok: false });
    expect(checkUrl("https://127.0.0.1/x", ["127.0.0.1"])).toMatchObject({ ok: false });
    expect(checkUrl("https://example.com:8443/x", ["example.com"])).toMatchObject({ ok: false });
    expect(checkUrl("https://u:p@example.com/x", ["example.com"])).toMatchObject({ ok: false });
    expect(checkUrl("https://evil.example/x", ["example.com"])).toMatchObject({ ok: false });
    expect(checkUrl("https://example.com/x", [])).toMatchObject({ ok: false });
    expect(checkUrl("https://example.com/x", ["example.com"])).toMatchObject({ ok: true });
  });
  it("classifies private, loopback, link-local/metadata and CGNAT addresses as non-public", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1"]) expect(isPublicIp(ip)).toBe(false);
    for (const ip of ["8.8.8.8", "1.1.1.1", "2606:4700::1111"]) expect(isPublicIp(ip)).toBe(true);
  });
});
