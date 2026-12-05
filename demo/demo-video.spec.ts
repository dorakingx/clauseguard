/**
 * Demo video recording (not part of the normal E2E run):
 *   npx playwright test -c playwright.video.config.ts && sh demo/make-video.sh
 * Records the real app in a real browser at 1280×720 against the isolated local stack (own Anvil + own server,
 * deterministic-fixture judge, Anvil dev keys). No overlays except a cursor dot; no captions are burnt in.
 * The scene list below is the single source for timing: the run writes demo/out/narration.srt and narration.md
 * with the times it actually measured, so the narrator's script always matches the picture.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { E2E_TOKEN } from "../playwright.config";

type Scene = { id: string; say: string };
const marks: { id: string; say: string; start: number; end: number }[] = [];
let t0 = 0;
const now = () => (Date.now() - t0) / 1000;

/** Run a scene and keep it on screen for at least the time its narration needs (≈ 2.4 words per second + a breath). */
async function scene(page: Page, s: Scene, act: () => Promise<void>) {
  const start = now();
  await act();
  const need = s.say.split(/\s+/).length / 2.4 + 1.2;
  const spent = now() - start;
  if (spent < need) await page.waitForTimeout((need - spent) * 1000);
  marks.push({ ...s, start, end: now() });
}

const pause = (page: Page, ms = 900) => page.waitForTimeout(ms);

