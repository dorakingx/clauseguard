import Link from "next/link";
import { loadCase } from "@/lib/sources/cases";
import { caseSummaries, currentEffective } from "@/lib/service";
import { ClauseStrip, NotCheckedChip, VerdictChip, chainName, fmtHm, inferredClauses, pastName, storyHeadline } from "@/components/ui";
import { getNetwork } from "@/lib/chain/network";
import { NETWORK } from "@/lib/service";

export const dynamic = "force-dynamic";

const GROUPS: Record<string, string> = {
  "A-public-release": "Public release or not?",
  "B-application-vs-approval": "Approved or only accepted for review?",
  security: "News that tries to instruct the agent",
};

export default function Home() {
  const rows = caseSummaries().map((s) => {
    const c = loadCase(s.manifest.case_id);
    const eff = s.latest ? currentEffective(c, s.latest.decision) : null;
    return { s, c, eff };
  });
  const groups = [...new Set(rows.map((r) => r.s.manifest.group))];
  return (
    <>
      <section className="hero">
        <h1>Check the clause. Guard the order.</h1>
        <p className="lead">
          ClauseGuard checks whether a news story matches a trading trigger you already approved, shows the exact sentences as evidence, and only then lets
          an agent place an order inside limits you set on-chain.
        </p>
        <div className="flow" role="list" aria-label="How it works">
          <div className="step" role="listitem">
            <FlowIcon n={1} />
            <div>
              <b>You approve the trigger</b>
              <span className="small muted">Clauses, sources, budget, price and time limits.</span>
            </div>
          </div>
          <div className="step" role="listitem">
            <FlowIcon n={2} />
            <div>
              <b>AI matches clause ↔ quote</b>
              <span className="small muted">Every quote is checked against the saved text by code.</span>
            </div>
          </div>
          <div className="step" role="listitem">
            <FlowIcon n={3} />
            <div>
              <b>Only a match can order</b>
              <span className="small muted">
                Capped, fully funded test-token order. Built for Hedera testnet; this server: {chainName(getNetwork(NETWORK).chainId)}.
              </span>
            </div>
          </div>
        </div>
      </section>

      {groups.map((g) => (
        <section key={g}>
          <div className="section-title">
            <h2>{GROUPS[g] ?? g}</h2>
            <span className="small muted">Strategy: {[...new Set(rows.filter((r) => r.s.manifest.group === g).map((r) => r.c.policy.title))].join(" / ")}</span>
          </div>
          <div className="cases">
            {rows
              .filter((r) => r.s.manifest.group === g)
              .map(({ s, c, eff }) => (
                <Link key={s.manifest.case_id} href={`/case/${s.manifest.case_id}`} className="casecard">
                  <span className="tiny muted">{c.news.publisher}</span>
                  <span className="title">{storyHeadline(c.news.text)}</span>
                  <span className="sr-only">Open the evidence</span>
                  <span className="card-foot">
                    {s.latest && eff ? (
                      <>
                        <VerdictChip verdict={s.latest.decision.verdict} stale={!eff.current} past={eff.current ? "Stale" : pastName(s.latest.origin, eff.stale_reasons)} />
                        <ClauseStrip
                          clauses={s.latest.decision.clauses.filter((x) => x.required)}
                          past={!eff.current}
                          inferred={inferredClauses(s.latest.decision.clauses, Object.fromEntries(c.policy.clauses.map((x) => [x.id, x.kind])), c.news.published_at)}
                        />
                        <span className="tiny muted">
                          {s.latest.origin === "replay" ? "Replay" : "Checked"} · {fmtHm(s.latest.decision.evaluated_at)}
                        </span>
                      </>
                    ) : (
                      <>
                        <NotCheckedChip />
                        <span className="tiny muted">No recorded result for this scenario yet</span>
                      </>
                    )}
                  </span>
                </Link>
              ))}
          </div>
        </section>
      ))}

      <section className="card stack" style={{ marginBottom: 24 }}>
        <h2>Check your own text</h2>
        <p className="small muted">
          Paste a market rule and a news article and pick one of the approved strategies. Pasted text is kept as a fixed snapshot; later edits of the original
          page are not detected. Running the AI needs operator sign-in.
        </p>
        <div>
          <Link className="btn primary" href="/check">
            Paste rule and news
          </Link>
        </div>
      </section>
    </>
  );
}

function FlowIcon({ n }: { n: 1 | 2 | 3 }) {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="10" fill="var(--surface-2)" stroke="var(--line)" />
      {n === 1 && <path d="M12 21l5 5 11-12" fill="none" stroke="var(--navy)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
      {n === 2 && (
        <>
          <rect x="9" y="11" width="9" height="18" rx="2" fill="none" stroke="var(--navy)" strokeWidth="2.2" />
          <rect x="22" y="11" width="9" height="18" rx="2" fill="none" stroke="var(--teal)" strokeWidth="2.2" />
          <path d="M14 16h12M14 22h12" stroke="var(--amber)" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {n === 3 && (
        <>
          <path d="M20 8l9 3.5v7c0 6-4 10-9 12-5-2-9-6-9-12v-7z" fill="none" stroke="var(--navy)" strokeWidth="2.2" />
          <path d="M16 20h8M20 16v8" stroke="var(--teal)" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
