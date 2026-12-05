import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { OperatorBox } from "@/components/OperatorBox";
import { getNetwork } from "@/lib/chain/network";
import { NETWORK } from "@/lib/service";
import { ModeBar } from "@/components/ModeBar";
import { Inter, Inter_Tight, JetBrains_Mono } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const interTight = Inter_Tight({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-display", display: "swap" });
// Monospace is used only for hashes and addresses (below the fold): not preloaded, so the text fonts and CSS load first.
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono-g", display: "swap", preload: false });
import "./globals.css";

export const metadata: Metadata = {
  title: "ClauseGuard — Check the clause. Guard the order.",
  description: "Checks whether news matches a trading trigger you approved, with cited evidence, and only then places a capped test-token limit order on Hedera testnet.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${interTight.variable} ${mono.variable}`}>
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
            {/* Secondary action in the header on desktop (round 91, both critics): no floating button beside the answer. */}
            <Link href="/check" className="btn small hdr-own">
              Check your own text <span className="muted">· operator</span>
            </Link>
            <OperatorBox hideOn="/check" />
          </div>
        </header>
        <ModeBar
          chain={getNetwork(NETWORK).chainId === 296 ? "Hedera testnet" : "Local chain"}
          chainTitle={getNetwork(NETWORK).chainId === 296 ? "Hedera testnet (chain 296)" : "Local test chain (31337), not Hedera"}
        />
        <main id="main" className="wrap">
          {children}
        </main>
        <footer className="wrap foot">
          Test assets: no market resolution or redemption; no market result or profit promise. Caps limit test-token spending only.
        </footer>
      </body>
    </html>
  );
}
