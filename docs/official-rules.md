# Official rules — ETHGlobal Agentic Markets 2026

Read on **2026-12-04 ~18:30 JST** in the builder's signed-in browser (automated fetches returned HTTP 403).
Quotes are kept short; read the source pages for the full text. Re-check before submission.

## Deadline

| Fact | Original text | JST | Source |
|---|---|---|---|
| Submission deadline | "Sunday, December 6th 2026 at 12:00 pm EST" | **2026-12-07 (Mon) 02:00 JST** | [info/details](https://ethglobal.com/events/agenticmarkets/info/details), same text on [info/start](https://ethglobal.com/events/agenticmarkets/info/start) |
| Late submissions | "Late submissions won't be accepted" | — | info/details |

Remaining time when Build started (2026-12-04 18:20 JST): about **55 h 40 min**.
The event page lists "December 3 – 10, 2026", "Async hackathon" and several date ranges
(Wed Dec 2 – Sun Dec 6, Mon Dec 7 – Tue Dec 8, Fri Dec 11); their labels were not captured, so
they are **not** used as deadlines. The final ceremony date is not the submission deadline.

## Submission and video (common rules, info/details)

- Submit through the Hacker Dashboard: title, description, repository link.
- Demo video **2–4 minutes**; uploads under 2 or over 4 minutes are rejected.
- Not below **720p**; do not speed up to fit; no mobile-phone recording.
- "DO NOT use a text to speech synthesizer / AI Voiceover" → narration must be the builder's own voice.
- Up to 3 Partner Prizes can be selected on the last form step.

## Code and AI rules (info/details)

- Classic "From Scratch": work must begin after the hackathon starts; public libraries/starter kits allowed,
  be transparent. Pre-built projects lose partner-prize and finalist eligibility.
- Version control required: "large single commits or missing histories may be disqualified".
- Submission should include a GitHub repo proving the work was done during the hackathon; distinguish new vs reused.
- AI tools allowed with **attribution** (which parts/files were AI-assisted) and meaningful human involvement.
- Spec-driven development: "you must include all spec files, prompts, and planning artifacts".
  → This repo keeps `docs/development-prompt.md`, `SPEC.md`, `docs/ai-usage.md`.

## Judging criteria (info/details)

Technicality, Originality, Practicality, Usability (UI/UX/DX), WOW Factor. Finalists present 4 min demo + 3 min Q&A.

## Hedera prize ([prizes](https://ethglobal.com/events/agenticmarkets/prizes))

- Hedera total $15,000. **Smartest DeFi Agent — $7,000** (1st $4,000, 2nd $2,000, 3rd $1,000).
  Example ideas include a "News trader" for prediction markets. "We're judging how smart and useful your agent is, not how much it makes."
- Qualification:
  1. An AI agent that decides on and executes at least one DeFi action on Hedera testnet or mainnet (trade, order, deposit, …).
  2. **Public GitHub repo** with a README covering setup, architecture and how the agent decides.
  3. Demo video of five minutes or less (the common 2–4 min rule is stricter and applies).
- Extra points listed: live data reaction; guardrails like spending limits or human approval; audit trail on HCS;
  multiple agents; x402; ERC-8004 / HCS-14 identity.
- "Built on Hedera" ($1,000) is Continuity-track only — not applicable to a new project.
- Most Profitable Agent exists as a separate idea; self-transfers between the builder's own test accounts are **not** profit.

## Not stated / unresolved (needs the human)

| # | Question | Why it matters |
|---|---|---|
| U1 | Is the builder registered/accepted, which track (Classic vs Continuity), solo or team? | Partner-prize and finalist eligibility. Not checked; nothing was submitted or changed. |
| U2 | **Repository visibility timing.** The Hedera prize requires a *public* GitHub repo; the official workshop reportedly asks for public repos during the event and judging. This repo is currently **local only** (no GitHub remote). Making it public later may or may not satisfy "during the event". | Needs an explicit decision (repo name, visibility, when). Not assumed to be fixable retroactively. |
| U3 | Whether a dedicated test-token limit order counts as a "useful DeFi integration" for judges. | Fit is a hypothesis, not a promise. |
| U4 | Live demo URL hosting for finalists (workshop mention). | Later phase; needs approval and a persistent store choice. |
| U5 | Exact labels of the event-page date ranges. | Only the submission deadline above is used. |

The official workshop video was not watched in this Build session (not-run).

## Re-check before submission — 2026-12-05 15:20 JST (author's signed-in browser, read only)

- **info/details unchanged** on every recorded fact: deadline "Sunday, December 6th 2026 at 12:00 pm EST"
  (= 2026-12-07 02:00 JST; the dashboard countdown agreed: 1 day 10 h 40 min left at 15:20 JST); video 2–4 min,
  ≥ 720p, no speed-up, no phone recording, "DO NOT use a text to speech synthesizer / AI Voiceover"; AI tools with
  attribution; spec files and prompts must be included.
- Also on the page (not recorded before): "DO NOT play music with text on the video describing your project (instead of
  talking)"; slides are suggested to summarise key points; for each partner prize the form asks how the partner's tools
  were used plus feedback.
- **U1 answered in part (Hacker Dashboard):** the author is "fully confirmed to attend this event". **No track is
  selected yet** (Building from Scratch vs Continuity), **no project has been created**, and the author is not in a team
  (solo). Creating the project and choosing the track are the author's actions; nothing was changed.
- ETHGlobal's testnet faucet (part of the claimed Hacker Pack) lists 13 chains and **no Hedera network**, so it is not a
  source of test HBAR.

