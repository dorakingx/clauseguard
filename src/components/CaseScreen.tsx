"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { EffectiveState } from "@/lib/core/decision";
import type { Decision, OrderRecord, StrategyPolicy, VerifiedClause } from "@/lib/core/types";
import type { Ledger } from "@/lib/chain/reads";
import { operatorPost, useOperator } from "./OperatorBox";
import { Icon, KIND_ICON, KIND_WORD } from "./icons";
import { BudgetBar, ClauseCell, Guard, ModeChip, PriceBar, guardState } from "./visual";
import { HeroLock, SegBar, heroState } from "./hero";
import { CLAUSE_LABEL, SHORT_VERDICT, fmtShort, ClauseChip, NotCheckedChip, ClauseStrip, EXEC_LABEL, ModePills, PastIcon, SOURCE_MODE_LABEL, StatusIcon, VERDICT_LABEL, chainName, clauseTitle, fmtHm, fmtTime, inferredClauses, judgeLabel, pastName, short, storyHeadline, units6 } from "./ui";

export interface CaseScreenData {
  caseId: string;
  synthetic: boolean;
  syntheticNote: string | null;
  policy: StrategyPolicy;
  news: { text: string; publisher: string; published_at: string | null; published_at_basis: string; source: string; sha: string; injection: string | null; snapshotAt?: string };
  rule: { title: string; source: string; v1sha: string; current: { sha: string; revised: boolean } | null; error: string | null };
  ruleTexts: Record<string, string>;
  decisions: { decision: Decision; origin: "local" | "replay"; effective: EffectiveState }[];
  orders: Record<string, (OrderRecord & { origin: "local" | "replay" }) | null>;
  ledger: Ledger | null;
  ledgerError: string | null;
  network: { name: string; chainId: number; executionMode: "none" | "local_simulation" | "hedera_testnet"; bookUrl: string | null; book: string | null };
  strategyActive: boolean;
  operatorEnabled: boolean;
  modelConfigured: boolean;
  fixtureAvailable: boolean;
}

type OrderUi = "none" | "held" | "review" | "stale" | "replay" | "ready" | "blocked" | "pending" | "unknown" | "reverted" | "open" | "open_expired" | "filled" | "cancelled" | "expired";

function orderUi(d: Decision | null, eff: EffectiveState | null, o: OrderRecord | null, nowS: number, origin: "local" | "replay" | null): OrderUi {
  if (o) {
    if (o.send_state === "blocked") return "blocked";
    if (o.send_state === "sending" || o.send_state === "pending") return "pending";
    if (o.send_state === "unknown") return "unknown";
    if (o.send_state === "reverted") return "reverted";
    if (o.chain_status === "Filled") return "filled";
    if (o.chain_status === "Cancelled") return "cancelled";
    if (o.chain_status === "Expired") return "expired";
    if (o.chain_status === "Open") return Number(o.params.expiry) <= nowS ? "open_expired" : "open";
  }
  if (!d || !eff) return "none";
  if (!eff.current) return "stale";
  if (d.verdict === "hold") return "held";
  if (d.verdict === "review") return "review";
  if (origin === "replay") return "replay";
  return "ready";
}

/** Orders only exist (or can exist) in these states; everything else collapses to one line. */
const ACTIVE_ORDER: OrderUi[] = ["ready", "blocked", "pending", "unknown", "reverted", "open", "open_expired", "filled", "cancelled", "expired"];

function verdictLine(d: Decision): string {
  const req = d.clauses.filter((c) => c.required);
  if (d.issues.length > 0) return d.summary;
  if (d.verdict === "hold") {
    const bad = req.filter((c) => c.status === "not_satisfied");
    return `${bad.length} of ${req.length} required clauses not met (${bad.map((c) => c.clause_id).join(", ")}). ${bad[0]?.reason ?? ""}`;
  }
  if (d.verdict === "review") {
    const unk = req.filter((c) => c.status === "unknown");
    return `${unk.length} of ${req.length} required clauses can't be confirmed (${unk.map((c) => c.clause_id).join(", ")}). Missing: ${unk[0]?.missing ?? unk[0]?.reason ?? ""}`;
  }
  return `All ${req.length} required clauses met. ${d.summary}`;
}

const STATE_TEXT: Record<OrderUi, { label: string; tone: "ok" | "warn" | "bad" | "info"; text: string }> = {
  none: { label: "No order", tone: "info", text: "Run a check first. No order can exist without a current Trigger matched decision." },
  held: { label: "Not placed — held by the trigger check", tone: "bad", text: "A required clause is not met, so nothing is sent to the chain." },
  review: { label: "Not placed — needs review", tone: "warn", text: "Something could not be confirmed from the documents. A person must look before any order." },
  stale: { label: "Not placed — needs a current match", tone: "info", text: "Only a current Trigger matched decision can lead to an order." },
  replay: { label: "Not placed — recorded replay", tone: "info", text: "This is a recorded decision shown for review. Orders are only placed from a fresh check." },
  ready: { label: "Ready", tone: "info", text: "Pre-execution checks run again right before sending." },
  blocked: { label: "Blocked", tone: "bad", text: "A pre-execution check or the contract refused this order. Nothing was spent." },
  pending: { label: "Pending", tone: "warn", text: "Sent; waiting for the receipt." },
  unknown: { label: "Unknown — reconcile", tone: "warn", text: "No receipt yet. Not treated as success or failure; reconcile with chain data before any retry." },
  reverted: { label: "Reverted", tone: "bad", text: "The transaction failed or was dropped; no order exists for this decision." },
  open: { label: "Open", tone: "ok", text: "Quote is reserved in the contract until the maker fills, the owner cancels, or it expires." },
  open_expired: { label: "Open — past expiry", tone: "warn", text: "Expired orders are not updated automatically: anyone can call expire to release the reservation." },
  filled: { label: "Filled", tone: "ok", text: "The maker delivered the base tokens to the owner and received the reserved quote, in one transaction." },
  cancelled: { label: "Cancelled", tone: "info", text: "The owner cancelled; the reservation went back to the free balance." },
  expired: { label: "Expired", tone: "info", text: "Marked expired; the reservation went back to the free balance." },
};

