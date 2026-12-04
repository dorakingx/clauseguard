import Link from "next/link";
import { loadCase } from "@/lib/sources/cases";
import { caseSummaries, currentEffective } from "@/lib/service";
import { ClauseStrip, NotCheckedChip, VerdictChip, fmtShort, inferredClauses, pastName, storyHeadline } from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";
import { ClauseCell, Guard, guardState } from "@/components/visual";
import { screenForInjection } from "@/lib/core/aggregate";

export const dynamic = "force-dynamic";

const GROUPS: Record<string, string> = {
  "A-public-release": "Public release or not?",
  "B-application-vs-approval": "Approved or only accepted for review?",
  security: "News that tries to instruct the agent",
};

const HOW: { icon: IconName; word: string; sub: string; tone: string }[] = [
  { icon: "news", word: "News", sub: "saved as a snapshot", tone: "" },
  { icon: "checklist", word: "Clauses", sub: "each needs a quote", tone: "" },
  { icon: "gate-open", word: "Guard", sub: "opens only on a match", tone: "pass" },
  { icon: "order", word: "Order", sub: "capped, test tokens", tone: "" },
];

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
        <p className="lead">An agent trades only when the news matches every clause you approved.</p>
        <ol className="howflow" aria-label="How it works">
          {HOW.map((h, i) => (
            <li key={h.word}>
              <span className={`howicon ${h.tone}`}>
                <Icon name={h.icon} size={28} />
              </span>
              <b>{h.word}</b>
              <span className="small muted">{h.sub}</span>
              {i < HOW.length - 1 && <span className="howarrow" aria-hidden="true" />}
            </li>
          ))}
        </ol>
        <p className="small muted">
          <Icon name="info" size={16} /> Saved text only · not proof the news is true · synthetic examples
        </p>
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
                  <span className="card-top">
                    <Guard g={guardState(s.latest?.decision.verdict ?? null, !!eff?.current, eff && !eff.current ? pastName(s.latest!.origin, eff.stale_reasons) : null)} size={48} />
                    <span className="card-head">
                      {s.latest && eff ? (
                        <VerdictChip verdict={s.latest.decision.verdict} stale={!eff.current} past={eff.current ? "Stale" : pastName(s.latest.origin, eff.stale_reasons)} plain />
                      ) : (
                        <NotCheckedChip />
                      )}
                      <span className="tiny muted">
                        <Icon name="news" size={14} /> {c.news.publisher.replace(" (synthetic)", "")}
                      </span>
                    </span>
                  </span>
                  <span className="title">{storyHeadline(c.news.text)}</span>
                  {screenForInjection(c.news.text) && (
                    <span className="inject-note tiny">
                      <Icon name="alert" size={16} /> Instruction-like text inside: screened as data
                    </span>
                  )}
                  <span className="sr-only">Open the evidence</span>
                  <span className="card-foot">
                    {s.latest && eff ? (
                      <>
                        <span className="cells-row">
                          {(() => {
                            const kinds = Object.fromEntries(c.policy.clauses.map((x) => [x.id, x.kind]));
                            const inf = inferredClauses(s.latest!.decision.clauses, kinds, c.news.published_at);
                            return s.latest!.decision.clauses
                              .filter((x) => x.required)
                              .map((x) => <ClauseCell key={x.clause_id} c={{ clause_id: x.clause_id, kind: kinds[x.clause_id] ?? "", status: x.status, inferred: inf.includes(x.clause_id) }} past={!eff.current} size={30} caption />);
                          })()}
                        </span>
                        <span className="card-count">
                          <ClauseStrip
                            clauses={s.latest.decision.clauses.filter((x) => x.required)}
                            past={!eff.current}
                            inferred={inferredClauses(s.latest.decision.clauses, Object.fromEntries(c.policy.clauses.map((x) => [x.id, x.kind])), c.news.published_at)}
                            cells={false}
                          />
                        </span>
                        <span className="tiny muted">
                          <Icon name={s.latest.origin === "replay" ? "replay" : "clock"} size={14} /> {s.latest.origin === "replay" ? "Replay" : "Checked"}
                          {eff.current ? "" : ` · expired ${fmtShort(s.latest.decision.valid_until)}`}
                        </span>
                      </>
                    ) : (
                      <span className="tiny muted">No recorded result yet</span>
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
          <Link className="btn" href="/check">
            <Icon name="key" size={18} /> Paste rule and news (operator)
          </Link>
        </div>
      </section>
    </>
  );
}
