# Visual patterns for state and decisions (research, 2026-12-04)

Scope: patterns only. No branding, logos or illustrations are copied. Each product below cites the pages that were actually opened. Where a page did not describe the visuals, that is stated rather than guessed. Coinbase help pages and Uniswap/Turnitin vendor help pages returned 403. For those products the notes use the developer docs or university guides listed instead.

ClauseGuard flow these patterns serve: **story → clause-by-clause check with quoted evidence → verdict (matched / held / needs review) → capped limit order (cap, limit price, expiry) on testnet.**

## 1. Product notes

| Product | Patterns (one line each) | Picture vs words | Behind a tap | Status labelling | URL(s) |
|---|---|---|---|---|---|
| GitHub PR checks | One row per check with a state icon; a conclusion is shown only once the check completes; line-level annotations appear in the diff | Picture: the state icon. Words: check name and conclusion | Logs, test results and annotations in the Checks tab | Two label sets: *status* (queued, in progress, pending…) and *conclusion* (success, failure, neutral, skipped, stale, action required…) | https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/about-status-checks |
| GitHub Primer | StateLabel = icon + word, and the icon changes by object type; disclosure uses a chevron plus text | Picture: the glyph. Words: always the state name | Truncated content behind a chevron or ellipsis | The same word ("Closed") gets different icons for issues and PRs | https://primer.style/product/components/state-label/ ; https://primer.style/product/ui-patterns/progressive-disclosure/ |
| Dependabot alerts | The verdict-style label "Reachable / Potentially reachable / Unreachable / Reachability unavailable"; Open/Closed tabs; dismiss with a reason | Words-first labels used as chips | Call paths behind "View call paths"; a dismiss comment | "Unavailable" is its own explicit state | https://docs.github.com/en/code-security/dependabot/dependabot-alerts/viewing-and-updating-dependabot-alerts |
| Apple HIG (Activity rings, Charts, Progress, Color) | Rings represent one goal per person; determinate progress is preferred over a spinner; charts use a fixed axis when the bounds have meaning | Picture: ring or bar fill. Words: summary title plus values | Detail charts | "Avoid relying solely on color… use text labels or glyph shapes" | https://developer.apple.com/design/human-interface-guidelines/activity-rings ; …/charts ; …/progress-indicators ; …/color |
| Apple Card / Wallet | A spending summary toggles Week/Month/Year with a "more or less than last period" line; a transaction opens to related receipts | Picture: summary chart. Words: totals and the comparison sentence | Receipt, who paid, report-an-issue | The page does not specify icons | https://support.apple.com/en-us/HT209489 |
| Wise | A linear tracker with an updated arrival estimate; internal states map to fewer customer-facing labels | Picture: step progression. Words: stage label and ETA | Full transfer details | Several API states share one label ("Processing"). Exceptions ("Bounced back", "Payment status unknown") are labelled as not final | https://wise.com/help/articles/2977947/how-do-i-track-my-transfer ; https://docs.wise.com/guides/product/send-money/tracking/transfer-statuses |
| Uniswap | You pay / you receive, with a guaranteed worst case (minimum output) and a deadline; predicts failure before signing | Picture: token pair. Words: amounts, price impact, network cost | Slippage settings behind a gear; minimum received behind an info icon | "This transaction is expected to fail" | https://developers.uniswap.org/concepts/protocol/swaps ; https://blog.uniswap.org/why-swaps-fail-and-what-you-can-do ; https://blog.uniswap.org/what-is-slippage-crypto |
| Phantom | Simulates the transaction and shows a plain-language preview before signing; on-chain guards revert the transaction if the real result differs from the preview | Words: the preview. Picture: warning surface | Warning details | The page itself notes that no warning does not mean safe | https://phantom.com/learn/blog/security-at-phantom ; https://phantom.com/learn/blog/anti-spoofing-security |
| Stripe Radar | Risk *level* words (highest / elevated / normal / not assessed / unknown) plus a 0–99 score; a risk insights card with "View all insights"; a related-payments graph | Picture: insight card and network graph. Words: level and seller message | Full factor list, locations, related payments | "Not assessed" and "unknown" are separate from "normal" | https://docs.stripe.com/radar/risk-evaluation ; https://docs.stripe.com/radar/reviews/risk-insights |
| Vercel Geist | A status dot animates only while queued or building and stays static at terminal states; the label is optional but there is always an aria-label | Picture: dot. Words: sentence-case state name | Deployment details, build logs | "Don't add a separate spinner"; each state has a distinct title, so the status does not depend on colour | https://vercel.com/geist/status-dot ; https://vercel.com/docs/deployments |
| Atlassian Statuspage | 5 component states; a 90-day strip of daily bars from green through red, grey for no data, uptime % below | Picture: bar strip. Words: state name and % | Hover links to the incident | Partial outage weighted at 0.3; degraded and maintenance excluded from uptime | https://support.atlassian.com/statuspage/docs/what-is-a-component ; https://support.atlassian.com/statuspage/docs/display-historical-uptime-of-components |
| Robinhood | Review summary before submit; pending orders appear in History › Pending with Cancel/Replace | Words-heavy review | Order detail with Cancel / Replace | Pending vs executed decides which actions are offered | https://robinhood.com/us/en/support/articles/limit-order/ ; https://robinhood.com/support/articles/cancel-a-pending-order/ |
| Coinbase Advanced | Limit order = size + limit price + time in force (GTC / GTD / IOC / FOK) | Words: fields | n/a (help pages blocked) | API statuses only | https://docs.cdp.coinbase.com/coinbase-app/advanced-trade-apis/guides/orders.md |
| Turnitin | The same **rank number** appears on the highlighted passage and on its source card; match groups (Cited and Quoted / Missing Citation / Missing Quotations / Not Cited or Quoted) | Picture: highlight plus number badge. Words: source name, %, word count | Expanded source card, Flags panel | "Similarity… does not always indicate plagiarism" | https://www.tcd.ie/itservices/vle/staff-guides/assessment/turnitin/new-standard-assignment/viewing-the-enhanced-similarity-report/ |
| Perplexity (third-party teardown) | Inline domain chips with "+N"; a popover with excerpt and 1/N navigation; a "10 sources" favicon stack opens a sidebar; "Check sources" on a highlighted span | Picture: favicon chips. Words: domain, headline, excerpt | Popover, sidebar, Links tab | n/a | https://aiuxplayground.com/teardowns/perplexity/citations |
| Grammarly | Underline in the text, then a suggestion card with Accept / Dismiss; a dot marks paragraph-level rewrites | Picture: underline or dot. Words: the card | Card, agent panel by category | Category is carried by colour plus panel grouping | https://support.grammarly.com/hc/en-us/articles/115000091411 |
| Duolingo | Instant green/red result banner; explanation is optional behind "Explain My Answer"; wrong answers show the correct form side by side | Picture: banner colour and character. Words: "Correct!" / "Incorrect" | Rule explanation and examples | The word is always present on the banner | https://blog.duolingo.com/explain-my-answer-now-free |
| Snyk | Issue card header: severity word + 0–1000 score; hovering the score names which score it is; exploit maturity as text | Words-first | Expanded vulnerability body, fix button | Severity and score are separate signals | https://docs.snyk.io/scan-fix-and-prevent/scan-with-snyk/snyk-projects/issue-card-information |
| Monzo | Aggregated feed items ("4 upcoming · By tomorrow"); two-leg transfers shown as one item; badges appear only when they disambiguate | Picture: logos and badges | Full-screen list of the aggregated items | Badges are hidden when they would be "visual clutter" | https://monzo.com/blog/how-we-unified-our-customers-activity-on-the-new-home-screen |