function Steps({ s }: { s: OrderUi }) {
  const names = ["Ready", "Checked & sent", "Open", s === "cancelled" ? "Cancelled" : s === "expired" ? "Expired" : "Filled"];
  const idx: Record<OrderUi, number> = { none: -1, held: -1, review: -1, stale: -1, replay: -1, ready: 0, blocked: 1, pending: 1, unknown: 1, reverted: 1, open: 2, open_expired: 2, filled: 3, cancelled: 3, expired: 3 };
  const i = idx[s];
  const bad = s === "blocked" || s === "reverted";
  const warn = s === "unknown" || s === "pending" || s === "open_expired";
  return (
    <ol className="steps" aria-label="Order progress">
      {names.map((n, k) => (
        <li key={n} className={k < i ? "done" : k === i ? (bad ? "bad" : warn ? "warn" : s === "filled" || s === "cancelled" || s === "expired" ? "done" : "now") : ""} aria-current={k === i ? "step" : undefined}>
          {k === i && bad ? (s === "blocked" ? "Blocked" : "Reverted") : k === i && s === "unknown" ? "Unknown" : n}
        </li>
      ))}
    </ol>
  );
}

function segments(text: string, clauses: VerifiedClause[], source: "rule" | "news") {
  const spans = clauses
    .filter((c) => c.source_id === source && c.quote_span)
    .map((c) => ({ ...c.quote_span!, id: c.clause_id }))
    .sort((a, b) => a.start - b.start);
  const out: { text: string; ids: string[] }[] = [];
  let pos = 0;
  for (const s of spans) {
    if (s.start < pos) {
      // overlapping quote: attach the id to the previous mark
      const last = out[out.length - 1];
      if (last && last.ids.length) last.ids.push(s.id);
      continue;
    }
    if (s.start > pos) out.push({ text: text.slice(pos, s.start), ids: [] });
    // Highlight only the quoted words: surrounding spaces stay outside the mark (no tinted stubs at line ends), and a
    // short final token is glued to the word before it (no lone "2." on its own line).
    const raw = text.slice(s.start, s.end);
    const lead = raw.length - raw.trimStart().length;
    const trail = raw.length - raw.trimEnd().length;
    let core = raw.trim();
    core = core.replace(/ (\S{1,3})$/, "\u00a0$1");
    if (lead) out.push({ text: raw.slice(0, lead), ids: [] });
    out.push({ text: core, ids: [s.id] });
    if (trail) out.push({ text: raw.slice(raw.length - trail), ids: [] });
    pos = s.end;
  }
  if (pos < text.length) out.push({ text: text.slice(pos), ids: [] });
  return out;
}

