import { defineConfig } from "@playwright/test";
import { E2E_TOKEN } from "./playwright.config";

/**
 * Records the demo video (demo/demo-video.spec.ts) at 1280×720 against the same isolated stack as the E2E suite:
 * its own Anvil (8547), its own data dir and its own server (3211), deterministic-fixture judge, Anvil dev keys.
 *   npx playwright test -c playwright.video.config.ts && sh demo/make-video.sh
 * The picture is the real app; the judge mode and the chain are whatever the mode chips on screen say.
 */
export default defineConfig({
  testDir: "demo",
  timeout: 420_000,
  workers: 1,
  reporter: [["list"]],
  outputDir: "test-results/demo-video",
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  use: {
    baseURL: "http://127.0.0.1:3211",
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    colorScheme: "light",
    video: { mode: "on", size: { width: 1280, height: 720 } },
  },
  webServer: {
    command: "npx next start -H 127.0.0.1 -p 3211",
    url: "http://127.0.0.1:3211",
    reuseExistingServer: false,
    timeout: 60_000,
    env: { CG_NETWORK: "local", CG_LOCAL_RPC: "http://127.0.0.1:8547", CG_DATA_DIR: "/tmp/cg-e2e-data", CG_OPERATOR_TOKEN: E2E_TOKEN, CG_NO_KEYCHAIN: "1", GEMINI_API_KEY: "" },
  },
});
