import Link from "next/link";
import { loadCase } from "@/lib/sources/cases";
import { caseSummaries, currentEffective } from "@/lib/service";
import { ClauseStrip, NotCheckedChip, SHORT_VERDICT, fmtShort, inferredClauses, storyHeadline } from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";
import { HeroLock, SegBar, Summary, heroState } from "@/components/hero";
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
        <Summary
          counts={{
            pass: rows.filter((r) => r.s.latest?.decision.verdict === "pass").length,
            hold: rows.filter((r) => r.s.latest?.decision.verdict === "hold").length,
            review: rows.filter((r) => r.s.latest?.decision.verdict === "review").length,
            none: rows.filter((r) => !r.s.latest).length,
          }}
          live={rows.filter((r) => r.eff?.current).length}
          when={(() => { const t = rows.map((r) => r.s.latest?.decision.evaluated_at).filter(Boolean).sort().pop(); return t ? fmtShort(t).replace(/ \d{1,2}:\d{2} UTC$/, "") : undefined; })()}
        />
      </section>

      {groups.map((g) => (
        <section key={g}>
          <div className="section-title">
            <h2>{GROUPS[g] ?? g}</h2>
            {rows.filter((r) => r.s.manifest.group === g).every((r) => r.s.latest && r.eff && !r.eff.current) && (
              <span className="chip rec-tag">
                <Icon name="clock" size={14} /> Recorded {fmtShort(rows.find((r) => r.s.manifest.group === g)?.s.latest?.decision.evaluated_at ?? "").replace(/ \d{1,2}:\d{2} UTC$/, "")}
              </span>
            )}
            {(() => {
              // Each strategy line is shown once on the page (where it first appears).
              const titles = [...new Set(rows.filter((r) => r.s.manifest.group === g).map((r) => r.c.policy.title))];
              const earlier = new Set(rows.filter((r) => groups.indexOf(r.s.manifest.group) < groups.indexOf(g)).map((r) => r.c.policy.title));
              const fresh = titles.filter((t) => !earlier.has(t));
              return fresh.length ? (
                <span className="small muted">
                  <Icon name="trigger" size={14} /> {fresh.join(" / ")}
                </span>
              ) : null;
            })()}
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
                          <span className={`vword ${eff.current ? s.latest.decision.verdict : "past"}`}>{SHORT_VERDICT[s.latest.decision.verdict]}{eff.current ? "" : <span className="sr-only"> (recorded)</span>}</span>

                        </span>
                      ) : (
                        <NotCheckedChip />
                      )}
                      <span className="title">{storyHeadline(c.news.text)}</span>
                    </span>
                  </span>
                  {screenForInjection(c.news.text) && (
                    <span className="inject-note tiny">
                      <Icon name="alert" size={16} /> Pre-screened: instruction-like text
                    </span>
                  )}
                  <span className="sr-only">Open the evidence</span>
                  <span className="row-chev" aria-hidden="true" />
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



      <p className="own-check">
        <Link className="btn" href="/check">
          <Icon name="clipboard" size={18} /> Check your own text
        </Link>
        <span className="small muted">operator only</span>
      </p>
    </>
  );
}
