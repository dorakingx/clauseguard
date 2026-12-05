// Renders the AI-voice disclosure label as a transparent PNG (this ffmpeg build has no drawtext filter).
const { chromium } = require(process.cwd() + "/node_modules/playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 600, height: 80 }, deviceScaleFactor: 1 });
  await p.setContent(`<html><body style="margin:0;background:transparent"><span id="l" style="display:inline-block;font:500 20px -apple-system,Helvetica,sans-serif;color:#1d2433;background:rgba(255,255,255,.85);padding:8px 12px;border-radius:6px;border:1px solid rgba(29,36,51,.15)">${process.argv[3]}</span></body></html>`);
  await p.locator("#l").screenshot({ path: process.argv[2], omitBackground: true });
  await b.close();
})();
