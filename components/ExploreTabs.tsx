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
      className="inline-flex flex-wrap gap-1 rounded-2xl border border-edge bg-subtle p-1"
    >
      {tabs.map((tab) => {
        const active = pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            role="tab"
            aria-selected={active}
            className={`inline-flex min-h-[38px] items-center rounded-xl px-4 text-[14px] font-medium transition-all ${
              active
                ? "bg-film text-paper shadow-xs"
                : "text-muted hover:text-paper"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
