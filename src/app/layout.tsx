import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { OperatorBox } from "@/components/OperatorBox";
import { getNetwork } from "@/lib/chain/network";
import { NETWORK } from "@/lib/service";
import { Icon } from "@/components/icons";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClauseGuard — Check the clause. Guard the order.",
  description: "Checks whether news matches a trading trigger you approved, with cited evidence, and only then places a capped test-token limit order on Hedera testnet.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="sr-only" href="#main">
          Skip to content
        </a>
        <header className="topbar">
          <div className="wrap">
            <Link href="/" className="brand" aria-label="ClauseGuard home">
              <Logo />
              ClauseGuard
            </Link>
            <span className="spacer" />
            <OperatorBox />
          </div>
        </header>
        <div className="modebar" aria-label="Data and network on this server">
          <div className="wrap">
            <span className="notice" title="The two tokens are dedicated test ERC-20s. They are not market shares and cannot be redeemed.">
              <Icon name="token" size={16} /> Test assets
              <span className="sr-only">: no market resolution or redemption</span>
            </span>
            <span title="All scenarios are synthetic">
              <Icon name="flask" size={16} /> Synthetic
            </span>
            <span title={getNetwork(NETWORK).chainId === 296 ? "Hedera testnet (chain 296)" : "Local test chain (31337), not Hedera"}>
              <Icon name="chain" size={16} /> {getNetwork(NETWORK).chainId === 296 ? "Hedera testnet" : "Local chain"}
            </span>
          </div>
        </div>
        <main id="main" className="wrap">
          {children}
        </main>
        <footer className="wrap foot">
          Test assets: no market resolution or redemption. ClauseGuard checks documents against a strategy you approved. It does not verify that news is true, does not know the final market result and does not
          promise profit. On-chain caps limit test-token spending only (not gas or AI costs).
        </footer>
      </body>
    </html>
  );
}
