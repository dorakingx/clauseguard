import { execFileSync } from "node:child_process";
import { createPublicClient, createWalletClient, defineChain, http, type Chain, type PublicClient } from "viem";
import { mnemonicToAccount, privateKeyToAccount, type LocalAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import type { ExecutionMode } from "../core/types";

export type NetworkName = "local" | "hedera-testnet";

/** Mainnets are refused outright; only these two chain ids are ever used. */
const DENY = new Set([1, 295, 8453, 10, 42161, 137, 56]);

export interface Network {
  name: NetworkName;
  chain: Chain;
  chainId: number;
  rpc: string;
  executionMode: ExecutionMode;
  txUrl: (h: string) => string | undefined;
  addressUrl: (a: string) => string | undefined;
}

const anvil = defineChain({
  id: 31337,
  name: "Local Anvil",
  nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } },
  testnet: true,
});

export function getNetwork(name: NetworkName = (process.env.CG_NETWORK as NetworkName) ?? "local"): Network {
  if (name === "hedera-testnet") {
    const rpc = process.env.CG_HEDERA_RPC ?? "https://testnet.hashio.io/api";
    return {
      name,
      chain: hederaTestnet,
      chainId: 296,
      rpc,
      executionMode: "hedera_testnet",
      txUrl: (h) => `https://hashscan.io/testnet/transaction/${h}`,
      addressUrl: (a) => `https://hashscan.io/testnet/contract/${a}`,
    };
  }
  if (name === "local") {
    return { name, chain: anvil, chainId: 31337, rpc: process.env.CG_LOCAL_RPC ?? "http://127.0.0.1:8545", executionMode: "local_simulation", txUrl: () => undefined, addressUrl: () => undefined };
  }
  throw new Error(`unknown network ${name}`);
}

export function publicClientFor(n: Network): PublicClient {
  return createPublicClient({ chain: n.chain, transport: http(n.rpc, { timeout: 30_000, retryCount: 1 }) }) as PublicClient;
}

export function walletClientFor(n: Network, account: LocalAccount) {
  return createWalletClient({ chain: n.chain, account, transport: http(n.rpc, { timeout: 30_000, retryCount: 0 }) });
}

/** Called before every write: the RPC must report exactly the expected chain id. */
export async function assertNetwork(n: Network, pc: PublicClient): Promise<void> {
  const id = await pc.getChainId();
  if (DENY.has(id)) throw new Error(`Refusing: chain id ${id} is a mainnet`);
  if (id !== n.chainId) throw new Error(`Refusing: RPC reports chain id ${id}, expected ${n.chainId} (${n.name})`);
}

export type Role = "deployer" | "owner" | "agent" | "maker";

/**
 * Local Anvil uses its well-known PUBLIC development mnemonic (no value, local only).
 * Hedera testnet keys come from the macOS login Keychain (service testnet-wallet/evm/clauseguard/<role>,
 * created by the App Studio wallet kit); the deployer is the owner. Keys are never printed or written.
 */
const ANVIL_MNEMONIC = "test test test test test test test test test test test junk";
const ANVIL_INDEX: Record<Role, number> = { deployer: 0, owner: 1, agent: 2, maker: 3 };

export function accountFor(n: Network, role: Role): LocalAccount {
  if (n.name === "local") return mnemonicToAccount(ANVIL_MNEMONIC, { addressIndex: ANVIL_INDEX[role] });
  const r = role === "deployer" ? "owner" : role;
  const env = process.env[`CG_${r.toUpperCase()}_KEY`];
  let key = env;
  if (!key && process.platform === "darwin") {
    try {
      key = execFileSync("security", ["find-generic-password", "-a", process.env.USER ?? "", "-s", `testnet-wallet/evm/clauseguard/${r}`, "-w"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
    } catch {
      key = undefined;
    }
  }
  if (!key) throw new Error(`No key for role ${r} (Keychain testnet-wallet/evm/clauseguard/${r}).`);
  const hex = (key.startsWith("0x") ? key : `0x${key}`) as `0x${string}`;
  return privateKeyToAccount(hex);
}