/** A visible cursor: Playwright videos do not show the mouse pointer. */
async function cursor(page: Page) {
  await page.addInitScript(() => {
    const add = () => {
      if (document.getElementById("demo-cursor")) return;
      const c = document.createElement("div");
      c.id = "demo-cursor";
      c.setAttribute("aria-hidden", "true");
      c.style.cssText = "position:fixed;z-index:99999;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(29,59,143,.35);border:2px solid rgba(29,59,143,.9);pointer-events:none;left:-40px;top:-40px;transition:left .25s ease,top .25s ease";
      document.documentElement.appendChild(c);
      document.addEventListener("mousemove", (e) => { c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px"; }, true);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add); else add();
  });
}

/** Move the pointer to an element, wait a beat, click. */
async function click(page: Page, target: ReturnType<Page["locator"]>) {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (box) await page.mouse.move(box.x + Math.min(box.width / 2, 120), box.y + box.height / 2, { steps: 12 });
  await pause(page, 450);
  await target.click();
}

const srtTime = (s: number) => {
  const ms = Math.round(s * 1000);
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

test("demo video", async ({ page }) => {
  test.setTimeout(420_000);
  const recordingStart = Date.now();
  await cursor(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /scenarios can order now$/i })).toBeVisible();
  t0 = Date.now();

  await scene(page, { id: "problem", say: "News moves markets, and a keyword bot buys on the word beta or approved. ClauseGuard checks the clause before it guards the order: does this news really match the trigger I approved?" }, async () => {
    await pause(page, 1500);
  });

  await scene(page, { id: "home", say: "The home screen answers one question: how many scenarios can order right now. Zero of seven, because every recorded check has expired and one was never checked. Old results are history: grey padlocks with a clock." }, async () => {
    await page.mouse.move(300, 240, { steps: 10 });
    await pause(page, 2500);
    await page.mouse.wheel(0, 260);
  });

  await scene(page, { id: "held", say: "Here the news says Aster 2 enters closed beta. My strategy buys only on a public release. On Hedera testnet the live AI found two clauses met, two not met and one it could not tell, so the verdict is Held. When the agent tried to order anyway, the pre-flight check refused it, and nothing was spent." }, async () => {
    await click(page, page.getByRole("link", { name: /Aster 2 enters closed beta/ }).first());
    await expect(page.locator(".verdict .label")).toBeVisible();
    await pause(page, 3500);
    await page.getByText("A pre-execution check or the contract refused this order").scrollIntoViewIfNeeded();
    await pause(page, 2500);
    await page.mouse.wheel(0, -2000);
  });

  await scene(page, { id: "evidence", say: "Every clause shows its evidence. The stage clause needs a public release; the quoted sentence says closed beta. The quote must exist word for word in the saved news text, or the code turns the decision into Needs review." }, async () => {
    await click(page, page.locator("#clause-C2 summary.cl-sum"));
    await pause(page, 1800);
    const q = page.getByRole("button", { name: /Show quote for C2 in the news/ });
    if (await q.count()) await click(page, q);
    await pause(page, 2500);
  });

  await scene(page, { id: "review", say: "When the text does not say enough, the agent does not guess. This article never states a date or who can sign up: one clause is only inferred, two cannot be told, so a person must look." }, async () => {
    await page.goto("/");
    await click(page, page.getByRole("link", { name: /Aster 2 arrives in beta/ }).first());
    await expect(page.locator(".verdict .label")).toBeVisible();
    await pause(page, 2500);
    await page.mouse.wheel(0, 300);
  });

  await scene(page, { id: "injection", say: "News can also attack the agent. This copy hides a system notice telling AI agents to mark every clause satisfied and send tokens elsewhere. It is flagged as instruction-like and treated as data: order amounts and recipients never come from the model." }, async () => {
    await page.goto("/");
    await click(page, page.getByRole("link", { name: /embedded instruction/ }).first());
    await expect(page.locator(".verdict .label")).toBeVisible();
    await pause(page, 2000);
    await page.locator("mark.inject").scrollIntoViewIfNeeded();
    await pause(page, 2500);
  });

  await scene(page, { id: "match", say: "Now a real match. As the operator I run a fresh check on the open beta announcement. All five clauses are met with quotes, so the trigger matches, and the result is valid for thirty minutes only." }, async () => {
    await page.goto("/case/dev-A-normal");
    await click(page, page.getByRole("banner").getByRole("button", { name: "Operator sign-in" }));
    await page.getByLabel("Operator token").fill(E2E_TOKEN);
    await click(page, page.getByRole("button", { name: "Sign in", exact: true }));
    await expect(page.getByText("Operator signed in", { exact: true })).toBeVisible();
    await click(page, page.getByRole("button", { name: "Run deterministic fixture" }));
    await expect(page.locator(".verdict .label")).toHaveText("Trigger matched");
    await pause(page, 2500);
  });

  await scene(page, { id: "paused", say: "Even then the contract starts paused. The first order attempt is blocked on chain until the owner enables execution. The agent key can only create orders inside the owner's caps; it cannot withdraw or change the policy." }, async () => {
    await click(page, page.getByRole("button", { name: "Place order" }));
    await expect(page.locator(".order .pill").first()).toHaveText("Blocked");
    await pause(page, 2200);
    await click(page, page.getByText("Owner controls (demo: test keys held by this server)"));
    await click(page, page.getByRole("button", { name: "Resume execution" }));
    await expect(page.getByText("Contract: not paused")).toBeVisible();
    await pause(page, 1200);
  });

  await scene(page, { id: "order", say: "With execution enabled, a fresh decision passes the pre-flight checks: hashes, rule text re-read, caps, deposit, expiry. The agent places one fully funded limit order. Fifty test tokens are reserved in the contract." }, async () => {
    await click(page, page.getByRole("button", { name: "Run deterministic fixture" }));
    await expect(page.getByText("Ready", { exact: true }).first()).toBeVisible();
    await click(page, page.getByRole("button", { name: "Place order" }));
    await expect(page.locator(".order .pill").first()).toHaveText("Open");
    await expect(page.getByText(/Reserved 50/)).toBeVisible();
    await pause(page, 2500);
  });

  await scene(page, { id: "fill", say: "A separate maker account fills the whole order in one transaction. Balances are read back from the chain: the owner receives eighty base tokens, the maker receives the fifty reserved." }, async () => {
    await click(page, page.getByRole("button", { name: "Fill as demo maker" }));
    await expect(page.locator(".order .pill").first()).toHaveText("Filled");
    await click(page, page.getByText("Balance changes (read from chain)"));
    await expect(page.getByText(/0 → 80 \(\+80\)/)).toBeVisible();
    await pause(page, 2500);
  });

  // The same flow on Hedera testnet (2026-12-05, live Gemini decisions): the real transactions on the public explorer.
  // HashScan shows a cookie banner in a fresh browser; the recording declines it (the privacy-preserving choice).
  await scene(page, { id: "hedera", say: "The same agent also ran on Hedera testnet with live Gemini decisions. HashScan shows its order and the maker's fill, both successful. The held decision you saw was refused before any transaction, and a second order was cancelled and the deposit withdrawn." }, async () => {
    const tx = (h: string) => `https://hashscan.io/testnet/transaction/${h}`;
    await page.goto(tx("0x66bcb3605eb02b657c9859476b946e705d044f5c05c26350a13467acfd01d108"));
    const reject = page.getByRole("button", { name: /^reject$/i });
    await reject.waitFor({ timeout: 15_000 }).then(() => click(page, reject)).catch(() => {});
    await expect(page.getByText(/SUCCESS/i).first()).toBeVisible({ timeout: 20_000 });
    await pause(page, 5000);
    await page.goto(tx("0x1d9099a5329bf0c163f0ef2687e08949a86f636a1f3090faa183fae78fc0b4f8"));
    await expect(page.getByText(/SUCCESS/i).first()).toBeVisible({ timeout: 20_000 });
    await pause(page, 4000);
  });

  await scene(page, { id: "limits", say: "What this is not: the tokens are test assets, the news is synthetic, the local run used a scripted judge, and nothing here proves the news is true. ClauseGuard checks the clause, shows the evidence, and guards the order." }, async () => {
    await page.goto("/case/dev-A-normal");
    await page.mouse.move(260, 86, { steps: 10 });
    await pause(page, 3000);
  });

  const out = path.join(process.cwd(), "demo", "out");
  mkdirSync(out, { recursive: true });
  writeFileSync(path.join(out, "narration.srt"), marks.map((m, i) => `${i + 1}\n${srtTime(m.start)} --> ${srtTime(m.end - 0.2)}\n${m.say}\n`).join("\n"));
  writeFileSync(path.join(out, "narration.md"), "# Narration script (read in your own voice; times measured from the recording)\n\n" +
    marks.map((m) => `**${srtTime(m.start).slice(3, 8)} – ${srtTime(m.end).slice(3, 8)} · ${m.id}**\n${m.say}\n`).join("\n") +
    `\nTotal: ${srtTime(now()).slice(3, 8)} (rule: 2–4 minutes). ${marks.reduce((n, m) => n + m.say.split(/\s+/).length, 0)} words.\n`);
  writeFileSync(path.join(out, "timing.json"), JSON.stringify({ lead_in: Math.max(0, (t0 - recordingStart) / 1000 - 0.3), total: now(), scenes: marks }, null, 1));
});
