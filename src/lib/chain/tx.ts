import { BaseError, ContractFunctionRevertedError, decodeFunctionData, encodeFunctionData, keccak256, type Abi, type PublicClient } from "viem";
import type { LocalAccount } from "viem/accounts";
import type { Hex } from "../core/types";
import { assertNetwork, type Network } from "./network";

export type SendOutcome =
  | { status: "simulation_failed"; error: string }
  | { status: "verify_failed"; error: string }
  | { status: "success" | "reverted"; hash: Hex; blockNumber: bigint; gasUsed: bigint }
  | { status: "unknown"; hash: Hex | null; error: string };

/** Revert name if the error carries one (e.g. "EpochMismatch"), else a short message. */
export function revertName(e: unknown): string {
  if (e instanceof BaseError) {
    const r = e.walk((x) => x instanceof ContractFunctionRevertedError) as ContractFunctionRevertedError | null;
    if (r?.data?.errorName) return r.data.errorName;
    return e.shortMessage;
  }
  return String((e as any)?.message ?? e).slice(0, 200);
}

function sameValue(a: unknown, b: unknown): boolean {
  if (typeof a === "bigint" || typeof b === "bigint") return BigInt(a as any) === BigInt(b as any);
  if (typeof a === "string" && typeof b === "string") return a.toLowerCase() === b.toLowerCase();
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => sameValue(x, b[i]));
  if (a && b && typeof a === "object" && typeof b === "object") {
    const ka = Object.keys(a as object).sort();
    const kb = Object.keys(b as object).sort();
    return sameValue(ka, kb) && ka.every((k) => sameValue((a as any)[k], (b as any)[k]));
  }
  return a === b;
}

/**
 * simulate → independent verify → sign → persist hash → broadcast → receipt.
 * - The calldata is decoded back and compared with the intended call (function + every argument + target).
 * - The tx hash is computed from the signed bytes and handed to `onSigned` BEFORE broadcast, so a crash or
 *   a lost RPC response still leaves a hash to look up. Signed bytes are never persisted or logged.
 * - A missing receipt is "unknown", never success or failure. No automatic resend here.
 */
export async function sendVerified(input: {
  network: Network;
  pc: PublicClient;
  account: LocalAccount;
  address: Hex;
  expectedAddress: Hex;
  abi: Abi;
  functionName: string;
  args: readonly unknown[];
  onSigned?: (hash: Hex, eoaNonce: number) => void | Promise<void>;
  receiptTimeoutMs?: number;
  fault?: "after_sign_before_send" | "lose_response";
}): Promise<SendOutcome> {
  const { network, pc, account, abi, functionName, args } = input;
  await assertNetwork(network, pc);
  if (input.address.toLowerCase() !== input.expectedAddress.toLowerCase()) return { status: "verify_failed", error: "target is not the deployed contract" };

  try {
    await pc.simulateContract({ address: input.address, abi, functionName, args, account } as any);
  } catch (e) {
    return { status: "simulation_failed", error: revertName(e) };
  }

  const data = encodeFunctionData({ abi, functionName, args } as any);
  const decoded = decodeFunctionData({ abi, data }) as { functionName: string; args?: readonly unknown[] };
  if (decoded.functionName !== functionName || !sameValue(decoded.args ?? [], args)) {
    return { status: "verify_failed", error: "decoded calldata differs from the intended call" };
  }

  const gas = ((await pc.estimateGas({ account: account.address, to: input.address, data })) * 12n) / 10n;
  const gasPrice = ((await pc.getGasPrice()) * 11n) / 10n;
  const nonce = await pc.getTransactionCount({ address: account.address, blockTag: "pending" });
  const signed = await account.signTransaction!({ to: input.address, data, gas, gasPrice, nonce, chainId: network.chainId, type: "legacy", value: 0n });
  const hash = keccak256(signed) as Hex;
  await input.onSigned?.(hash, nonce);
  if (input.fault === "after_sign_before_send") throw new Error("FAULT_INJECTED: process stopped after signing, before broadcast");

  try {
    await pc.sendRawTransaction({ serializedTransaction: signed });
  } catch (e) {
    // Could have reached the network anyway (e.g. timeout); the hash decides later.
    return { status: "unknown", hash, error: `broadcast error: ${revertName(e)}` };
  }
  if (input.fault === "lose_response") return { status: "unknown", hash, error: "FAULT_INJECTED: response lost after broadcast" };
  try {
    const rc = await pc.waitForTransactionReceipt({ hash, timeout: input.receiptTimeoutMs ?? 90_000, pollingInterval: 1500 });
    return { status: rc.status === "success" ? "success" : "reverted", hash, blockNumber: rc.blockNumber, gasUsed: rc.gasUsed };
  } catch (e) {
    return { status: "unknown", hash, error: `no receipt yet: ${revertName(e)}` };
  }
}

/** Look up a previously signed hash. null = not found (yet). */
export async function lookupReceipt(pc: PublicClient, hash: Hex) {
  try {
    const rc = await pc.getTransactionReceipt({ hash });
    return { status: rc.status === "success" ? ("success" as const) : ("reverted" as const), blockNumber: rc.blockNumber, gasUsed: rc.gasUsed };
  } catch {
    return null;
  }
}
