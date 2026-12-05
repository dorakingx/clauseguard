# Submission form — draft text (ETHGlobal Agentic Markets 2026)

**SUBMITTED by the author on 2026-12-05 (confirmed 19:45 JST on the Hacker Dashboard: project ClauseGuard, prize applied: Hedera; opted out of Top 10 finalist judging; editable until the deadline).** Entered on the ETHGlobal Hacker Dashboard — track Building from Scratch, project "ClauseGuard" (DeFi, 🛡️), details, images (logo, cover, 5 screenshots), tech stack, "Partner Prizes only" with Hedera, demo video uploaded to ETHGlobal (passed its checks), repository passed automated checks. The final attestations and the Submit button were the author's.** Submitting is the human author's action on the ETHGlobal
Hacker Dashboard; this file is the exact text to paste, kept in the repo so what was sent can be checked later.
Re-read `docs/official-rules.md` (and the live rules page) before submitting: deadline
"Sunday, December 6th 2026 at 12:00 pm EST" = 2026-12-07 02:00 JST; late submissions are not accepted.

Fields marked **[you]** can only be filled by the human (account, team, track, prize choice, video upload).

## Project name
ClauseGuard

## Tagline (one line)
Check the clause. Guard the order.

## Short description (≈ 240 characters)
An agent that checks whether a news story really matches a trading trigger you approved — clause by clause,
with exact quotes as evidence — and only then places a capped, fully funded test-token limit order.

## Description
People who trade on news must not confuse *announced* with *done*, *accepted for review* with *approved*, or
*closed beta* with *public release*. A keyword bot that buys on "beta" or "approved" gets this wrong; reading
every market rule by hand under time pressure is slow.

ClauseGuard turns the trader's own pre-approved strategy into clauses (who, which stage, when, which sources,
which exclusions) and checks a saved news text against those clauses **and** the market's full rule text.
For every clause it shows Met / Not met / Inferred / Can't tell with the exact sentence it relied on, linked
to the place in the news or the rule. The verdict is computed by code, not by the model: any required clause
not met → **Held**; anything that cannot be told → **Needs review**; all met → **Trigger matched**. A quote that
does not exist word for word in the saved text, a schema error, or instruction-like text aimed at AI systems
turns the decision into Needs review.

Only a current, valid match can become an order. Before signing, independent checks re-read the rule source,
compare hashes with the decision and with the on-chain policy, and check pause state, caps, deposit, price and
expiry. Amount, price, expiry and counterparty come from the owner's approved policy — never from model output.
The `ClauseGuardBook` contract enforces the limits: the agent key can only create orders inside the owner's caps;
it cannot withdraw, change the policy or choose a recipient. Execution starts paused until the owner enables it.

What it is not: the tokens are dedicated test ERC-20s (no market resolution, no redemption); the AI does not
verify that news is true and does not predict outcomes; nothing here is audited.

## How it's made
- **Contracts** (Solidity, Foundry, OpenZeppelin 5.6.1): `ClauseGuardBook` — deposit, policy with epoch,
  pause, capped `createOrder` by the agent, atomic full fill by a registered maker, cancel / expire / withdraw.
  36 Foundry tests including fuzz and an invariant handler over random create / fill / cancel / expire / policy
  sequences.
- **Agent core** (TypeScript): text snapshots with raw and normalised hashes, canonical policy hashing, an
  exact-quote checker, verdict aggregation, deterministic order building, pre-flight checks, reconcile after an
  unknown send (no second order). 68 unit tests; 11 integration tests through the real executor on a local chain.
- **AI step**: one bounded Gemini call (`gemini-3.5-flash`, temperature 0, JSON schema, no tools). The news is
  wrapped as untrusted data; a pre-screen flags instruction-like text.
- **Evaluation**: 6 synthetic Development + Selection cases frozen in git before the first model call; a
  6-case Holdout set written and frozen by an independent QA agent the builder never read (`docs/evaluation.md`:
  every trial reported; Holdout measured once by an independent agent: 7 / 12, 0 dangerous passes).
- **Independent review**: a separate agent reviewed the code against the spec — 0 critical, 3 major (fixed with
  tests), 9 minor (`docs/verify-report.md`).
- **Web app** (Next.js 15, React 19, viem): clause ↔ quote view, verdict as a padlock, order state, ledger read
  from chain; operator-gated API for paid or signing actions. Playwright E2E (10 flows), axe accessibility pass.
- **Execution evidence**: local chain (Anvil) end to end, and Hedera testnet end to end with live AI decisions (see "Honest status" below).

Built with Claude Code from the author's development spec; `docs/development-prompt.md`, `SPEC.md` and
`docs/ai-usage.md` are included as required for spec-driven submissions.

## Honest status (paste as-is)
- Works end to end on a local chain: decision → pre-flight → order → fill → balances read back.
- Hedera testnet (chain 296): contracts deployed, 200 test tokens deposited, policy set, execution enabled; then on 2026-12-05 the agent ran end to end on testnet with **live** Gemini decisions: pass → createOrder → maker fill (50 cgUSD-T for 80 cgYES-T); a hold was refused before any transaction; a second pass → createOrder → cancel; owner withdraw. All 13 transactions have HashScan links in `records/deployments/hedera-testnet.json` and `records/orders/`. Test tokens only; synthetic news.
- Live-AI evaluation: synthetic cases only, small n; labels for Development/Selection written by the builder;
  Holdout written by an independent QA agent. Numbers: Baseline 6/6 and Candidate 6/6 on 6 synthetic cases (one answered run each; 18 of 36 recorded trials were API outages that became review); 0 dangerous passes. On the Holdout set (6 unseen cases written by an independent QA agent, 2 trials): **7 / 12 correct, 0 dangerous passes, pass^2 3 / 6** — the agent was never wrong in the direction of placing an order, but it is not yet accurate on unseen cases.
- No real users; all demo accounts are the builder's own test accounts (not traction).

## Links
- Repository: https://github.com/dorakingx/clauseguard
- Live demo: none yet (a public deploy needs the author's approval)
- Video (2–4 min): https://youtu.be/V3KOUtd_0lA (YouTube, public since 2026-12-05 19:46 JST, channel @dorakingxyz, English subtitles; uploaded 2026-12-05 18:40 JST). ETHGlobal also asks for the video to be uploaded to ETHGlobal.com in the form: use `demo/out/clauseguard-demo-narrated.mp4`. **Narration: AI voice (Gemini TTS)** — the author's decision on 2026-12-05, although the event page says "DO NOT use a text to speech synthesizer / AI Voiceover" (risk accepted by the author; disclosed on the end card). An own-voice version can still be made with `sh demo/record.sh`.

## Partner prize **[you]**
Hedera — "Smartest DeFi Agent". Qualification needs at least one DeFi action executed on Hedera testnet or
mainnet: **the testnet run happened on 2026-12-05** (HashScan links in the README), so this prize can be selected.

## Team / track / registration **[you]**
Not checked by the builder: registration status, Classic vs Continuity track, solo or team.

## AI-tool attribution (required by the rules)
Code, tests, scenarios and docs were written with Claude Code (Anthropic) under the author's spec and review;
details per area in `docs/ai-usage.md`. The AI judge inside the product is Google Gemini.
