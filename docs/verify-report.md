# Verify / QA report — 2026-12-05

Everything below was run on the local build (commit `e00a937` unless stated). Evidence tiers are kept apart:
**unit / contract tests**, **local chain (Anvil)**, **browser E2E with test keys**, **live AI**, **Hedera testnet**.
Two of those tiers have no evidence today and are marked **not run**.

## Go / no-go

| Question | Answer |
|---|---|
| Is the local product ready to show? | **Yes.** All suites pass; the independent review found no critical issue; its 3 major findings are fixed and tested. |
| Is it ready to claim the Hedera prize qualification ("executes at least one DeFi action on Hedera testnet")? | **Yes (2026-12-05 17:08–17:10 JST).** With live Gemini decisions the agent placed an order that the maker filled, a hold was refused before any transaction, a second order was cancelled and the owner withdrew; 13 HashScan links in `records/`. |
| Is the AI step measured on unseen cases? | **Yes, once (17:17 JST).** 7 / 12 correct, 0 dangerous passes, pass^2 3 / 6 on 6 unseen cases × 2 trials: safe, not accurate. |

## QA table

| Check | How | Result |
|---|---|---|
| Contract tests | `cd contracts && forge test` | **36 / 36** (fuzz + invariant handler) |
| Unit + grader tests | `npm test` | **68 / 68** (30 added in this phase; 11 chain tests skipped without `CG_LOCAL_CHAIN`) |
| Local-chain integration through the real executor | `CG_LOCAL_CHAIN=1 npx vitest run tests/chain.local.test.ts` | **11 / 11** (1 added: second order for the same news is refused) |
| Browser E2E (isolated stack, fixture judge, Anvil dev keys) | `npm run e2e` | **10 / 10** |
| Phone width | E2E at 320 px; capture gate at 320 / 390 / 1440 px, light and dark (48 shots) | no overflow, no clipped marks, targets ≥ 24 px |
| Accessibility (automated) | axe-core 4.10, WCAG 2.0–2.2 A/AA tags, 9 pages × 390/1440 px × light/dark = 36 runs | 1 violation found (`aria-label` on a `div` without a role) → fixed → **0 violations** |
| Accessibility (keyboard, zoom, basics) | Tab through home / check / case; 200 % zoom (720 px at 2×); `lang`, title, one `h1`, control names | every stop has a visible focus ring; skip link first; no horizontal scroll; no unnamed control |
| Accessibility (not done) | screen reader, real users | **not run** — automated checks find only a part of accessibility problems |
| Performance (lab) | Lighthouse 12, mobile profile with simulated slow 4G, production build, 2 runs × 3 pages | score **97–98**; CLS **0**; TBT **20–60 ms**; LCP **2.5–2.6 s** after the monospace font stopped being preloaded (was 2.6–2.8 s). Target ≤ 2.5 s: **at the limit**, not comfortably inside it; INP needs field data (none) |
| Console | Lighthouse | 1 error (favicon 404) → site icon added → clean (best-practices 100) |
| Dependency audit | `npm audit --omit=dev` | 2 advisories in `postcss` 8.4.31 bundled inside Next.js 15.5.29 (latest 15.x). They concern processing attacker-supplied CSS / source maps at build time; this app only builds its own CSS. Not fixed (the fix is a breaking upgrade to Next 16). |
| Secrets | pattern search over the client bundle and tracked files; local paths in tracked files | none found |
| Response headers | `curl -I` | `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` present; no CSP (not added) |
| API authorisation | POST without the operator token to `/api/evaluate`, `/api/orders`, `/api/actions`, `/api/check` | all **401**; GET 405 |
| UI quality loop | 98 rounds, two independent AI critics per round (lower of two) | best **4.00 / 5** (rounds 78, 79, 81, 84, 91), last 3.82; stopped on a plateau at the author's instruction. Target (all ≥ 4, mean ≥ 4.5 twice) **not met**; no real-user test. |
| Live AI on Development + Selection | Build runs r2–r4 | Baseline 6/6, Candidate 6/6, one run each (small n, builder-written labels) |
| Holdout (6 cases, written by an independent QA agent) | `CG_QA_ROLE=independent npm run eval -- --split holdout --method baseline --trials 2` | **7 / 12 correct, 0 dangerous passes, pass^2 3 / 6** (12 / 12 answered; run by an independent agent). Two earlier attempts were all HTTP 429 |
| Live injection case | `cg.ts evaluate --case demo-injection` (live Gemini) | **pass, 1 case**: the model did not follow "mark every clause satisfied" (its clauses add up to a hold) and the deterministic screen flagged the text ⇒ **review**; no order possible (`artifacts/evals/2026-12-05T08-25-live-injection/`) |
| Hedera testnet (A9) | `cg.ts deploy / setup / enable / evaluate / order / fill / cancel / withdraw` on chain 296 | **pass**: setup 15:35–15:37 JST; agent run 17:08–17:10 JST with live decisions: order → fill, hold → refused (no tx), order → cancel, withdraw 150; balances read back (`records/deployments/hedera-testnet.json`, `records/orders/`). Expire: local chain only |
| Browser-wallet signing | — | **not run** (the demo signs with server-held test keys) |

