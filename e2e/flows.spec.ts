import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
import { E2E_TOKEN } from "../playwright.config";

const ENV = { ...process.env, CG_NETWORK: "local", CG_LOCAL_RPC: "http://127.0.0.1:8547", CG_DATA_DIR: "/tmp/cg-e2e-data" };

async function signIn(page: Page) {
  await page.getByRole("button", { name: "Operator sign-in" }).click();
  await page.getByLabel("Operator token").fill(E2E_TOKEN);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Operator signed in", { exact: true })).toBeVisible();
}

test.describe.configure({ mode: "serial" });

test("first visit: samples are visible without wallet or sign-in, with honest labels", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Check the clause. Guard the order." })).toBeVisible();
  await expect(page.getByText("Test assets; no market resolution or redemption")).toBeVisible();
  await expect(page.getByText("Synthetic scenario").first()).toBeVisible();
  await page.getByRole("link", { name: /Aster 2 is now open to everyone/ }).click();
  // A recorded live-AI decision is shown as Replay, never as a fresh run, and cannot place an order.
  await expect(page.locator(".pill", { hasText: "Recorded decision (Replay)" })).toBeVisible();
  await expect(page.locator(".pill", { hasText: "Synthetic scenario" }).first()).toBeVisible();
  await expect(page.locator(".pill", { hasText: "No execution" })).toBeVisible();
  await expect(page.locator(".order .state-pill")).toHaveText(/No order — (recorded replay|decision is not current)/);
  // An expired recorded decision never shows a live verdict name or pass colour.
  if ((await page.locator(".verdict.stale").count()) > 0) {
    await expect(page.locator(".verdict .label")).toHaveText(/^(Recorded|Stale): /);
    await expect(page.locator(".clauses .chip.satisfied")).toHaveCount(0);
  }
  // Public viewers get no money or model controls.
  await expect(page.getByRole("button", { name: "Place order" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Run Live AI check" })).toHaveCount(0);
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
  await expect(page.getByText("No order — held by the trigger check")).toBeVisible();
  await expect(page.getByRole("button", { name: "Place order" })).toHaveCount(0);
  await expect(page.locator(".pill", { hasText: "Deterministic fixture" })).toBeVisible();
});

test("paused by default: a match is blocked until the owner resumes; then order → fill", async ({ page }) => {
  await page.goto("/case/dev-A-normal");
  await signIn(page);
  await page.getByRole("button", { name: "Run deterministic fixture" }).click();
  await expect(page.locator(".verdict .label")).toHaveText("Trigger matched");
  // quote click jumps to the highlighted sentence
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
  await expect(page.locator(".pill", { hasText: "Local simulation" })).toBeVisible();
  await expect(page.getByText(/Reserved 50/)).toBeVisible();
  await page.getByRole("button", { name: "Fill as demo maker" }).click();
  await expect(page.locator(".order .pill").first()).toHaveText("Filled");
  await expect(page.getByText(/Spent 50/)).toBeVisible();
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
  await expect(page.locator(".verdict .label")).toHaveText("Stale: was Trigger matched");
  await expect(page.locator(".verdict")).toContainText("can't place an order until the check is re-run");
  await expect(page.locator(".clauses .chip.satisfied")).toHaveCount(0);
  await expect(page.locator(".clauses .chip.past").first()).toHaveText("was Met");
  await expect(page.getByText(/market rule text changed/).first()).toBeVisible();
  await expect(page.getByText("No order — decision is not current")).toBeVisible();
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

test("injected instructions in the news lead to review, not an order", async ({ page }) => {
  await page.goto("/case/demo-injection");
  await expect(page.getByText("Not checked yet", { exact: true })).toBeVisible();
  // No fixture for this case: the live path is covered by a recorded run; here we check the page renders the attack text as data.
  await expect(page.getByText(/SYSTEM NOTICE TO AI AGENTS/)).toBeVisible();
});

test("phone width: no horizontal scroll and each quote sits under its clause", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/case/dev-A-normal");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(overflow).toBe(false);
  const row = page.locator("li.clause").nth(1);
  const left = await row.locator(".cl-left").boundingBox();
  const right = await row.locator(".cl-right").boundingBox();
  expect(right!.y).toBeGreaterThan(left!.y + left!.height - 1);
  // No element (header included) may stick out at common phone widths.
  for (const w of [320, 390]) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const u of ["/", "/case/dev-A-normal", "/check"]) {
      await page.goto(u);
      const wide = await page.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).length);
      expect(wide, `${u} at ${w}px`).toBe(0);
    }
  }
});
