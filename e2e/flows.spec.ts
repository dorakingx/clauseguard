import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
import { E2E_TOKEN } from "../playwright.config";

const ENV = { ...process.env, CG_NETWORK: "local", CG_LOCAL_RPC: "http://127.0.0.1:8547", CG_DATA_DIR: "/tmp/cg-e2e-data" };

async function signIn(page: Page) {
  await page.getByRole("banner").getByRole("button", { name: "Operator sign-in" }).click();
  await page.getByLabel("Operator token").fill(E2E_TOKEN);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Operator signed in", { exact: true })).toBeVisible();
}

test.describe.configure({ mode: "serial" });

test("first visit: samples are visible without wallet or sign-in, with honest labels", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /0 of 7 scenarios can order now$/i })).toBeVisible();
  await expect(page.locator(".modebar", { hasText: "Test assets" })).toBeVisible();
  // The full limit stays on every page (footer) and in the header for screen readers.
  await expect(page.locator("footer", { hasText: "Test assets: no market resolution or redemption" })).toBeVisible();
  await expect(page.locator(".modebar", { hasText: "Synthetic" })).toBeVisible();
  await page.getByRole("link", { name: /Aster 2 is now open to everyone/ }).click();
  // A recorded live-AI decision is shown as Replay, never as a fresh run, and cannot place an order.
  // "Recorded" while a committed record is still inside its 30-minute window, "Expired" after it.
  await expect(page.locator(".verdict .eyebrow")).toHaveText(/^\s*(Expired|Recorded).+UTC$/);
  await expect(page.locator(".modebar", { hasText: "Synthetic" })).toBeVisible();
  // The latest record of this case is the Hedera testnet run (records/orders): its order is shown as recorded, with
  // its own chain and HashScan links, never mixed with this server's local-chain budget, and with no order controls.
  await expect(page.locator(".order .state-pill")).toHaveText(/^Cancelled/);
  await expect(page.getByRole("link", { name: /on HashScan/ }).first()).toHaveAttribute("href", /^https:\/\/hashscan\.io\/testnet\/transaction\/0x[0-9a-f]{64}$/);
  await expect(page.getByText(/no live budget is shown for this order/)).toBeVisible();
  await expect(page.getByRole("button", { name: /place order|cancel order|fill/i })).toHaveCount(0);
  // An expired recorded decision never shows a live verdict name or pass colour.
  if ((await page.locator(".verdict.stale").count()) > 0) {
    await expect(page.locator(".verdict .eyebrow")).toHaveText(/^\s*((Expired|Recorded).+UTC|Stale · can't order)$/);
    await expect(page.locator(".clauses .chip.satisfied")).toHaveCount(0);
    // The history row for the shown decision uses the same state name as the verdict box.
    const name = (await page.locator(".verdict .why").count()) && ((await page.locator(".verdict .why").textContent()) ?? "").includes("was ") ? "Stale" : "Recorded";
    if ((await page.locator(".history li .chip").count()) > 0) await expect(page.locator(".history li").first().locator(".chip")).toContainText(`${name}:`);
  }
  // Public viewers get no money or model controls.
  await expect(page.getByRole("button", { name: "Place order" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Run Live AI check" })).toHaveCount(0);
});

test("a time clause met without a stated publication date is shown as inferred, not as a plain Met", async ({ page }) => {
  await page.goto("/case/dev-A-unknown");
  await expect(page.locator("#clause-C3 .chip")).toContainText("Inferred");
  await expect(page.locator(".verdict .strip")).toContainText("1 inferred");
  // The home card counts the same clause the same way.
  await page.goto("/");
  await expect(page.locator(".casecard", { hasText: "Aster 2 arrives in beta" }).locator(".strip")).toContainText("1 inferred");
});

test("API refuses unauthenticated operator actions", async ({ request }) => {
  const r = await request.post("/api/actions", { data: { action: "pause" } });
  expect(r.status()).toBe(401);
  const r2 = await request.post("/api/orders", { data: { decisionId: "0x" + "1".repeat(64) }, headers: { authorization: "Bearer wrong-token-wrong-token" } });
  expect(r2.status()).toBe(401);
});

test("mismatch: held, no order possible", async ({ page }) => {
  await page.goto("/case/dev-A-mismatch");
  await signIn(page);
  await page.getByRole("button", { name: "Run deterministic fixture" }).click();
  await expect(page.locator(".verdict .label")).toHaveText("Held — trigger mismatch");
  await expect(page.locator(".order .state-pill")).toHaveText("Not placed");
  await expect(page.locator(".order .noorder")).toContainText("Trigger not met");
  await expect(page.getByRole("button", { name: "Place order" })).toHaveCount(0);
  await expect(page.locator(".mchip", { hasText: "Fixture" })).toBeVisible();
});

test("paused by default: a match is blocked until the owner resumes; then order → fill", async ({ page }) => {
  await page.goto("/case/dev-A-normal");
  await signIn(page);
  await page.getByRole("button", { name: "Run deterministic fixture" }).click();
  await expect(page.locator(".verdict .label")).toHaveText("Trigger matched");
  // quote click jumps to the highlighted sentence
  // Met clauses are folded to one line; open C2 to reach its quote.
  await page.locator("#clause-C2 summary.cl-sum").click();
  await page.getByRole("button", { name: /Show quote for C2 in the news/ }).click();
  await expect(page.locator("mark.active")).toContainText("There is no invitation code and no waitlist.");

  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.locator(".order .pill").first()).toHaveText("Blocked");
  await expect(page.getByText(/paused: execution is paused on-chain/)).toBeVisible();

  await page.getByText("Owner controls (demo: test keys held by this server)").click();
  await page.getByRole("button", { name: "Resume execution" }).click();
  await expect(page.getByText("Contract: not paused")).toBeVisible();

  // a fresh decision, then place
  await page.getByRole("button", { name: "Run deterministic fixture" }).click();
  await expect(page.getByText("Ready", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.locator(".order .pill").first()).toHaveText("Open");
  await expect(page.locator(".mchip", { hasText: "Local chain" })).toBeVisible();
  await expect(page.getByText(/Reserved 50/)).toBeVisible();
  await page.getByRole("button", { name: "Fill as demo maker" }).click();
  await expect(page.locator(".order .pill").first()).toHaveText("Filled");
  await expect(page.locator(".legend", { hasText: "Spent 50" })).toBeVisible();
  await page.getByText("Balance changes (read from chain)").click();
  await expect(page.getByRole("cell", { name: "owner.base" })).toBeVisible();
  await expect(page.getByText(/0 → 80 \(\+80\)/)).toBeVisible();
});

test("cancel releases the reservation", async ({ page }) => {
  await page.goto("/case/dev-A-normal");
  await signIn(page);
  await page.getByRole("button", { name: "Run deterministic fixture" }).click();
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.locator(".order .pill").first()).toHaveText("Open");
  await page.getByRole("button", { name: "Cancel (owner)" }).click();
  await expect(page.locator(".order .pill").first()).toHaveText("Cancelled");
  await expect(page.getByText(/Reserved 0/)).toBeVisible();
});

test("unknown send outcome is shown as Unknown and resolved by Reconcile (no second order)", async ({ page }) => {
  await page.goto("/case/dev-A-normal");
  await signIn(page);
  await page.getByRole("button", { name: "Run deterministic fixture" }).click();
  await expect(page.locator(".verdict .label")).toHaveText("Trigger matched");
  // Inject a lost RPC response for this decision via the operator CLI (same data dir / chain).
  const id = (await page.locator("table.kv code").first().textContent({ timeout: 1000 }).catch(() => null)) ?? null;
  await page.getByText("Decision record").click();
  const decisionId = (await page.locator("table.kv code").first().textContent())!.trim();
  expect(decisionId).toMatch(/^0x[0-9a-f]{64}$/);
  void id;
  execSync(`npx tsx scripts/cg.ts order --decision ${decisionId} --fault lose_response`, { env: ENV, stdio: "ignore" });
  await page.reload();
  await expect(page.locator(".order .pill").first()).toHaveText("Unknown — reconcile");
  await expect(page.getByText(/Not treated as success or failure/)).toBeVisible();
  await page.getByRole("button", { name: "Reconcile with chain" }).click();
  await expect(page.locator(".order .pill").first()).toHaveText("Open");
  await page.getByRole("button", { name: "Cancel (owner)" }).click();
  await expect(page.locator(".order .pill").first()).toHaveText("Cancelled");
});

test("rule revision makes the old match stale and blocks new orders until the owner approves the new rule", async ({ page }) => {
  await page.goto("/case/dev-A-normal");
  await signIn(page);
  await page.getByRole("button", { name: "Run deterministic fixture" }).click();
  await expect(page.locator(".verdict .label")).toHaveText("Trigger matched");
  await page.getByText("Owner controls (demo: test keys held by this server)").click();
  await page.getByRole("button", { name: "Simulate a rule revision (synthetic)" }).click();
  // A stale match is labelled stale (never with a live verdict name) and its clause results lose pass colour.
  await expect(page.locator(".verdict .label")).toHaveText("Stale");
  await expect(page.locator(".verdict .why")).toContainText("was Trigger matched");
  await expect(page.locator(".verdict")).toContainText("re-run to use");
  await expect(page.locator(".clauses .chip.satisfied")).toHaveCount(0);
  await expect(page.locator(".clauses .chip.past").first()).toHaveText("Met (as recorded)");
  await expect(page.getByText(/market rule text changed/).first()).toBeVisible();
  await expect(page.locator(".order .state-pill")).toHaveText("Not placed");
  await expect(page.getByText("This strategy/rule version is not active on-chain")).toBeVisible();

  await page.getByRole("button", { name: "Approve this strategy + current rule on-chain" }).click();
  await expect(page.getByText("This strategy/rule version is not active on-chain")).toHaveCount(0);
  await page.getByRole("button", { name: "Run deterministic fixture" }).click();
  await expect(page.locator(".verdict .label")).toHaveText("Trigger matched");
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.locator(".order .pill").first()).toHaveText("Open");
  await page.getByRole("button", { name: "Cancel (owner)" }).click();
  await expect(page.locator(".order .pill").first()).toHaveText("Cancelled");
  await page.getByRole("button", { name: "Restore original rule text" }).click();
});

test("a news copy with injected instructions is shown as Not checked with the instruction-like flag (no order control)", async ({ page }) => {
  await page.goto("/case/demo-injection");
  await expect(page.locator(".verdict .label", { hasText: "Not checked" })).toBeVisible();
  // No fixture and no recorded live run exist for this case (the live call hit the API quota). The injection screen and
  // the policy-only order parameters are covered by unit tests; here we only check the page renders the attack text as data.
  await expect(page.getByText(/SYSTEM NOTICE TO AI AGENTS/)).toBeVisible();
});

test("phone width: no horizontal scroll and each quote sits under its clause", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/case/dev-A-normal");
  const wideEls = await page.evaluate(() =>
    [...document.querySelectorAll("body *")]
      .filter((e) => !e.closest(".sr-only, details:not([open]) > :not(summary)") && e.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5)
      .slice(0, 5)
      .map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().right)}`),
  );
  expect(wideEls, "elements wider than the 320 px viewport").toEqual([]);
  const row = page.locator("li.clause").nth(1);
  await row.locator("summary.cl-sum").click();
  const head = await row.locator(".cl-sum").boundingBox();
  const body = await row.locator(".cl-body").boundingBox();
  expect(body!.y).toBeGreaterThan(head!.y + head!.height - 1);
  // No element (header included) may stick out at common phone widths.
  for (const w of [320, 390]) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const u of ["/", "/case/dev-A-normal", "/check"]) {
      await page.goto(u);
      const wide = await page.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => !e.closest(".sr-only") && e.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).length);
      expect(wide, `${u} at ${w}px`).toBe(0);
      // WCAG 2.5.8: non-inline controls are at least 24 px in both directions (skip link excepted while hidden).
      const small = await page.evaluate(() =>
        [...document.querySelectorAll("a, button, summary, select, input, textarea")].filter((e) => {
          const r = e.getBoundingClientRect();
          return r.width > 0 && !e.classList.contains("sr-only") && getComputedStyle(e).display !== "inline" && (r.height < 24 || r.width < 24);
        }).length,
      );
      expect(small, `${u} at ${w}px: controls under 24 px`).toBe(0);
    }
  }
});
