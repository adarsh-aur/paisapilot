"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, FileUp } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { t } from "@/lib/i18n";

const SAMPLE_PREVIEW_ROWS = [
  { date: "2026-10-01", desc: "SALARY ACME TECH", amount: "+₹72,000", tone: "text-clear" },
  { date: "2026-10-05", desc: "NETFLIX AUTOPAY", amount: "-₹649", tone: "text-leak" },
  { date: "2026-10-09", desc: "UPI SWIGGY ORDER", amount: "-₹1,450", tone: "text-paper" },
  { date: "2026-10-22", desc: "SMS ALERT CHARGE", amount: "-₹29.50", tone: "text-leak" },
];

export default function LandingPage() {
  const { lang } = useLang();

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-8">
      <section className="space-y-6 lg:col-span-7">
        <h1 className="font-display text-[40px] font-semibold leading-[1.08] tracking-tight text-paper sm:text-[64px]">
          {t(lang, "landingHeadline")}
        </h1>
        <p className="max-w-xl text-[18px] leading-7 text-muted">
          {t(lang, "landingPitch")}
        </p>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href="/xray?source=sample"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-scan px-6 text-[15px] font-semibold text-ink transition-opacity hover:opacity-90"
          >
            <span>{t(lang, "trySample")}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/xray"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-edge bg-film px-6 text-[15px] font-medium text-paper transition-colors hover:border-scan/60"
          >
            <FileUp className="h-4 w-4 text-scan" aria-hidden="true" />
            <span>{t(lang, "uploadStatement")}</span>
          </Link>
        </div>

        <p className="max-w-xl text-[13px] leading-5 text-muted">
          {t(lang, "disclosure")}
        </p>
      </section>

      <section
        aria-label="Statement preview"
        className="relative overflow-hidden rounded-2xl border border-edge bg-film p-5 lg:col-span-5"
      >
        <div
          aria-hidden="true"
          className="scan-sweep pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-scan"
        />
        <div className="mb-4 flex items-center justify-between border-b border-edge pb-3">
          <span className="font-mono text-[13px] text-muted">
            SAMPLE BANK · SYNTHETIC
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-clear/40 bg-ink px-2.5 py-1 text-[13px] text-clear">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Verified</span>
          </span>
        </div>

        <div className="space-y-2.5">
          {SAMPLE_PREVIEW_ROWS.map((row) => (
            <div
              key={`${row.date}-${row.desc}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-edge bg-ink px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-paper">{row.desc}</p>
                <p className="font-mono text-[13px] text-muted tabular-nums">{row.date}</p>
              </div>
              <span className={`shrink-0 font-mono text-[15px] tabular-nums ${row.tone}`}>
                {row.amount}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