## A. Reusable patterns, ranked by fit for ClauseGuard

1. **Clause check-list rows (GitHub checks).** One row per clause: state glyph, clause title, one-line reason, and a chevron + "Evidence" disclosure. Show the verdict only after every row has a conclusion; while a row is pending, show a status, not a conclusion.
2. **Numbered evidence linking (Turnitin).** The same small number badge appears on the highlighted quote in the story and on the clause row it supports. Tapping either one scrolls to and pulses the other.
3. **Verdict as one large glyph + word + shape (Primer StateLabel, Apple Color HIG, Geist).** Give each state its own shape (matched = check in a circle, held = pause bar or octagon, needs review = triangle or eye) and always put the word next to it. Colour is the third channel, never the only one.
4. **Explicit "not evaluated / unknown" states (Stripe Radar, Wise, Statuspage grey).** "No evidence found" and "check could not run" need their own glyph and must never look like "held" or "matched".
5. **Preview = commitment (Uniswap minimum output and deadline; Phantom guard instructions).** The order card shows exactly the parameters the agent will sign (max spend, limit price, expiry), and the contract or program enforces them. Use a "you pay at most / you receive at least / void after" layout.
6. **Budget cap as a determinate bar with a fixed 0–cap axis (Apple Charts and Progress HIG).** Show used / reserved-by-this-order / remaining. Use a bar or a non-Activity-style gauge, not triple rings.
7. **Order lifecycle stepper with mapped labels (Wise).** Use Signed → Submitted → Open → Filled / Expired / Cancelled. Map several chain states onto a few human labels, and mark which states are final.
8. **Animated dot only while in flight (Geist).** Pulse during submitted or confirming, go static at terminal states, and add no spinner on top.
9. **Fail-early banner before signing (Uniswap).** For example, "This order is expected to fail: limit below market by X%" or "cap exceeded", shown before the agent may proceed.
10. **Evidence match groups (Turnitin).** Classify each quote as *Exact quote*, *Paraphrase / inferred*, or *No supporting text*, and show the group on the row as a small chip.
11. **Optional explanation (Duolingo "Explain My Answer").** The verdict is instant. The reasoning sits behind one button, and a held clause shows *required vs found* side by side.
12. **Source chips with a popover (Perplexity).** Show the domain chip plus "+N"; the popover shows headline, excerpt and timestamp. Keep **one** path to sources, not three.
13. **Level word with the score behind hover (Stripe, Snyk).** If a confidence score exists, show the level word first and keep the number secondary. On hover, say what the number measures.
14. **Inline underline + action card for review (Grammarly).** In "needs review", the human resolves each flagged span with Accept as evidence / Reject.
15. **Insight card with "View all" (Stripe risk insights).** Show the top 3 reasons and put the full factor list behind disclosure.
16. **Aggregated summary row (Monzo).** Use a summary such as "5 of 6 clauses matched · 1 held"; it expands to the rows. Add badges only when they disambiguate.
17. **History strip (Statuspage 90-day bars).** Show the past checks for one trigger as small daily cells (matched, held, review, grey = no run), with a hover link to that run.
18. **Two label sets: status vs conclusion (GitHub).** Keep "checking…" separate from "matched / held / needs review".
19. **Action availability tied to state (Robinhood).** Offer Cancel / Replace only while an order is Open, and remove them at terminal states.
20. **Verdict-style chips for evidence quality (Dependabot reachability).** Short words-first chips: "Quoted", "Inferred", "Unavailable".
21. **Disclosure conventions (Primer).** Chevron + text ("Show evidence"); no caret; no text-only toggles.
22. **Comparison sentence under a chart (Apple Card).** Add one sentence such as "Spent 40% of today's cap; 2 orders remaining" under the budget bar.

