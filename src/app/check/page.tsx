"use client";

import { useState } from "react";
import type { Decision } from "@/lib/core/types";
import { operatorPost, useOperator } from "@/components/OperatorBox";
import { ClauseChip, ModePills, StatusIcon, VERDICT_LABEL, fmtTime } from "@/components/ui";
import { HeroLock } from "@/components/hero";
import { Icon } from "@/components/icons";

const STRATEGIES = [
  { id: "strat-nimbus-aster2", label: "Aster 2 publicly available (synthetic)" },
  { id: "strat-nma-velorin", label: "NMA approves Velorin, adult migraine (synthetic)" },
];

export default function CheckPage() {
  const op = useOperator();
  const [policyId, setPolicyId] = useState(STRATEGIES[0]!.id);
  const [ruleText, setRuleText] = useState("");
  const [newsText, setNewsText] = useState("");
  const [publisher, setPublisher] = useState("");
  const [publishedAt, setPublishedAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<{ decision: Decision; policy: any } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr(null);
    setRes(null);
    try {
      const r = await operatorPost("/api/check", { policyId, ruleText, newsText, publisher, publishedAt });
      setRes({ decision: r.decision, policy: r.policy });
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  const d = res?.decision;
  return (
    <div className="stack check-page" style={{ padding: "22px 0 30px" }}>
      <a href="/" className="small backlink">
        <Icon name="arrow-right" size={18} className="flip" />
        <span>Scenarios</span>
      </a>
      <h1>Check your own text</h1>
      <ol className="howflow gate" aria-label="Steps">
        {[
          { icon: "login" as const, word: "Sign in", on: !op },
          { icon: "clipboard" as const, word: "Paste", on: op },
          { icon: "search" as const, word: "Check", on: false },
        ].map((st, i, arr) => (
          <li key={st.word}>
            <span className={`howicon${st.on ? " brand now" : " later"}`} aria-current={st.on ? "step" : undefined}>
              <Icon name={st.icon} size={24} />
            </span>
            <b className={st.on ? undefined : "later-w"}>{st.word}</b>
            {i < arr.length - 1 && <span className="howarrow" aria-hidden="true" />}
          </li>
        ))}
      </ol>
      {!op && (
        <div className="gatecard">
          <p>Paid AI check: operator only.</p>
          <button type="button" className="btn primary" onClick={() => window.dispatchEvent(new Event("cg-open-signin"))}>
            <Icon name="login" size={18} /> Operator sign-in
          </button>
          <p className="small muted">Snapshot check · never orders.</p>
        </div>
      )}
      {op && <ModePills source="Your pasted text (saved snapshot)" judge="Live AI model" exec="No order from this page" />}
      {op && (
      <form onSubmit={submit} className="card stack">
        <label>
          Approved strategy
          <select value={policyId} onChange={(e) => setPolicyId(e.target.value)}>
            {STRATEGIES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Market rule (full text)
          <textarea value={ruleText} onChange={(e) => setRuleText(e.target.value)} maxLength={20000} required />
        </label>
        <label>
          News (full text)
          <textarea value={newsText} onChange={(e) => setNewsText(e.target.value)} maxLength={20000} required />
        </label>
        <div className="row" style={{ alignItems: "start" }}>
          <label style={{ flex: "1 1 220px" }}>
            Publisher (as you know it)
            <input type="text" value={publisher} onChange={(e) => setPublisher(e.target.value)} maxLength={120} />
          </label>
          <label style={{ flex: "1 1 220px" }}>
            Published at (optional)
            <input type="text" value={publishedAt} onChange={(e) => setPublishedAt(e.target.value)} maxLength={40} aria-describedby="pub-hint" />
            <span id="pub-hint" className="tiny muted" style={{ fontWeight: 400 }}>UTC, like 2026-12-03T14:00Z</span>
          </label>
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <div>
            <button className="btn primary" type="submit" disabled={!op || busy || !ruleText.trim() || !newsText.trim()}>
              {busy ? "Checking…" : "Run AI check (live model)"}
            </button>
          </div>
          {!op ? (
            <p className="small muted">Needs operator sign‑in (above).</p>
          ) : !ruleText.trim() || !newsText.trim() ? (
            <p className="small muted">Paste both texts to enable the check.</p>
          ) : null}
        </div>
      </form>
      )}
      {err && (
        <p className="alert bad" role="alert">
          {err}
        </p>
      )}
      {d && (
        <section className="stack" aria-live="polite">
          <ModePills source="Saved source snapshot (pasted)" judge={`Live AI · ${d.model}`} exec="No execution" />
          <div className={`verdict ${d.verdict}`}>
            <StatusIcon kind={d.verdict} size={48} />
            <div>
              <div className="label">{VERDICT_LABEL[d.verdict]}</div>
              <p className="why">{d.summary}</p>
              <p className="tiny muted">Checked {fmtTime(d.evaluated_at)} · not a prediction of the market outcome</p>
            </div>
          </div>
          <ul className="clauses">
            {res!.policy.clauses.map((pc: any) => {
              const c = d.clauses.find((x) => x.clause_id === pc.id);
              return (
                <li key={pc.id} className={`clause ${c?.status ?? ""}`}>
                  <div className="cl-sum">
                    {c && <ClauseChip status={c.status} kind={pc.kind} />}
                    <span className="cl-id">{pc.id}</span>
                    <span className="cl-title">{pc.text}</span>
                  </div>
                  <div className="cl-body">
                    {c ? (
                      <>
                        {c.quote ? (
                          <p className="small">
                            <q>{c.quote}</q> <span className="srcref">({c.source_id}{c.quote_span ? ", verified" : ", NOT found"})</span>
                          </p>
                        ) : (
                          <p className="small muted">No quote — {c.missing}</p>
                        )}
                        <p className="small muted">{c.reason}</p>
                      </>
                    ) : (
                      <p className="small muted">No answer.</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {d.issues.length > 0 && <p className="alert warn">Checks: {d.issues.map((i) => i.detail).join("; ")}</p>}
        </section>
      )}
      {!res && (
        <aside className="how-art" aria-label="How a check works">
          <p className="how-art-h">How a check works</p>
          <ol>
            <li><span className="ha-ico"><Icon name="news" size={28} /></span><span>Your text is saved as a snapshot</span></li>
            <li><span className="ha-ico"><Icon name="checklist" size={28} /></span><span>Each clause needs a quote from it</span></li>
            <li><span className="ha-ico"><HeroLock state="none" size={40} /></span><span>A verdict per clause — this page never orders</span></li>
          </ol>
        </aside>
      )}
    </div>
  );
}
