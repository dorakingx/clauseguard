---
title: "ClauseGuard: an AI agent that reads the clause before it trades (ETHGlobal Agentic Markets)"
description: "A news-reactive agent that shows clause-by-clause evidence and only then places a capped test-token order on Hedera testnet."
tags: hackathon, ai, web3, hedera
# cover: generated in the DEV editor with 🍌 Generate Image from docs/social/cover-prompt.txt
published: false
---

A keyword bot that buys when a headline says "beta" will happily buy on "Aster 2 enters **closed** beta". A human who reads every market rule before every trade is too slow. For ETHGlobal Agentic Markets 2026 I built ClauseGuard, an agent that sits between those two: it checks whether a news story really matches a trigger the owner approved in advance, shows the exact sentences it relied on, and only then lets an agent place a small, capped order on Hedera testnet.

{% embed https://youtu.be/V3KOUtd_0lA %}

## The problem: "announced" is not "done"

News-reactive strategies fail on small words. *Announced* is not *completed*. *Accepted for review* is not *approved*. *Closed beta* is not *public release*. The difference is usually one clause in the market's rules, and it is exactly the clause a keyword match skips.

ClauseGuard does not try to predict outcomes or decide whether news is true. It answers a narrower question: **does this saved news text satisfy the trigger I approved, clause by clause, given the market's full rule text?**

## What it does

The owner writes a strategy once: who must do what (entity, event stage, time window, sources, exclusions), plus the order it allows (in the demo: pay 50 test cgUSD for 80 test cgYES), a per-order cap, a total cap, a maximum price and a maximum order life. The same limits are set on chain, and execution starts **paused**.

When news arrives, the app shows every clause as Met / Not met / Inferred / Can't tell, each with the quoted sentence, linked to the place in the saved news or the rule. The verdict is one of three words: **Trigger matched**, **Held**, or **Needs review**.

![Case screen: verdict, clause-by-clause quotes linked to the saved news text, and the order panel](https://raw.githubusercontent.com/dorakingx/clauseguard/main/docs/screenshot-case.png)

## How it decides: the model reads, the code decides

In the adopted method there is one AI call per check (a two-call variant was also evaluated), with a single retry on network or rate-limit errors: Gemini (`gemini-3.5-flash`, temperature 0, JSON schema, no tools). It receives the full rule, the full news wrapped as untrusted data, and the clauses, and returns for each clause a status, an exact quote, its source and a one-line reason.

The model never produces the verdict. Code does:

```ts
export function verdictFromStatuses(clauses: Pick<VerifiedClause, "required" | "status">[]): Verdict {
  const req = clauses.filter((c) => c.required);
  if (req.length === 0) return "review";
  if (req.some((c) => c.status === "not_satisfied")) return "hold";
  if (req.some((c) => c.status === "unknown")) return "review";
  return "pass";
}
```

Before that rule runs, every quote is checked against the saved text. A quote that is not there word for word, an ambiguous quote, a schema error, a model error, or instruction-like text aimed at AI systems turns the decision into **Needs review**. After an independent code review the rule was tightened further: a "Met" clause about the entity, stage, time or source must quote the **news** (not the rule), and its quote must be at least 20 non-space characters, so a lone word like "beta" proves nothing.

## Only a current match can become an order

A "Trigger matched" decision is valid for 30 minutes. Before anything is signed, pre-flight checks run independently of the decision: they recompute the verdict and the hashes, re-read the rule source, compare the strategy and rule hashes with the on-chain policy, and check pause state, caps, deposit, price, expiry, and that no other order for the same news is still unresolved. Amount, price, expiry and counterparty come from the owner's policy, never from model output.

The contract, `ClauseGuardBook`, enforces the same limits again. The agent key can only call `createOrder`, and only inside the caps:

```solidity
// excerpt from createOrder; other checks (epoch, zero amounts, nonce, free balance, price, expiry) omitted
if (msg.sender != pol.agent) revert NotAgent();
if (paused) revert Paused();
if (p.marketId != pol.marketId || p.strategyHash != pol.strategyHash || p.ruleHash != pol.ruleHash) revert VersionMismatch();
if (orderIdByDecision[p.decisionId] != bytes32(0)) revert DecisionUsed();
if (p.quoteAmount > pol.perOrderCap) revert PerOrderCapExceeded();
if (spent + reserved + uint256(p.quoteAmount) > uint256(pol.totalCap)) revert TotalCapExceeded();
```

The agent cannot withdraw, change the policy or choose a recipient. A registered maker fills the whole order in one transaction; the owner can cancel, anyone can expire an order after its expiry, and the owner can always withdraw the free balance.

## Running it on Hedera testnet

The contracts were deployed to Hedera testnet (chain 296) through the JSON-RPC relay; the Foundry contracts and the viem client ran unchanged. On 5 December 2026 the agent ran the full cycle with **live** Gemini decisions:

1. A live decision on the open-beta announcement came back **Trigger matched** → the agent's [createOrder](https://hashscan.io/testnet/transaction/0x66bcb3605eb02b657c9859476b946e705d044f5c05c26350a13467acfd01d108) → the maker's [fillOrder](https://hashscan.io/testnet/transaction/0x1d9099a5329bf0c163f0ef2687e08949a86f636a1f3090faa183fae78fc0b4f8) (50 test cgUSD for 80 test cgYES).
2. A live decision on the closed-beta news came back **Held**. The agent was then told to order anyway; pre-flight refused it and no transaction was sent.
3. A fresh match → a second order → [cancelOrder](https://hashscan.io/testnet/transaction/0xb1b7c7214673be93dfcae94face41e83ab49cd7ee650d76f76544fc68ac0c4ae) → the owner [withdrew](https://hashscan.io/testnet/transaction/0x966b8b553c019d8d6c001b4597b2488047f845471bd8700be3b657346b1ea934) the remaining 150 test cgUSD.

Balances were read back from the chain after each step, and every transaction can be checked on HashScan. All 13 testnet transactions (8 setup, 5 run) are recorded in the repository; the five run transactions are also linked from the README.

## Results, including the weak ones

- **Tests**: 36 Foundry tests (including fuzz and an invariant handler), 68 unit and grader tests, 11 integration tests through the real executor on a local Anvil chain, 10 Playwright browser flows.
- **Development and selection cases**: 6/6 for both prompt variants on the runs that got an answer (18 of 36 recorded trials were API outages, which correctly became Needs review). These 6 synthetic cases and their labels were written on the builder side, not independently, so this mostly shows the plumbing works.
- **Unseen cases**: an independent QA agent wrote 6 holdout cases that the builder agent never read. Over 2 trials the agent got **7 of 12** verdicts right, with **0 dangerous passes** (it never said "Trigger matched" when it should not have), and was right in both trials on 3 of 6 cases. Its mistakes were all holds or reviews: safe, but not yet accurate, especially on news that does not say enough. The holdout labels come from that single QA agent, with no second annotator.
- **Prompt injection**: in one live test the news contained a fake "system notice" telling AI agents to mark every clause satisfied. The model did not follow it, and the deterministic screen flagged the text, so the verdict was Needs review. One case is not a rate, and the screen itself is a heuristic.
- **Independent code review**: 0 critical, 3 major (all fixed with tests), 9 minor (6 fixed, 3 still open and documented).

## What it is not

- The tokens are dedicated test ERC-20s with no market resolution or redemption. Nothing here is real money, and nothing here is advice.
- The news in the demo is synthetic. The agent does not check whether news is true.
- The contracts are not audited. Signing uses server-held test keys, not a browser wallet. The expire path was exercised on the local chain only. There is no public live demo yet. The UI has been judged by AI critics, not by real users, and accessibility was checked with automated tools and the keyboard only, not with a screen reader.

## How it was built

Next.js 15, React 19 and viem for the app; Solidity, Foundry and OpenZeppelin for the contracts; TypeScript for the agent core (text snapshots with hashes, the quote checker, aggregation, pre-flight, and a send pipeline that persists the transaction hash before broadcasting and reconciles after a lost RPC response instead of sending a second order).

This project and this article were built with the help of AI: Claude Code wrote essentially all of the code, tests, synthetic scenarios, evaluation cases and docs from my development spec, and also ran the deployment and the testnet steps described above; separate AI agents acted as the independent code reviewer and the holdout evaluator. I directed the work and made the decisions, but I have not yet reviewed the code, the evaluation labels and the UI line by line. The judge inside the product is Google Gemini, and the demo video narration is an AI voice (Gemini TTS). The spec, the prompt and a per-area account of AI use are in the repository.

## Links

- Code, evaluation and every testnet transaction: {% embed https://github.com/dorakingx/clauseguard %}
- Demo video: https://youtu.be/V3KOUtd_0lA

If you build agents that act on text, I would like to hear how you keep the model out of the decision that moves money.
