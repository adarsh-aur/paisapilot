"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FEATURES } from "@/lib/features";

type Tab = {
  href: string;
  label: string;
  enabled: boolean;
};

export function ExploreTabs() {
  const pathname = usePathname();

  const tabs: Tab[] = [
    { href: "/explore/funds", label: "Funds", enabled: FEATURES.funds },
    { href: "/explore/fd", label: "FDs", enabled: FEATURES.fd },
    { href: "/explore/ipo", label: "IPOs", enabled: FEATURES.ipo },
    { href: "/explore/stocks", label: "Stocks", enabled: FEATURES.stocks },
  ].filter((tab) => tab.enabled);

  if (tabs.length === 0) return null;

  return (
    <div
      role="tablist"
      aria-label="Explore sections"
      className="flex flex-wrap gap-2 border-b border-edge pb-4"
    >
      {tabs.map((tab) => {
        const active = pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            role="tab"
            aria-selected={active}
            className={`inline-flex min-h-[40px] items-center rounded-xl border px-4 text-[14px] font-medium transition-colors ${
              active
                ? "border-scan/60 bg-film text-scan"
                : "border-edge bg-ink text-muted hover:border-scan/40 hover:text-paper"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