## B. What these products deliberately keep as text

- **Money and limits.** Amounts, limit price, minimum received, network cost, cap and remaining budget stay as numbers. Charts add to them and never replace them (Uniswap, Robinhood review, Apple Card).
- **The state name next to every glyph.** This holds for Primer StateLabel, Geist labels and aria-labels, Duolingo "Correct!/Incorrect" and Statuspage state names.
- **Quoted evidence itself.** Turnitin, Perplexity and Grammarly show the actual words and highlight them in place. The quote is never a summary icon.
- **Reasons and messages.** Stripe `seller_message`, Uniswap failure reasons and Dependabot dismiss reasons are sentences.
- **Times and deadlines.** ETA (Wise), expiry and time in force (Coinbase GTD), and the deadline (Uniswap) are shown as absolute or relative text.
- **Caveats.** "Similarity is not plagiarism" (Turnitin) and "no warning doesn't mean safe" (Phantom) are written out.
- **Irreversible action labels.** Cancel order, Replace and Accept / Dismiss are written as words, not bare icons.
- **Identifiers.** Source domain, tx hash and order ID stay as text.

## C. Anti-patterns seen (or warned against)

- **Colour as the only signal** (Apple Color and Charts HIG; Geist requires a distinct title for each state).
- **Repurposing a branded progress metaphor.** Apple forbids Activity-style rings for other data, so a budget gauge must not resemble them.
- **Spinner plus a vague label** like "Loading", or an extra spinner next to an animated status (Apple Progress HIG, Geist).
- **Ambiguous neutral outcomes.** A GitHub skipped job reports "Success", so "skipped" can be misread as "passed". ClauseGuard must never render "not checked" as matched.
- **Score conflated with level.** In Snyk, a Critical can rank below a High. Do not imply that a confidence number *is* the verdict.
- **Reading a highlight as proof.** Turnitin and the Perplexity teardown both note that a match or citation does not prove support.
- **Several overlapping paths to the same sources,** truncated favicon stacks, and abbreviated domains (Perplexity teardown).
- **A preview that can differ from execution** (simulation spoofing, which Phantom's guard instructions exist to stop).
- **Harsh failure copy** ("WRONG"); Duolingo frames failure gently and offers an explanation.
- **Caret disclosures and text-only toggles** (Primer).
- **Decorative charts,** or notifications that repeat information the system already shows (Apple Activity rings HIG).
- **Badges shown when they add nothing** (Monzo removes them unless they disambiguate).
