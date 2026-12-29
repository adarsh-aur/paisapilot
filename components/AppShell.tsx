"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Compass,
  GitBranch,
  MessageSquareText,
  ScanLine,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { FEATURES, hasExplore } from "@/lib/features";
import { LANG_OPTIONS, t } from "@/lib/i18n";
import { useLang } from "./LanguageProvider";
import { HealthBanner } from "./HealthBanner";
import { PaisaPilotLogo } from "./PaisaPilotLogo";

type NavItem = {
  href: string;
  labelKey: "navXray" | "navMoney" | "navExplore" | "navBridge" | "navAsk";
  icon: typeof ScanLine;
  match: (pathname: string) => boolean;
};

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { lang, setLang } = useLang();

  const navItems: NavItem[] = [
    { href: "/xray", labelKey: "navXray", icon: ScanLine, match: (p) => p.startsWith("/xray") },
    { href: "/money", labelKey: "navMoney", icon: Wallet, match: (p) => p.startsWith("/money") },
    ...(hasExplore()
      ? [{ href: "/explore/funds", labelKey: "navExplore" as const, icon: Compass, match: (p: string) => p.startsWith("/explore") }]
      : []),
    ...(FEATURES.bridge
      ? [{ href: "/bridge", labelKey: "navBridge" as const, icon: GitBranch, match: (p: string) => p.startsWith("/bridge") }]
      : []),
    { href: "/ask", labelKey: "navAsk", icon: MessageSquareText, match: (p) => p.startsWith("/ask") },
  ];

  const isPrivacy = pathname.startsWith("/privacy");

  return (
    <div className="min-h-screen bg-ink text-paper lg:flex">
      {/* Desktop 88px left rail */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[88px] lg:flex-col lg:items-center lg:border-r lg:border-edge lg:bg-film lg:py-4"
      >
        <Link
          href="/"
          className="mb-7 flex h-11 w-11 items-center justify-center rounded-xl transition-transform hover:scale-[1.03]"
          aria-label={t(lang, "brand")}
        >
          <PaisaPilotLogo size={38} showWordmark={false} />
        </Link>

        <nav className="flex flex-1 flex-col items-center gap-1.5">
          {navItems.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[56px] w-[72px] flex-col items-center justify-center gap-1 rounded-xl border text-[12px] font-medium transition-colors ${
                  active
                    ? "border-scan/25 bg-subtle text-scan"
                    : "border-transparent text-muted hover:bg-subtle/60 hover:text-paper"
                }`}
              >
                <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
                <span className="truncate px-1 leading-tight">{t(lang, item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>

        <Link
          href="/privacy"
          className={`flex min-h-[56px] w-[72px] flex-col items-center justify-center gap-1 rounded-xl border text-[12px] font-medium transition-colors ${
            isPrivacy
              ? "border-scan/25 bg-subtle text-scan"
              : "border-transparent text-muted hover:bg-subtle/60 hover:text-paper"
          }`}
        >
          <ShieldCheck className="h-[19px] w-[19px]" aria-hidden="true" />
          <span className="truncate px-1 leading-tight">{t(lang, "navPrivacy")}</span>
        </Link>
      </aside>

      {/* Main column */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-[88px]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-edge bg-ink/90 px-4 backdrop-blur-md lg:px-8">
          <Link
            href="/"
            className="flex min-h-[44px] items-center"
            aria-label={t(lang, "brand")}
          >
            <span className="lg:hidden">
              <PaisaPilotLogo size={32} compact />
            </span>
            <span className="hidden lg:inline-flex">
              <PaisaPilotLogo size={32} />
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Language"
              className="flex items-center rounded-xl border border-edge bg-subtle p-0.5"
            >
              {LANG_OPTIONS.map((opt) => {
                const selected = lang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code)}
                    aria-pressed={selected}
                    className={`min-h-[34px] min-w-[38px] rounded-[9px] px-2.5 text-[12px] font-medium transition-all ${
                      selected
                        ? "bg-film text-paper shadow-xs"
                        : "text-muted hover:text-paper"
                    }`}
                  >
                    {opt.short}
                  </button>
                );
              })}
            </div>

            <Link
              href="/privacy"
              className={`flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-[13px] font-medium transition-colors lg:hidden ${
                isPrivacy
                  ? "border-scan/30 bg-film text-scan shadow-xs"
                  : "border-edge bg-film text-muted hover:text-paper"
              }`}
              aria-label={t(lang, "navPrivacy")}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t(lang, "navPrivacy")}</span>
            </Link>
          </div>
        </header>

        <HealthBanner />

        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pb-24 pt-6 lg:px-8 lg:pb-14 lg:pt-8">
          {children}
        </main>

        <footer className="hidden border-t border-edge bg-film/60 px-8 py-4 text-[13px] text-muted lg:flex lg:items-center lg:justify-between">
          <span className="font-medium text-paper">{t(lang, "educationNote")}</span>
          <span>{t(lang, "disclosure")}</span>
        </footer>
      </div>

      {/* Mobile bottom bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-edge bg-film/95 px-2 py-1.5 backdrop-blur-md lg:hidden"
      >
        {navItems.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[48px] min-w-[60px] flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1.5 text-[12px] font-medium transition-colors ${
                active ? "bg-subtle text-scan" : "text-muted hover:text-paper"
              }`}
            >
              <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
              <span className="truncate leading-none">{t(lang, item.labelKey)}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
