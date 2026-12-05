import { existsSync } from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { policyHash, marketIdBytes32 } from "@/lib/core/policy";
import { screenForInjection } from "@/lib/core/aggregate";
import { getDeployment } from "@/lib/chain/deployment";
import { getNetwork } from "@/lib/chain/network";
import { operatorEnabled } from "@/lib/http";
import { modelConfigured } from "@/lib/judge/gemini";
import { NETWORK, caseView, tryLedger } from "@/lib/service";
import { ROOT, listCases } from "@/lib/sources/cases";
import { getOrder } from "@/lib/store/decisions";
import { CaseScreen, type CaseScreenData } from "@/components/CaseScreen";

export const dynamic = "force-dynamic";

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!listCases().some((c) => c.case_id === id)) notFound();
  const v = caseView(id);
  const { c } = v;
  const net = getNetwork(NETWORK);
  const dep = getDeployment(net.name);
  const led = dep ? await tryLedger(net.name) : ({ ok: false, error: `no contracts deployed on ${net.name}` } as const);

  // Rule texts keyed by hash, so each decision is shown against the exact text it used.
  const ruleTexts: Record<string, string> = { [c.rule.hashes.text_sha256]: c.rule.text };
  if (v.ruleCurrent.ok) ruleTexts[v.ruleCurrent.text_sha256] = v.ruleCurrent.text;

  const currentRuleHash = v.ruleCurrent.ok ? v.ruleCurrent.text_sha256 : null;
  const active =
    led.ok &&
    led.ledger.policy.strategyHash === policyHash(c.policy) &&
    led.ledger.policy.marketId === marketIdBytes32(c.policy) &&
    currentRuleHash !== null &&
    led.ledger.policy.ruleHash === currentRuleHash;

  const data: CaseScreenData = {
    caseId: id,
    synthetic: c.manifest.synthetic,
    syntheticNote: c.manifest.synthetic_note ?? null,
    policy: c.policy,
    news: { text: c.news.text, publisher: c.news.publisher, published_at: c.news.published_at, published_at_basis: c.news.published_at_basis, source: c.news.source, sha: c.news.hashes.text_sha256, injection: screenForInjection(c.news.text), snapshotAt: c.manifest.evaluation_time },
    rule: { title: c.rule.title, source: c.rule.source, v1sha: c.rule.hashes.text_sha256, current: v.ruleCurrent.ok ? { sha: v.ruleCurrent.text_sha256, revised: v.ruleCurrent.revised } : null, error: v.ruleCurrent.ok ? null : v.ruleCurrent.error },
    ruleTexts,
    decisions: v.decisions.map((d) => ({ decision: d.decision, origin: d.origin, effective: d.effective })),
    orders: Object.fromEntries(v.decisions.map((d) => [d.decision.decision_id, getOrder(d.decision.decision_id)]).filter(([, o]) => o)),
    ledger: led.ok ? led.ledger : null,
    ledgerError: led.ok ? null : led.error,
    network: { name: net.name, chainId: net.chainId, executionMode: net.executionMode, bookUrl: dep ? net.addressUrl(dep.book) ?? null : null, book: dep?.book ?? null },
    strategyActive: active,
    operatorEnabled: operatorEnabled(),
    modelConfigured: modelConfigured(),
    fixtureAvailable: existsSync(path.join(ROOT, "scenarios", "fixtures", `${id}.json`)),
  };
  return <CaseScreen data={JSON.parse(JSON.stringify(data))} />;
}
