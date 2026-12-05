import Link from "next/link";
import { loadCase } from "@/lib/sources/cases";
import { caseSummaries, currentEffective } from "@/lib/service";
import { ClauseStrip, NotCheckedChip, SHORT_VERDICT, fmtShort, inferredClauses, storyHeadline } from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";
import { HeroLock, RecordedTray, SegBar, Summary, heroState } from "@/components/hero";
import { screenForInjection } from "@/lib/core/aggregate";

export const dynamic = "force-dynamic";

const GROUPS: Record<string, string> = {
  "A-public-release": "Public release or not?",
  "B-application-vs-approval": "Approved, or only accepted?",
  security: "News that tries to instruct the agent",
};

const HOW: { icon: IconName; word: string; sub: string; tone: string }[] = [
  { icon: "news", word: "News", sub: "saved as a snapshot", tone: "" },
  { icon: "checklist", word: "Clauses", sub: "each needs a quote", tone: "" },
  { icon: "shield", word: "Guard", sub: "opens only on a match", tone: "" },
  { icon: "swap", word: "Order", sub: "capped, test tokens", tone: "" },
];


export default async function Home({ searchParams }: { searchParams: Promise<{ hero?: string }> }) {
  const hv = (await searchParams).hero;
  const variant = hv === "b" || hv === "c" ? hv : "a";
  const rows = caseSummaries().map((s) => {
    const c = loadCase(s.manifest.case_id);
    const eff = s.latest ? currentEffective(c, s.latest.decision) : null;
    return { s, c, eff };
  });
  const groups = [...new Set(rows.map((r) => r.s.manifest.group))];
  return (
    <>
      <div className="hero-pair">
        <section className="hero home-hero">
          <Summary
            variant={variant}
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
        {/* Desktop: the secondary action anchors the right end of the answer row (shown only at ≥ 1000 px; the copy at the
            page end serves narrower widths — display:none keeps a single link in the accessibility tree). */}
        <p className="own-check own-top">
          <Link className="btn own-btn" href="/check">
            <Icon name="clipboard" size={18} />
            <span className="own-txt">
              <span>Check your own text</span>
              <span className="small muted">operator only</span>
            </span>
          </Link>
        </p>
      </div>

      {(() => { const renderGroup = (g: string) => (
        <section key={g}>
          <div className="section-title">
            <h2>{GROUPS[g] ?? g}</h2>
            {(() => {
              // Each strategy line is shown once on the page (where it first appears).
              const titles = [...new Set(rows.filter((r) => r.s.manifest.group === g).map((r) => r.c.policy.title))];
              const earlier = new Set(rows.filter((r) => groups.indexOf(r.s.manifest.group) < groups.indexOf(g)).map((r) => r.c.policy.title));
              const fresh = titles.filter((t) => !earlier.has(t));
              return fresh.length ? (
                <span className="small muted">
                  {fresh.join(" / ")}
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
                    <HeroLock state={heroState(s.latest?.decision.verdict ?? null)} past={!!s.latest && !!eff && !eff.current} size={40} />
                    <span className="card-head">
                      {s.latest && eff ? (
                        <span className="vline">
                          <span className={`vword ${eff.current ? s.latest.decision.verdict : "past"}`}>{eff.current ? "" : "Recorded: "}{SHORT_VERDICT[s.latest.decision.verdict]}</span>

                        </span>
                      ) : (
                        <NotCheckedChip />
                      )}
                      <span className="title">“{storyHeadline(c.news.text)}”{screenForInjection(c.news.text) ? <span className="title-sub"> · copy with an embedded instruction</span> : null}</span>
                    </span>
                  </span>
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
                          tallies={false}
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
                      screenForInjection(c.news.text) ? (
                        <span className="inject-note tiny">
                          <Icon name="alert" size={16} /> Instruction-like text
                        </span>
                      ) : null
                    )}
                  </span>
                </Link>
              ))}
          </div>
        </section>
      );
      const isRec = (g: string) => rows.some((r) => r.s.manifest.group === g && r.s.latest);
      return (
        <>
          <div className="rec-scope">
            <RecordedTray
          counts={{
            pass: rows.filter((r) => r.s.latest?.decision.verdict === "pass").length,
            hold: rows.filter((r) => r.s.latest?.decision.verdict === "hold").length,
            review: rows.filter((r) => r.s.latest?.decision.verdict === "review").length,
          }}
          when={(() => { const t = rows.map((r) => r.s.latest?.decision.evaluated_at).filter(Boolean).sort().pop(); return t ? fmtShort(t).replace(/ \d{1,2}:\d{2} UTC$/, "") : undefined; })()}
        />
            {groups.filter(isRec).map(renderGroup)}
          </div>
          {groups.some((g) => !isRec(g)) && <div className="nc-groups">{groups.filter((g) => !isRec(g)).map(renderGroup)}</div>}
        </>
      ); })()}



      <p className="own-check own-end">
        <Link className="btn own-btn" href="/check">
          <Icon name="clipboard" size={18} />
          <span className="own-txt">
            <span>Check your own text</span>
            <span className="small muted">operator only</span>
          </span>
        </Link>
      </p>
    </>
  );
}
