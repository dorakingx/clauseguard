# UI benchmark

**Superseded in depth by `docs/research/visual-patterns.md` (19 products, URLs opened) and `docs/research/visual-rules.md` (evidence rules, ≈35 sources), 2026-12-04.** The table below is the first, shorter pass.

Patterns from best-in-class products that solve a similar job (explain an automated decision, show evidence,
then let a person or agent act on money within limits). Written 2026-12-04 from the builder's prior knowledge
of these products; the official pages were not re-read for this file. Patterns only — no branding, layouts
or assets are copied.

| Product | Pattern worth reusing | Hidden behind a tap | Source |
|---|---|---|---|
| GitHub pull-request checks | One summary line ("2 failing, 3 successful checks") above a list of checks, each with a shape+colour icon and a one-word state | Logs of each check | https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/about-status-checks |
| Stripe Radar | A blocked payment names the rule that matched and the values that triggered it, next to the outcome | Full rule list and risk insights | https://docs.stripe.com/radar/rules |
| Uniswap swap review | A separate review step before signing: rate, max slippage, minimum received, network fee, each one line | Route details | https://support.uniswap.org/ |
| Wise transfer tracking | A vertical step timeline (created → funded → sent) with the current step highlighted and honest "should arrive by" estimates | Exchange-rate details | https://wise.com/help/ |
| Coinbase Advanced orders | Open orders as rows with side, price, filled %, expiry and a single cancel control | Fills and fees | https://help.coinbase.com/en/coinbase/trading-and-funding/advanced-trade |
| Linear | Calm hierarchy: one accent colour, small set of type sizes, status icons with consistent shapes | Activity history | https://linear.app/method |
| Apple Wallet transaction detail | Big amount + merchant + state at top; metadata grouped below | Raw identifiers | https://support.apple.com/guide/iphone/use-apple-wallet |

Icon labelling seen across them: status icons always carry a word (GitHub, Linear); action icons carry a
1–2 word label or an accessible name; colour alone never carries state.

What these products hide: logs, raw identifiers, routes, rate maths. What they never hide: the outcome, the
reason, the amount at stake and whether the action can still happen.
