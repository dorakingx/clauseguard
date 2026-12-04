"use client";

import { usePathname } from "next/navigation";
import { Icon } from "./icons";

/** Data and network mode, always visible and true for the page you are on. */
export function ModeBar({ chain, chainTitle }: { chain: string; chainTitle: string }) {
  const own = usePathname() === "/check";
  return (
    <div className="modebar" aria-label="Data and network on this page">
      <div className="wrap">
        <span className="notice" title="The two tokens are dedicated test ERC-20s. They are not market shares and cannot be redeemed.">
          <Icon name="token" size={16} /> Test assets
          <span className="sr-only">: no market resolution or redemption</span>
        </span>
        {own ? (
          <span title="Your pasted text, checked by the live AI model">
            <Icon name="news" size={16} /> Your text
          </span>
        ) : (
          <span title="All scenarios are synthetic">
            <Icon name="flask" size={16} /> Synthetic
          </span>
        )}
        <span title={chainTitle}>
          <Icon name="chain" size={16} /> <span className="chain-long">{chain}</span><span className="chain-short">{chain.replace(/ chain$/, "")}</span>
        </span>
      </div>
    </div>
  );
}
