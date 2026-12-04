import type { PublicClient } from "viem";
import type { Hex, OrderChainStatus } from "../core/types";
import type { ChainView } from "../core/preflight";
import { bookAbi, tokenAbi } from "./artifacts";
import type { Deployment } from "./deployment";

export const STATUS: OrderChainStatus[] = ["None", "Open", "Filled", "Cancelled", "Expired"];

export interface Ledger {
  read_at: string;
  block: string;
  chainId: number;
  epoch: string;
  paused: boolean;
  free: string;
  reserved: string;
  spent: string;
  totalDeposited: string;
  totalWithdrawn: string;
  untracked: string;
  policy: { marketId: Hex; strategyHash: Hex; ruleHash: Hex; totalCap: string; perOrderCap: string; maxPriceNum: string; maxPriceDen: string; maxTtl: string; agent: Hex; maker: Hex };
  balances: Record<string, string>; // "owner.quote", "owner.base", "maker.quote", "maker.base", "book.quote"
}

const r = (pc: PublicClient, address: Hex, functionName: string, args: readonly unknown[] = []) =>
  pc.readContract({ address, abi: bookAbi as any, functionName, args } as any) as Promise<any>;
const bal = (pc: PublicClient, token: Hex, who: Hex) => pc.readContract({ address: token, abi: tokenAbi, functionName: "balanceOf", args: [who] }) as Promise<bigint>;

export async function readLedger(pc: PublicClient, d: Deployment): Promise<Ledger> {
  const block = await pc.getBlockNumber();
  const [epoch, paused, free, reserved, spent, dep, wd, untracked, pol, oq, ob, mq, mb, bq] = await Promise.all([
    r(pc, d.book, "epoch"),
    r(pc, d.book, "paused"),
    r(pc, d.book, "freeBalance"),
    r(pc, d.book, "reserved"),
    r(pc, d.book, "spent"),
    r(pc, d.book, "totalDeposited"),
    r(pc, d.book, "totalWithdrawn"),
    r(pc, d.book, "untrackedQuote"),
    r(pc, d.book, "policy"),
    bal(pc, d.quote, d.owner),
    bal(pc, d.base, d.owner),
    bal(pc, d.quote, d.maker),
    bal(pc, d.base, d.maker),
    bal(pc, d.quote, d.book),
  ]);
  return {
    read_at: new Date().toISOString(),
    block: block.toString(),
    chainId: d.chainId,
    epoch: epoch.toString(),
    paused,
    free: free.toString(),
    reserved: reserved.toString(),
    spent: spent.toString(),
    totalDeposited: dep.toString(),
    totalWithdrawn: wd.toString(),
    untracked: untracked.toString(),
    policy: {
      marketId: pol.marketId,
      strategyHash: pol.strategyHash,
      ruleHash: pol.ruleHash,
      totalCap: pol.totalCap.toString(),
      perOrderCap: pol.perOrderCap.toString(),
      maxPriceNum: pol.maxPriceNum.toString(),
      maxPriceDen: pol.maxPriceDen.toString(),
      maxTtl: pol.maxTtl.toString(),
      agent: pol.agent,
      maker: pol.maker,
    },
    balances: { "owner.quote": oq.toString(), "owner.base": ob.toString(), "maker.quote": mq.toString(), "maker.base": mb.toString(), "book.quote": bq.toString() },
  };
}

export async function readChainView(pc: PublicClient, d: Deployment, nonce: bigint, decisionId: Hex): Promise<ChainView> {
  const [chainId, epoch, paused, pol, free, reserved, spent, nonceUsed, existing] = await Promise.all([
    pc.getChainId(),
    r(pc, d.book, "epoch"),
    r(pc, d.book, "paused"),
    r(pc, d.book, "policy"),
    r(pc, d.book, "freeBalance"),
    r(pc, d.book, "reserved"),
    r(pc, d.book, "spent"),
    r(pc, d.book, "nonceUsed", [nonce]),
    r(pc, d.book, "orderIdByDecision", [decisionId]),
  ]);
  return {
    chainId,
    epoch,
    paused,
    policy: { ...pol },
    freeBalance: free,
    reserved,
    spent,
    nonceUsed,
    existingOrderForDecision: existing === `0x${"0".repeat(64)}` ? null : existing,
  };
}

export async function readOrder(pc: PublicClient, d: Deployment, orderId: Hex) {
  const o = await r(pc, d.book, "getOrder", [orderId]);
  return { status: STATUS[Number(o.status)] ?? "None", epoch: o.epoch.toString(), expiry: o.expiry.toString(), quoteAmount: o.quoteAmount.toString(), baseAmount: o.baseAmount.toString(), nonce: o.nonce.toString(), decisionId: o.decisionId as Hex, evidenceDigest: o.evidenceDigest as Hex };
}

export async function orderIdForDecision(pc: PublicClient, d: Deployment, decisionId: Hex): Promise<Hex | null> {
  const id = (await r(pc, d.book, "orderIdByDecision", [decisionId])) as Hex;
  return id === `0x${"0".repeat(64)}` ? null : id;
}