export function CaseScreen({ data }: { data: CaseScreenData }) {
  const router = useRouter();
  const op = useOperator();
  const [sel, setSel] = useState(0);
  const [tab, setTab] = useState<"news" | "rule">("news");
  const [active, setActive] = useState<string | null>(null);
  const [docsOpen, setDocsOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [nowS, setNowS] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const t = setInterval(() => setNowS(Math.floor(Date.now() / 1000)), 5000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => setSel(0), [data.decisions.length]);

  const cur = data.decisions[sel] ?? null;
  const d = cur?.decision ?? null;
  const eff = cur?.effective ?? null;
  const order = d ? data.orders[d.decision_id] ?? null : null;
  const ou = orderUi(d, eff, order, nowS, cur?.origin ?? null);
  const showOrderDetail = ACTIVE_ORDER.includes(ou);
  const otherChainOrder = !!order && !!data.ledger && order.chain_id !== data.ledger.chainId;
  const ruleText = d ? data.ruleTexts[d.rule.text_sha256] ?? null : data.ruleTexts[data.rule.v1sha] ?? "";
  const stale = !!eff && !eff.current;
  const past = eff && !eff.current ? pastName(cur?.origin ?? null, eff.stale_reasons) : null;
  const inferredIds = d ? inferredClauses(d.clauses, Object.fromEntries(data.policy.clauses.map((x) => [x.id, x.kind])), data.news.published_at) : [];
  const attention = d ? d.clauses.filter((c) => c.required && (c.status !== "satisfied" || inferredIds.includes(c.clause_id))) : [];
  const g = guardState(d?.verdict ?? null, !!eff?.current, past);
  const cells = data.policy.clauses
    .filter((pc) => pc.required)
    .map((pc) => {
      const c = d?.clauses.find((x) => x.clause_id === pc.id);
      return { clause_id: pc.id, kind: pc.kind, status: c?.status ?? null, inferred: inferredIds.includes(pc.id) };
    });

  const newsSegs = useMemo(() => segments(data.news.text, d?.clauses ?? [], "news"), [data.news.text, d]);
  const ruleSegs = useMemo(() => (ruleText ? segments(ruleText, d?.clauses ?? [], "rule") : []), [ruleText, d]);

  /** Evidence colour follows what the quote did: supports (met) / contradicts (not met) / unclear. */
  function markTone(ids: string[]): string {
    if (stale) return "m-past";
    const st = ids.map((id) => d?.clauses.find((x) => x.clause_id === id)?.status);
    return st.includes("not_satisfied") ? "m-bad" : st.every((x) => x === "satisfied") ? "m-ok" : "m-unk";
  }

  function jump(c: VerifiedClause) {
    if (!c.source_id || !c.quote_span) return;
    setTab(c.source_id);
    setDocsOpen(true);
    setActive(`${c.source_id}-${c.clause_id}`);
    setTimeout(() => document.getElementById(`mark-${c.source_id}-${c.clause_id}`)?.scrollIntoView({ block: "center" }), 30);
  }

  async function act(label: string, url: string, body: unknown) {
    if (busy) return;
    setBusy(label);
    setErr(null);
    setNote(null);
    try {
      const r = await operatorPost(url, body);
      const res = r.result;
      if (res && typeof res === "object" && "status" in res && res.status !== "success" && !String(res.status).startsWith("rule_")) {
        setErr(`${label}: ${res.status}${res.error ? ` — ${res.error}` : ""}`);
      } else if (res?.note) setNote(res.note);
      router.refresh();
    } catch (e: any) {
      setErr(`${label}: ${e.message}`);
    } finally {
      setBusy(null);
    }
  }

  const sourceLabel = data.synthetic ? SOURCE_MODE_LABEL.synthetic : SOURCE_MODE_LABEL.saved_snapshot;
  const execLabel = order ? `${EXEC_LABEL[order.execution_mode]}${order.origin === "replay" ? " (Replay)" : ""}` : `${EXEC_LABEL.none} for this decision`;
  const P = data.policy;
  const L = data.ledger;
  const cap = L ? BigInt(L.policy.totalCap) : BigInt(P.limits.total_cap);
  const headline = storyHeadline(data.news.text);
  const priceNow = Number(P.order.quote_amount) / Number(P.order.base_amount);
  const priceMax = Number(P.limits.max_price_num) / Number(P.limits.max_price_den);
  const canOp = op && data.operatorEnabled;

  return (
    <div>
      <section className="casehead">
        <a href="/" className="small backlink">
          <Icon name="arrow-right" size={18} className="flip" />
          <span>Scenarios</span>
        </a>
        <h1 className="newsline">
          <Icon name="news" size={20} />
          <span>
            <span className="sr-only">News headline: </span>“{headline}”{data.news.injection ? <span className="title-sub muted"> · embedded instruction</span> : null}
          </span>
        </h1>
        <div className="mchips" role="group" aria-label="Data and execution modes">
          {!data.synthetic && <ModeChip icon="flask" word="Saved snapshot" title={`Source: ${sourceLabel}`} />}
          {d && !(cur?.origin === "replay" && stale) && <ModeChip
            icon={cur?.origin === "replay" || d?.judge_mode === "recorded" ? "replay" : d?.judge_mode === "fixture" ? "rule" : d ? "live" : "circle"}
            word={!d ? "Not checked" : cur?.origin === "replay" || d.judge_mode === "recorded" ? "Replay" : d.judge_mode === "fixture" ? "Fixture" : "Live AI"}
            title={`Judge: ${judgeLabel(d?.judge_mode ?? "none", cur?.origin ?? null, d?.model)}`}
            tone={d && d.judge_mode === "live_ai" && cur?.origin !== "replay" ? "live" : undefined}
          />}
          {order && <ModeChip icon="chain" word={order.execution_mode === "hedera_testnet" ? "Hedera testnet" : "Local chain"} title={`Execution: ${execLabel}`} />}
        </div>
      </section>

      <div className="casegrid">
      <div className="herorow">
      {/* Verdict: one picture (the guard), one word, one line */}
      <section className="verdict-sec" aria-live="polite">
        <div className={`verdict hero ${d && eff ? (stale ? "stale" : d.verdict) : "none"}`}>
          <HeroLock state={heroState(d?.verdict ?? null)} past={stale} size={168} />
          {past && d && (
            <span className="eyebrow">
              <span className="nowrap"><Icon name="clock" size={14} /> {past === "Stale" ? "Stale · can't order" : eff && !eff.current && eff.stale_reasons.includes("decision expired") ? "Expired" : "Recorded"}</span>
              {past !== "Stale" && <span className="nowrap">{fmtShort(d.evaluated_at).replace(/ UTC$/, "")}–{fmtShort(d.valid_until).replace(/^\d{1,2} \w{3} /, "")}</span>}
            </span>
          )}
          {!d && (
            /* Replay framing like every other case (round 94, both critics): the snapshot time, not the source line the
               news card already shows. No window is claimed — there is no decision to have one. */
            <span className="eyebrow">
              <span className="nowrap"><Icon name="replay" size={14} /> Replay snapshot</span>
              {data.news.snapshotAt && <span className="nowrap">{fmtShort(data.news.snapshotAt)}</span>}
            </span>
          )}
          <div className="label">
            {!d || !eff
              ? "Not checked"
              : past === "Recorded"
                ? `Recorded: ${SHORT_VERDICT[d.verdict]}`
                : past === "Stale"
                  ? "Stale"
                  : VERDICT_LABEL[d.verdict]}
          </div>
          {d && eff ? (
            <>
              {past !== "Recorded" && (
              <p className="why">
                <Icon name="clock" size={16} />{" "}
                {past === "Stale"
                    ? `was ${SHORT_VERDICT[d.verdict]} · ${!eff.current ? eff.stale_reasons.join(", ") : ""} · re-run to use`
                    : `Valid ${Math.max(0, Math.round((Date.parse(d.valid_until) / 1000 - nowS) / 60))} more min`}
              </p>
              )}
              <SegBar clauses={d.clauses.filter((c) => c.required)} inferred={inferredIds} past={stale} width="100%" />
              <span className="sr-only">
                <ClauseStrip clauses={d.clauses.filter((c) => c.required)} past={stale} inferred={inferredIds} cells={false} />
              </span>
              <p className="limit">
                <Icon name="info" size={16} /> Not proof the news is true
              </p>
            </>
          ) : (
            <>
              {!data.modelConfigured && <p className="why muted">No AI key on this server.</p>}
              {data.news.injection && (
                <p className="inject-note">
                  <Icon name="alert" size={16} /> Instruction-like
                </p>
              )}
            </>
          )}
        </div>
        {canOp && (
          <div className="ops" style={{ marginTop: 10 }}>
            <button className="btn primary" disabled={!!busy || !data.modelConfigured} onClick={() => act("Live AI check", "/api/evaluate", { caseId: data.caseId, mode: "live" })}>
              {busy === "Live AI check" ? "Checking…" : d ? "Re-run Live AI check" : "Run Live AI check"}
            </button>
            {data.fixtureAvailable && (
              <button className="btn" disabled={!!busy} onClick={() => act("Fixture check", "/api/evaluate", { caseId: data.caseId, mode: "fixture" })}>
                Run deterministic fixture
              </button>
            )}
          </div>
        )}
        {err && (
          <p className="alert bad" role="alert" style={{ marginTop: 10 }}>
            {err}
          </p>
        )}
        {note && <p className="alert info" style={{ marginTop: 10 }}>{note}</p>}
      </section>

      {/* Order */}
      <section className={`card order${!showOrderDetail ? " one" : ""}`} aria-labelledby="order-h">
        <div className={`row order-head${!showOrderDetail ? " sr-only" : ""}`}>
          <h2 id="order-h">
            <Icon name="order" size={22} /> Order
          </h2>
          {showOrderDetail && <span className="pill state-pill">{STATE_TEXT[ou].label}</span>}
          {showOrderDetail && <span className="pill">Fully funded test-token limit order</span>}
          {data.ledger && !data.strategyActive && (
            <span className="chip review">
              <StatusIcon kind="unknown" size={16} />
              This strategy/rule version is not active on-chain
            </span>
          )}
        </div>
        {!showOrderDetail ? (
          <>
          {/* One order-row pattern for every case where nothing can be ordered */}
          <p className="noorder">
            <span className="pill state-pill quiet">Not placed</span>
            {(() => { const why = !d ? "" : stale ? (past === "Stale" ? "Result is stale" : "") : d.verdict === "hold" ? "Trigger not met" : d.verdict === "review" ? "Needs a person's review" : STATE_TEXT[ou].label; return why ? <span className="small muted">{why}</span> : null; })()}
            {L && <span className="small muted nowrap">Cap {units6(L.policy.totalCap)} cgUSD-T (test)</span>}
          </p>
          {(!d || d.verdict === "pass") && (
          <details className="fold orderline">
            <summary>
              <span className="ol-main">{d ? "Would have ordered" : "Would have ordered on a match"}</span>
            </summary>
            <div className="wallet example" role="group" aria-label="Example order: nothing pending">
              <span className="w-head">
                <span className="w-label">Max spend per order</span>
                <span className="stamp">Example · nothing pending</span>
              </span>
              <span className="w-main">
                {units6(P.order.quote_amount)} <span className="w-unit">{P.order.quote_symbol}</span>
              </span>
              <span className="w-row">
                <span>
                  <span className="w-label">Receive if filled</span>
                  <b>{units6(P.order.base_amount)}</b> <span className="w-unit">{P.order.base_symbol}</span>
                </span>
                <span>
                  <span className="w-label">Would void after</span>
                  <b>{Number(P.limits.max_ttl_seconds) / 60}</b> <span className="w-unit">min</span>
                </span>
              </span>
              <span className="w-label">Limit price · owner&apos;s cap</span>
              <span className="pv-price">
                <PriceBar price={priceNow} max={priceMax} label={`Limit ${priceNow.toFixed(3)}, cap ${priceMax.toFixed(2)}`} />
                <b>{priceNow.toFixed(3)}</b> <span className="w-unit">cap {priceMax.toFixed(2)}</span>
              </span>
            </div>
          </details>
          )}
          </>
        ) : (
          <>
        <div className="swap" role="img" aria-label={`Pay ${units6(P.order.quote_amount)} ${P.order.quote_symbol}, receive ${units6(P.order.base_amount)} ${P.order.base_symbol}`}>
          <div className="amount">
            <span className="tiny muted">You pay</span>
            <span className="v">
              {units6(P.order.quote_amount)} <span className="small">{P.order.quote_symbol}</span>
            </span>
          </div>
          <Icon name="arrow-right" size={28} />
          <div className="amount">
            <span className="tiny muted">You receive</span>
            <span className="v">
              {units6(P.order.base_amount)} <span className="small">{P.order.base_symbol}</span>
            </span>
          </div>
        </div>
        <div className="pricerow">
          <PriceBar price={priceNow} max={priceMax} label={`Price ${priceNow.toFixed(3)}, owner's max ${priceMax.toFixed(2)}`} />
          <span className="small">
            {priceNow.toFixed(3)} <span className="muted">≤ max {priceMax.toFixed(2)}</span>
          </span>
        </div>
        <p className="tiny muted">
          <Icon name="rule" size={16} /> Amounts, price and expiry come from the approved strategy, never from the AI.
        </p>
        <Steps s={ou} />
        <p className={`alert ${STATE_TEXT[ou].tone === "bad" ? "bad" : STATE_TEXT[ou].tone === "warn" ? "warn" : "info"}`}>{STATE_TEXT[ou].text}</p>
        {order?.blocked_reasons && ou === "blocked" && (
          <ul className="reasons">
            {order.blocked_reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        )}
        {order && (order.chain_status === "Open" || ou === "open_expired") && (
          <p className="small">
            Expires {fmtTime(new Date(Number(order.params.expiry) * 1000).toISOString())}
            {Number(order.params.expiry) > nowS ? ` (in ${Math.max(0, Math.round((Number(order.params.expiry) - nowS) / 60))} min)` : " (passed)"}
          </p>
        )}
          </>
        )}

        {canOp && order?.origin !== "replay" && (
          <div className="ops">
            {ou === "ready" && (
              <button
                className="btn primary"
                disabled={!!busy || !data.ledger}
                title={!data.strategyActive ? "This strategy or rule version is not the one active on-chain; the checks will block it." : undefined}
                onClick={() => act("Place order", "/api/orders", { decisionId: d!.decision_id, op: "place" })}
              >
                {busy === "Place order" ? "Checking and sending…" : "Place order"}
              </button>
            )}
            {(ou === "unknown" || ou === "pending") && (
              <button className="btn" disabled={!!busy} onClick={() => act("Reconcile", "/api/orders", { decisionId: d!.decision_id, op: "reconcile" })}>
                Reconcile with chain
              </button>
            )}
            {ou === "reverted" && (
              <button className="btn" disabled={!!busy} onClick={() => act("Retry", "/api/orders", { decisionId: d!.decision_id, op: "retry" })}>
                Retry (same order id)
              </button>
            )}
            {ou === "open" && (
              <button className="btn primary" disabled={!!busy} onClick={() => act("Fill", "/api/actions", { action: "fill", decisionId: d!.decision_id })}>
                Fill as demo maker
              </button>
            )}
            {(ou === "open" || ou === "open_expired") && (
              <button className="btn danger" disabled={!!busy} onClick={() => act("Cancel", "/api/actions", { action: "cancel", decisionId: d!.decision_id })}>
                Cancel (owner)
              </button>
            )}
            {ou === "open_expired" && (
              <button className="btn" disabled={!!busy} onClick={() => act("Expire", "/api/actions", { action: "expire", decisionId: d!.decision_id })}>
                Mark expired
              </button>
            )}
          </div>
        )}
        {busy && <p className="small muted">Working: {busy}…</p>}

        {/* Budget: shown open only while an order can exist; otherwise folded so chain state is not read as this decision's state. */}
        {/* A recorded order from another chain (e.g. the Hedera testnet run shown on a local-chain server) is not
            mixed with this server's live budget read: the order card above carries its own chain and tx links. */}
        {otherChainOrder && (
          <p className="tiny muted">Recorded on {chainName(order!.chain_id)}; this server reads {L ? chainName(L.chainId) : "no chain"}, so no live budget is shown for this order.</p>
        )}
        {!otherChainOrder && (showOrderDetail || (d?.verdict === "pass" && !stale)) && (
        <details className="budget fold" open={showOrderDetail || undefined}>
          <summary>
            {L ? (
              <>
                <BudgetBar spent={Number(L.spent)} reserved={Number(L.reserved)} cap={Number(L.policy.totalCap)} width={96} label={`${units6(L.spent)} of ${units6(L.policy.totalCap)} spent`} />
                <span className="budget-sum">Budget used by earlier test orders: {units6(L.spent)} / {units6(L.policy.totalCap)} cgUSD-T</span>
                <span className="tiny muted">live balance, read {fmtShort(L.read_at)}</span>
              </>
            ) : (
              "Budget"
            )}
          </summary>
          {L ? (
            <>
              <div className="budgetrow">
                <BudgetBar
                  spent={Number(L.spent)}
                  reserved={Number(L.reserved)}
                  cap={Number(L.policy.totalCap)}
                  width={260}
                  planned={showOrderDetail ? 0 : Number(P.order.quote_amount)}
                  label={`Spent ${units6(L.spent)}, reserved ${units6(L.reserved)} of a ${units6(L.policy.totalCap)} cap`}
                  capLabel={`budget ${units6(L.policy.totalCap)}`}
                />
              <div className="legend">
                <span>
                  <i style={{ background: "var(--navy)" }} />
                  Spent {units6(L.spent)}
                </span>
                <span>
                  <i style={{ background: "var(--amber)" }} />
                  Reserved {units6(L.reserved)}
                </span>
                <span>Free deposit {units6(L.free)}</span>
                <span>Cap {units6(L.policy.totalCap)} cgUSD-T</span>
                <span>{L.paused ? "Contract: paused" : "Contract: not paused"}</span>
              </div>
              </div>
              <p className="tiny muted">Spending stops at the cap even if more is deposited. This is the contract now, separate from the decision above.</p>
              <p className="tiny muted">
                Live chain read {fmtShort(L.read_at)} · {chainName(L.chainId)} ·{" "}
                {data.strategyActive ? "this strategy and rule version are active on-chain" : "this strategy/rule version is NOT the active one on-chain"}
              </p>
            </>
          ) : (
            <p className="alert warn">Chain state not available: {data.ledgerError}. Nothing is shown as zero.</p>
          )}
        </details>
        )}

        {canOp && L && (
          <details className="fold">
            <summary>Owner controls (demo: test keys held by this server)</summary>
            <div className="ops" style={{ marginTop: 10 }}>
              <button className="btn small" disabled={!!busy} onClick={() => act(L.paused ? "Resume" : "Pause", "/api/actions", { action: L.paused ? "unpause" : "pause" })}>
                {L.paused ? "Resume execution" : "Pause execution"}
              </button>
              <button className="btn small" disabled={!!busy || data.strategyActive} onClick={() => act("Approve on-chain", "/api/actions", { action: "activate", caseId: data.caseId })}>
                Approve this strategy + current rule on-chain
              </button>
              <button className="btn small" disabled={!!busy || BigInt(L.free) === 0n} onClick={() => act("Withdraw", "/api/actions", { action: "withdraw", amount: "all" })}>
                Withdraw free balance
              </button>
              {data.synthetic && (
                <button className="btn small" disabled={!!busy} onClick={() => act(data.rule.current?.revised ? "Reset rule" : "Rule update", "/api/actions", { action: data.rule.current?.revised ? "rule-reset" : "rule-update", caseId: data.caseId })}>
                  {data.rule.current?.revised ? "Restore original rule text" : "Simulate a rule revision (synthetic)"}
                </button>
              )}
            </div>
            <p className="tiny muted" style={{ marginTop: 6 }}>
              Approving bumps the on-chain policy epoch: open orders from older epochs can no longer be filled but can still be cancelled.
            </p>
          </details>
        )}

        {order && order.txs.length > 0 && (
          <details className="fold" open>
            <summary>Transactions ({order.txs.length})</summary>
            <ul className="txlist" style={{ marginTop: 8 }}>
              {order.txs.map((t) => (
                <li key={t.hash}>
                  <b>{t.action}</b> · {t.status} ·{" "}
                  {t.explorer_url ? (
                    <a href={t.explorer_url} target="_blank" rel="noreferrer">
                      {short(t.hash, 8)} on HashScan
                    </a>
                  ) : (
                    <code>{short(t.hash, 8)}</code>
                  )}{" "}
                  <span className="muted">· {fmtTime(t.at)}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
        {order?.balances?.before && order.balances.after && (
          <details className="fold">
            <summary>Balance changes (read from chain)</summary>
            <table className="kv" style={{ marginTop: 8 }}>
              <tbody>
                {Object.keys(order.balances.after)
                  .filter((k) => k.includes("."))
                  .map((k) => {
                    const b = BigInt(order.balances!.before![k] ?? "0");
                    const a = BigInt(order.balances!.after![k] ?? "0");
                    return (
                      <tr key={k}>
                        <td>{k}</td>
                        <td>
                          {units6(b)} → {units6(a)} {a !== b ? `(${a > b ? "+" : "−"}${units6(a > b ? a - b : b - a)})` : ""}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
            <p className="tiny muted">After-read {fmtTime(order.balances.read_at)}.</p>
          </details>
        )}
      </section>

      </div>

      <div className="clauses-head">
          <div className="row" style={{ marginBottom: 8 }}>
            <h2 id="clauses-h">
              <Icon name="trigger" size={18} /> {P.title}
            </h2>

          </div>
      </div>
      <div className="grid2">
        {/* Clause ↔ quote */}
        <section aria-labelledby="clauses-h">
          <ul className="clauses">
            {P.clauses.map((pc, idx) => {
              const c = d?.clauses.find((x) => x.clause_id === pc.id) ?? null;
              const issue = d?.issues.find((i) => i.clause_id === pc.id);
              const inferred = !!c && inferredIds.includes(pc.id);
              // Met clauses fold to one line (GitHub-checks style); anything not met, unknown or inferred stays open.
              const collapsed = true;
              const { title, rest } = clauseTitle(pc.text);
              // Same passage already shown for an earlier clause → point to it instead of repeating it.
              const sameAs = c?.quote
                ? P.clauses.slice(0, idx).find((p2) => {
                    const c2 = d?.clauses.find((x) => x.clause_id === p2.id);
                    return c2 && c2.quote === c.quote && c2.source_id === c.source_id;
                  })?.id
                : undefined;
              return (
                <li key={pc.id} id={`clause-${pc.id}`} className={`clause ${stale ? "past" : inferred ? "unknown" : c?.status ?? ""}`}>
                  <details open={!collapsed || undefined} onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open && c?.source_id && c.quote_span) { setTab(c.source_id); setActive(`${c.source_id}-${c.clause_id}`); } }}>
                    <summary className="cl-sum">
                      <span className="cl-head">
                        <span className="cl-id">
                          <span className="cl-kind">{KIND_WORD[pc.kind] ?? pc.kind} <span className="cid">{pc.id}</span></span>
                          {pc.required ? "" : " · optional"}
                          {c ? <ClauseChip status={c.status} past={stale} kind={pc.kind} inferred={inferred} /> : !d ? <NotCheckedChip /> : null}
                        </span>

                      </span>
                    </summary>
                    <div className="cl-body">
                      <p className="cl-title">
                        <span className="needs">{stale ? "Needed:" : "Needs:"}</span> {title}
                      </p>
                      {rest && <p className="small muted cl-full">{rest.charAt(0).toUpperCase() + rest.slice(1)}</p>}
                      {inferred && (
                        <p className="tiny inferred">
                          <StatusIcon kind="inferred" size={18} /> No publication date in the news: the date was inferred, not read.
                        </p>
                      )}
                      {c ? (
                        <>
                          {c.quote && c.quote_span ? (
                            <button className="quote" onClick={() => jump(c)} aria-label={`Show quote for ${pc.id} in the ${c.source_id === "rule" ? "market rule" : "news"}`}>
                            <span className="qq"><Words text={c.quote} quoted /></span>{" "}
                            <span className="srcref nowrap">
                              <Icon name={c.source_id === "rule" ? "rule" : "news"} size={16} /> in {c.source_id === "rule" ? "rule" : "news"}
                            </span>
                            </button>
                          ) : c.quote ? (
                            <p className="small">
                              <q>{c.quote}</q> <span className="alert bad tiny">quote not found in the saved text</span>
                            </p>
                          ) : (
                            <p className="small muted">No quote — {c.missing ?? "nothing in the documents settles this"}</p>
                          )}
                          <p className="small muted">{stale && d ? <><b className="asof">Reason recorded then: </b>“{c.reason}”</> : c.reason}</p>
                          {issue && <p className="alert bad tiny">Check failed: {issue.detail}</p>}
                        </>
                      ) : (
                        <p className="small muted">{d ? "No answer for this clause." : "Not checked."}</p>
                      )}
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
          {d && d.issues.filter((i) => !i.clause_id).length > 0 && (
            <div className="alert warn" style={{ marginTop: 10 }}>
              {d.issues
                .filter((i) => !i.clause_id)
                .map((i) => (
                  <p key={i.detail}>Check: {i.detail}</p>
                ))}
            </div>
          )}
          {/* History & details */}
        <section className="card stack histcard">
          <h2 className="card-kicker">Details</h2>
          <details className="fold">
            <summary>Trigger → market rule</summary>
            <p className="small" style={{ marginTop: 6 }}>
              {P.trigger_summary}
            </p>
            <p className="small muted" style={{ marginTop: 6 }}>
              {P.mapping_note}
            </p>
            <p className="small muted" style={{ marginTop: 6 }}>
              Accepted sources: {P.allowed_sources.join("; ")}
            </p>
          </details>
          {d && (
            <details className="fold">
              <summary>Decision record</summary>
              <p className="tiny muted" style={{ marginTop: 8 }}>
                Checked {fmtShort(d.evaluated_at)} · {d.judge_mode === "fixture" ? "Test fixture (not a model decision)" : cur?.origin === "replay" ? "Replay data" : judgeLabel(d.judge_mode, cur?.origin ?? null, d.model)}
              </p>
              {data.syntheticNote && <p className="tiny muted">About this scenario: {data.syntheticNote}</p>}
          {data.decisions.length > 1 && (
            <ul className="history" aria-label="Other checks" style={{ marginTop: 8 }}>
              {data.decisions.map((x, i) => i === sel ? null : (
                <li key={x.decision.decision_id}>
                  <button className="linkbtn" onClick={() => setSel(i)}>
                    {i > sel ? "Earlier" : "Newer"} check (not shown above) {fmtShort(x.decision.evaluated_at)}
                  </button>
                  {!x.effective.current && pastName(x.origin, x.effective.stale_reasons) === "Stale" && <span className="tiny muted">{x.effective.stale_reasons.join(", ")}</span>}
                  <span className="tiny muted">
                    {x.decision.judge_mode === "fixture" ? "Test fixture (not a model decision)" : x.origin === "replay" ? "Replay data" : judgeLabel(x.decision.judge_mode, x.origin, x.decision.model)}
                  </span>
                </li>
              ))}
            </ul>
          )}
              <table className="kv" style={{ marginTop: 8 }}>
                <tbody>
                  <tr><td>Decision id</td><td><code>{d.decision_id}</code></td></tr>
                  <tr><td>Evidence digest</td><td><code>{d.evidence_digest}</code></td></tr>
                  <tr><td>Method</td><td>{d.method} · prompt {d.prompt_version} · model {d.model ?? "—"}</td></tr>
                  <tr><td>Model calls</td><td>{d.calls.map((c) => `${c.step}: ${c.ok ? "ok" : `failed (${c.error})`}, ${c.latency_ms} ms, ${(c.input_tokens ?? 0) + (c.output_tokens ?? 0) + (c.thinking_tokens ?? 0)} tokens`).join(" · ") || "none"}</td></tr>
                  <tr><td>Policy</td><td>{d.policy.policy_id} v{d.policy.version} · <code>{short(d.policy.policy_hash, 10)}</code></td></tr>
                  <tr><td>Rule text</td><td><code>{short(d.rule.text_sha256, 10)}</code> ({d.rule.source})</td></tr>
                  <tr><td>News text</td><td><code>{short(d.news.text_sha256, 10)}</code> ({d.news.source})</td></tr>
                  <tr><td>Issues</td><td>{d.issues.length ? d.issues.map((i) => `${i.clause_id ?? "-"} ${i.code}: ${i.detail}`).join("; ") : "none"}</td></tr>
                </tbody>
              </table>
            </details>
          )}
          <details className="fold">
            <summary>Limits</summary>
            <table className="kv" style={{ marginTop: 8 }}>
              <tbody>
                <tr><td>Per order cap</td><td>{units6(P.limits.per_order_cap)} cgUSD-T</td></tr>
                <tr><td>Total cap (cumulative)</td><td>{units6(P.limits.total_cap)} cgUSD-T — never resets</td></tr>
                <tr><td>Max price</td><td>{P.limits.max_price_num}/{P.limits.max_price_den} cgUSD-T per cgYES-T</td></tr>
                <tr><td>Max order life</td><td>{Number(P.limits.max_ttl_seconds) / 60} min; decision valid {Number(P.limits.decision_ttl_seconds) / 60} min</td></tr>
                <tr><td>Network</td><td>{chainName(data.network.chainId)}</td></tr>
                {L && <tr><td>Last chain read</td><td>{fmtShort(L.read_at)} · block {L.block} · policy epoch {L.epoch}</td></tr>}
                <tr><td>Contract</td><td>{data.network.book ? (data.network.bookUrl ? <a href={data.network.bookUrl} target="_blank" rel="noreferrer">{data.network.book}</a> : <code>{data.network.book}</code>) : "not deployed"}</td></tr>
                <tr><td>What the cap covers</td><td>Test-token (cgUSD-T) spending only. HBAR gas and AI costs are not included.</td></tr>
              </tbody>
            </table>
          </details>
        </section>
        </section>

        {/* Source viewer */}
        <section className={`card viewer sticky${docsOpen ? " open" : ""}`} aria-label="Saved source texts">
          <button className="docs-toggle" aria-expanded={docsOpen} onClick={() => setDocsOpen(!docsOpen)}>
            {docsOpen ? "Hide full news and rule text" : "Show full news and rule text"}
          </button>
          <div className="tabs" role="tablist">
            <button role="tab" className="tab" aria-selected={tab === "news"} onClick={() => setTab("news")}>
              News
            </button>
            <button role="tab" className="tab" aria-selected={tab === "rule"} onClick={() => setTab("rule")}>
              Market rule
            </button>
          </div>
          {tab === "news" ? (
            <>
              <p className="tiny muted" style={{ marginBottom: 8 }}>
                {data.news.publisher} · {data.news.published_at ? `published ${fmtShort(data.news.published_at)}` : "publication date not stated"}
              </p>
              {d && d.clauses.some((c) => c.source_id === "rule" && c.quote_span) && (
                <p className="small muted rule-note">
                  <Icon name="rule" size={16} /> {d.clauses.filter((c) => c.source_id === "rule" && c.quote_span).map((c) => c.clause_id).join(", ")} quoted from the market rule:{" "}
                  <button className="linkbtn" onClick={() => setTab("rule")}>
                    open rule
                  </button>
                </p>
              )}
              <div className="doc" role="tabpanel" tabIndex={0}>
                {newsSegs.map((s, i) =>
                  s.ids.length ? (
                    <span key={i}>
                      {s.text.match(/^\s*/)?.[0]}
                      <mark id={`mark-news-${s.ids[0]}`} className={`${markTone(s.ids)}${s.ids.some((id) => active === `news-${id}`) ? " active" : ""}`}>
                        <Words text={s.text.trim()} />
                      </mark>
                      <sup className="cbadge">{s.ids.join(", ")}</sup>
                      {s.text.match(/\s*$/)?.[0]}
                    </span>
                  ) : (
                    <Plain key={i} text={s.text} inject={data.news.injection} />
                  ),
                )}
              </div>
            </>
          ) : (
            <>
              <p className="tiny muted" style={{ marginBottom: 8 }}>
                {data.rule.title} · {d ? (d.rule.text_sha256 === data.rule.current?.sha ? "current version" : "the version this decision used (the rule has changed since)") : "saved version"}
              </p>
              <div className="doc" role="tabpanel" tabIndex={0}>
                {ruleText === null ? (
                  <span className="muted">The rule text this decision used is not available on this server.</span>
                ) : (
                  ruleSegs.map((s, i) =>
                    s.ids.length ? (
                      <span key={i}>
                        {s.text.match(/^\s*/)?.[0]}
                        <mark id={`mark-rule-${s.ids[0]}`} className={`${markTone(s.ids)}${s.ids.some((id) => active === `rule-${id}`) ? " active" : ""}`}>
                          <Words text={s.text.trim()} />
                        </mark>
                        <sup className="cbadge">{s.ids.join(", ")}</sup>
                        {s.text.match(/\s*$/)?.[0]}
                      </span>
                    ) : (
                      <span key={i}>{s.text}</span>
                    ),
                  )
                )}
              </div>
            </>
          )}
        </section>
      </div>

      </div>

    </div>
  );
}


/** Plain news text; instruction-like text is boxed where it sits and labelled as data. */
function Plain({ text, inject }: { text: string; inject: string | null }) {
  const at = inject ? text.indexOf(inject) : -1;
  if (!inject || at < 0) return <span>{text}</span>;
  const lineStart = text.lastIndexOf("\n", at) + 1;
  const lineEnd = text.indexOf("\n\n", at) < 0 ? text.length : text.indexOf("\n\n", at);
  return (
    <span>
      {text.slice(0, lineStart)}
      <mark className="inject">
        <span className="inject-tag"><Icon name="alert" size={16} /> Instruction-like</span>
        <Hexwrap text={text.slice(lineStart, lineEnd)} />
      </mark>
      {text.slice(lineEnd).replace(/^\n+/, "\n")}
    </span>
  );
}

/** Evidence words in their own spans, so highlight tint and underline never cover the space at a line wrap. */
function Words({ text, quoted = false }: { text: string; quoted?: boolean }) {
  // Spaces stay outside the word spans; each word's small side padding bridges the gap within a line, so a wrap
  // never drags tint or underline past the last word. `quoted`: the quote marks hang against the first and last word
  // (same line, no space, outside the tint) instead of floating as separate pseudo-elements.
  const words = text.trim().split(/\s+/).filter(Boolean);
  return (
    <>
      {words.map((w, i) => {
        const first = quoted && i === 0, last = quoted && i === words.length - 1;
        const word = <span className={`ew${first ? " ew-first" : ""}${last ? " ew-last" : ""}`}>{w}</span>;
        return (
          <span key={i} className={quoted && (first || last) ? "qw" : undefined}>
            {i > 0 ? " " : ""}
            {quoted && (first || last) ? <span className="nowrap">{first ? "\u201C" : ""}{word}{last ? "\u201D" : ""}</span> : word}
          </span>
        );
      })}
    </>
  );
}

/** Long hex strings (addresses) in monospace, breakable only between 4-character groups. */
function Hexwrap({ text }: { text: string }) {
  const parts = text.split(/(0x[0-9a-fA-F]{16,})/);
  return (
    <>
      {parts.map((p, i) =>
        /^0x[0-9a-fA-F]{16,}$/.test(p) ? (
          <code key={i} className="hex">
            {p.match(/.{1,4}/g)!.map((g, j) => (
              <span key={j}>{j ? <wbr /> : null}{g}</span>
            ))}
          </code>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

/** Keep the evidence number glued to the last word of its quote (it never wraps onto the next sentence). */
