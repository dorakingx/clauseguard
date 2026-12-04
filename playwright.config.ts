import { defineConfig } from "@playwright/test";

/**
 * UI E2E against an isolated stack: its own Anvil (8547), its own data dir and its own server (3211).
 * The judge runs in "Deterministic fixture" mode (no model spend) and signing uses Anvil's public dev keys:
 * this is the mock-wallet / local-simulation evidence tier, not Hedera testnet and not a browser wallet.
 */
const DATA = "/tmp/cg-e2e-data";
export const E2E_TOKEN = "e2e-operator-token-0123456789abcdef";
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  workers: 1,
  reporter: [["list"]],
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  use: { baseURL: "http://127.0.0.1:3211", viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 },
  webServer: {
    command: "npx next start -H 127.0.0.1 -p 3211",
    url: "http://127.0.0.1:3211",
    reuseExistingServer: false,
    timeout: 60_000,
    env: { CG_NETWORK: "local", CG_LOCAL_RPC: "http://127.0.0.1:8547", CG_DATA_DIR: DATA, CG_OPERATOR_TOKEN: E2E_TOKEN, CG_NO_KEYCHAIN: "1", GEMINI_API_KEY: "" },
  },
});
