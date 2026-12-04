import Link from "next/link";
import { loadCase } from "@/lib/sources/cases";
import { caseSummaries, currentEffective } from "@/lib/service";
import { ClauseStrip, NotCheckedChip, SHORT_VERDICT, inferredClauses, storyHeadline } from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";
import { HeroLock, HeroTrio, SegBar, heroState } from "@/components/hero";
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
  { icon: "shield", word: "Guard", sub: "opens only on a match", tone: "" },
  { icon: "swap", word: "Order", sub: "capped, test tokens", tone: "" },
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
      <section className="hero home-hero">
        <h1>Check the clause. Guard the order.</h1>
        <p className="answerstrip" aria-label="What is on this page">
          <span><Icon name="history" size={18} /> <b>{rows.filter((r) => r.s.latest && r.eff && !r.eff.current).length}</b> recorded</span>
          <span><Icon name="live" size={18} /> <b>{rows.filter((r) => r.eff?.current).length}</b> live</span>
          <span><Icon name="circle" size={18} /> <b>{rows.filter((r) => !r.s.latest).length}</b> not checked</span>
        </p>
        <HeroTrio size={32} />
        <p className="small muted">
          <Icon name="info" size={14} /> Reads saved text only: not proof the news is true
        </p>
      </section>

      {groups.map((g) => (
        <section key={g}>
          <div className="section-title">
            <h2>{GROUPS[g] ?? g}</h2>
            <span className="small muted">
              <Icon name="trigger" size={14} /> {[...new Set(rows.filter((r) => r.s.manifest.group === g).map((r) => r.c.policy.title))].join(" / ")}
            </span>
          </div>
          <div className={`cases${rows.filter((r) => r.s.manifest.group === g).length === 1 ? " single" : ""}`}>
            {rows
              .filter((r) => r.s.manifest.group === g)
              .map(({ s, c, eff }) => (
                <Link key={s.manifest.case_id} href={`/case/${s.manifest.case_id}`} className="casecard">
                  <span className="card-top">
                    <HeroLock state={heroState(s.latest?.decision.verdict ?? null)} past={!!s.latest && !!eff && !eff.current} size={56} />
                    <span className="card-head">
                      {s.latest && eff ? (
                        <span className="vline">
                          <span className={`vword ${eff.current ? s.latest.decision.verdict : "past"}`}>{SHORT_VERDICT[s.latest.decision.verdict]}</span>
                          {!eff.current && <span className="tag">Recorded</span>}
                        </span>
                      ) : (
                        <NotCheckedChip />
                      )}
                      <span className="title">{storyHeadline(c.news.text)}</span>
                    </span>
                  </span>
                  {screenForInjection(c.news.text) && (
                    <span className="inject-note tiny">
                      <Icon name="alert" size={16} /> Instruction-like text inside: screened as data
                    </span>
                  )}
                  <span className="sr-only">Open the evidence</span>
                  <span className="card-foot">
                    {s.latest && eff ? (
                      <>
                        <SegBar
                          clauses={s.latest.decision.clauses.filter((x) => x.required)}
                          inferred={inferredClauses(s.latest.decision.clauses, Object.fromEntries(c.policy.clauses.map((x) => [x.id, x.kind])), c.news.published_at)}
                          past={!eff.current}
                          width="100%"
                        />
                        <span className="sr-only">
                          <ClauseStrip
                            clauses={s.latest.decision.clauses.filter((x) => x.required)}
                            past={!eff.current}
                            inferred={inferredClauses(s.latest.decision.clauses, Object.fromEntries(c.policy.clauses.map((x) => [x.id, x.kind])), c.news.published_at)}
                            cells={false}
                            short
                          />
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

      <section className="howsec" aria-label="How it works">
        <ol className="howflow" aria-label="How it works">
            {HOW.map((h, i) => (
              <li key={h.word}>
                <span className={`howicon ${h.tone}`}>
                  <Icon name={h.icon} size={24} />
                </span>
                <b>{h.word}</b>
                {i < HOW.length - 1 && <span className="howarrow" aria-hidden="true" />}
              </li>
            ))}
          </ol>
      </section>

      <section className="card stack" style={{ marginBottom: 24 }}>
        <h2>Check your own text</h2>
        <p className="small muted">Your own rule and news, checked as a fixed snapshot (operator only).</p>
        <div>
          <Link className="btn" href="/check">
            <Icon name="key" size={18} /> Paste rule and news (operator)
          </Link>
        </div>
      </section>
    </>
  );
}
