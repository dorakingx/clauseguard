import { execSync, spawn } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";

export default async function () {
  rmSync("/tmp/cg-e2e-data", { recursive: true, force: true });
  const anvil = spawn("anvil", ["--port", "8547", "--silent"], { stdio: "ignore", detached: true });
  writeFileSync("/tmp/cg-e2e-anvil.pid", String(anvil.pid));
  anvil.unref();
  await new Promise((r) => setTimeout(r, 1500));
  const env = { ...process.env, CG_NETWORK: "local", CG_LOCAL_RPC: "http://127.0.0.1:8547", CG_DATA_DIR: "/tmp/cg-e2e-data" };
  execSync("npx tsx scripts/cg.ts deploy --yes", { env, stdio: "ignore" });
  execSync("npx tsx scripts/cg.ts setup --case dev-A-normal --yes", { env, stdio: "ignore" });
}
