import { readFileSync } from "node:fs";
export default async function () {
  try {
    process.kill(Number(readFileSync("/tmp/cg-e2e-anvil.pid", "utf8")));
  } catch {}
}