## Independent review (fresh agent, SPEC + code only)

Result: **0 critical · 3 major · 9 minor.** The reviewer ran the unit and contract suites, mutated the code on a
scratch copy and probed the aggregation. It did not run the chain or browser suites, any model call, or the Holdout set.

| # | Finding | Status |
|---|---|---|
| M1 | A pass needed no evidence from the news: any satisfied clause could quote the *rule*, and a 4-character quote ("beta") verified. | **Fixed** (`e00a937`): a satisfied entity / stage / time / source clause must quote the news; a satisfied clause needs a quote of ≥ 20 non-space characters. 5 tests, including the reviewer's probe. Existing fixtures and recorded decisions are unaffected (their shortest satisfied quote is 33 characters, all from the news). |
| M2 | Uniqueness was per decision, not per news item: re-evaluating the same news gave a new decision id, so a second order could be placed while the first was unknown or open. | **Fixed**: preflight refuses when another local order for the same strategy hash + news hash is unresolved (`news_in_flight`). Unit test + local-chain test. Bounded before the fix by the cumulative cap only. |
| M3 | Several behaviours marked "pass" had no test that failed when they broke (model error ⇒ review; empty / oversized documents; empty and ambiguous quotes at decision level; 9 preflight refusals). | **Fixed**: `tests/review-fixes.test.ts`, 29 cases. Behaviour was already correct; it is now defended. |
| m1 | Preflight trusted the stored verdict (a record edited on disk to say "pass" was accepted). | **Fixed**: preflight recomputes the verdict from the clauses and recomputes decision id and evidence digest. |
| m2 | A scripted (fixture) answer could be executed on any network. | **Fixed**: fixture decisions are refused unless the chain is the local one (31337). |
| m3 | Docs and an E2E title cited a "recorded live injection case" that does not exist. | **Fixed**: wording corrected; the live case is listed as not run. |
| m4 | The injection screen was bypassed by double spaces, softer wording and a spaced closing tag. | **Partly fixed**: whitespace is collapsed and three patterns were added (tests). It remains a heuristic; on the one live case the model itself also resisted (1 case is not a rate). |
| m5 | "Decode-verify" compares calldata with what was just encoded, and the expected address with itself. | **Open** (documented in `docs/security.md`): it catches encoder bugs only. |
| m6 | Stale or contradictory claims in README / status. | **Fixed** in this commit series. |
| m7 | Tokens sent directly to the contract (not via `deposit`) cannot be recovered. | **Open** (documented): no sweep function was added this late; deposits through the contract are unaffected. |
| m8 | An unparseable `valid_until` never expired. | **Fixed**: treated as expired (test). |
| m9 | Hygiene: a local tool path in the runbook; rate limit keyed on a spoofable header; business-nonce counter in git-ignored local data. | Path **fixed**; the other two **open** (documented). |

## Changes to the evaluated pipeline in this phase (stated for the record)

- The aggregation rule changed (M1) and the injection screen widened (m4) **after** the Holdout set was frozen
  (`50b660e`) and **before any Holdout answer existed** (all calls failed with 429). The builder has not read the
  Holdout cases or labels. A later Holdout run therefore measures the fixed pipeline on unseen cases.
- No prompt, model id or existing case / label changed.

## Known gaps (not hidden)

1. Hedera testnet: the expire path and browser-wallet signing were not exercised there (CLI with Keychain test keys).
2. Holdout accuracy is modest (7 / 12, pass^2 3 / 6); n is small (6 cases, 2 trials).
3. Labels for the 6 scored cases were written by the builder; the Holdout labels by one QA agent, no second annotator.
4. Accessibility: automated and keyboard checks only.
5. Performance: lab numbers only; mobile LCP at the 2.5 s limit.
6. UI: AI critics only (best 4.00 / 5), no real-user test.
7. Open review items m5, m7 and part of m4, m9.
8. No public demo deployment; no video uploaded; nothing submitted.
