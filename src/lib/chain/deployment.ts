import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Hex } from "../core/types";
import { ROOT } from "../sources/cases";
import { getDoc, putDoc } from "../store/fileStore";
import type { NetworkName } from "./network";

export interface Deployment {
  network: NetworkName;
  chainId: number;
  book: Hex;
  quote: Hex;
  base: Hex;
  owner: Hex;
  agent: Hex;
  maker: Hex;
  deployedAt: string;
  txs: { action: string; hash: Hex; explorer_url?: string }[];
}

/** Hedera testnet deployments are public facts and are committed under records/; local ones live in data/. */
export function recordsPath(network: NetworkName): string {
  return path.join(ROOT, "records", "deployments", `${network}.json`);
}

export function getDeployment(network: NetworkName): Deployment | null {
  const local = getDoc<Deployment>("deployments", network);
  if (local) return local;
  const p = recordsPath(network);
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as Deployment) : null;
}

export function saveDeployment(d: Deployment): void {
  putDoc("deployments", d.network, d);
}
