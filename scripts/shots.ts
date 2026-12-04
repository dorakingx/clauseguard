/** Real-browser screenshots of the running app (default http://127.0.0.1:3210) at phone and desktop widths. */
import { chromium } from "@playwright/test";
const BASE = process.env.CG_BASE ?? "http://127.0.0.1:3210";
const pages = (process.env.CG_PAGES ?? "/,/case/dev-A-normal,/case/dev-A-mismatch").split(",");
const widths = (process.env.CG_WIDTHS ?? "390,1440").split(",").map(Number);
const tag = process.env.CG_TAG ?? "draft";
const scheme = (process.env.CG_SCHEME ?? "light") as "light" | "dark";
const browser = await chromium.launch();
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 }, deviceScaleFactor: 1, colorScheme: scheme });
  const page = await ctx.newPage();
  for (const p of pages) {
    await page.goto(BASE + p, { waitUntil: "networkidle" });
    const name = `artifacts/screens/${tag}-${w}-${scheme}-${p === "/" ? "home" : p.replace(/\//g, "_").replace(/^_/, "")}.png`;
    const overflow = await page.evaluate(() => [...document.querySelectorAll("body *")].some((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5));
    await page.screenshot({ path: name, fullPage: true });
    console.log(name, overflow ? "HORIZONTAL OVERFLOW" : "ok");
  }
  await ctx.close();
}
await browser.close();
