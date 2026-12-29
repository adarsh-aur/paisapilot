"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  FileUp,
  Lock,
  MessageSquareText,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { CategoryIcon } from "@/components/CategoryBadge";
import { t } from "@/lib/i18n";
import { leaks, summarise } from "@/lib/analytics";
import { inr } from "@/lib/money";
import { sampleStatement } from "@/lib/sample";
import type { Category } from "@/lib/categories";

const sample = sampleStatement();
const sampleSummary = summarise(sample.txns);
const sampleLeaks = leaks(sample.txns);

const HERO_ROWS: {
  date: string;
  desc: string;
  cat: Category;
  amount: string;
  tone: string;
  flag?: string;
}[] = [
  { date: "2026-10-01", desc: "SALARY ACME TECH", cat: "income", amount: "+₹72,000", tone: "text-clear" },
  { date: "2026-10-05", desc: "NETFLIX AUTOPAY", cat: "subscriptions", amount: "-₹649", tone: "text-leak", flag: "Recurring" },
  { date: "2026-10-09", desc: "UPI SWIGGY ORDER", cat: "food", amount: "-₹1,450", tone: "text-paper" },
  { date: "2026-10-22", desc: "SMS ALERT CHARGE", cat: "bank_charges", amount: "-₹29.50", tone: "text-leak", flag: "Bank fee" },
];

const STEPS = [
  {
    step: "01",
    title: "Upload",
    body: "Drop a bank statement PDF, PNG, JPG, or CSV — or load the 3-month synthetic sample in one click.",
    icon: FileUp,
  },
  {
    step: "02",
    title: "Verify",
    body: "PaisaPilot checks opening + credits − debits = closing row by row, so nothing is silently skipped.",
    icon: ScanLine,
  },
  {
    step: "03",
    title: "Ask",
    body: "Speak or type in English, Hindi, or Bengali. Every answer links back to the exact transaction rows.",
    icon: MessageSquareText,
  },
];

const EXAMPLE_QUESTIONS = [
  {
    lang: "English",
    question: "Which recurring subscriptions should I review?",
    note: "Links to exact Netflix, Spotify & Google One rows",
  },
  {
    lang: "বাংলা",
    question: "আমার আয়, খরচ আর উদ্বৃত্ত কত?",
    note: "Reads totals in Bengali with optional audio playback",
  },
  {
    lang: "हिन्दी",
    question: "खाने पर मेरा कितना खर्च हुआ?",
    note: "Summarises food spend and 20% cut savings in Hindi",
  },
];

const SARVAM_PRODUCTS = [
  {
    name: "Document AI",
    role: "Statement & PDF extraction",
    detail: "Reads bank PDFs, statement images, and research documents without keeping the original file.",
  },
  {
    name: "Sarvam 105B",
    role: "Tool-grounded answers",
    detail: "Answers money questions in Bengali, Hindi, or English strictly from deterministic tool outputs.",
  },
  {
    name: "Sarvam Prism",
    role: "Smart categorisation",
    detail: "Classifies unclear transaction narrations when deterministic merchant rules are not enough.",
  },
  {
    name: "Saaras v4",
    role: "Multilingual voice input",
    detail: "Transcribes spoken financial questions in English, Hindi, or Bengali up to 30 seconds.",
  },
  {
    name: "Bulbul v4 Flash",
    role: "Natural voice playback",
    detail: "Reads answers aloud on demand using conversational Indian voices.",
  },
];

export default function LandingPage() {
  const { lang } = useLang();
  const reduced = useReducedMotion();

  return (
    <div className="space-y-16 lg:space-y-24">
      {/* 1. Hero */}
      <section className="grid gap-10 pt-2 lg:grid-cols-12 lg:items-center lg:gap-12 lg:pt-6">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="space-y-6 lg:col-span-7"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-edge bg-film px-3.5 py-1.5 text-[13px] font-medium text-muted shadow-xs">
            <span className="h-2 w-2 rounded-full bg-clear" aria-hidden="true" />
            <span>Every rupee reconciled · English, বাংলা & हिन्दी</span>
          </p>

          <h1 className="font-display text-[40px] font-semibold leading-[1.06] tracking-tight text-paper sm:text-[58px]">
            {t(lang, "landingHeadline")}
          </h1>

          <p className="max-w-xl text-[17px] leading-7 text-muted sm:text-[18px]">
            {t(lang, "landingPitch")}
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/xray?source=sample"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-scan px-6 text-[15px] font-semibold text-white shadow-xs transition-opacity hover:opacity-92"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{t(lang, "trySample")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/xray"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-edge bg-film px-6 text-[15px] font-medium text-paper shadow-xs transition-colors hover:border-scan/50"
            >
              <FileUp className="h-4 w-4 text-scan" aria-hidden="true" />
              <span>{t(lang, "uploadStatement")}</span>
            </Link>
          </div>

          <p className="max-w-xl text-[13px] leading-5 text-muted">
            {t(lang, "disclosure")}
          </p>
        </motion.div>

        {/* Animated statement preview */}
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          aria-label="Statement preview"
          className="relative overflow-hidden rounded-2xl border border-edge bg-film p-5 shadow-sm lg:col-span-5"
        >
          <div
            aria-hidden="true"
            className="scan-sweep pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-scan-bright shadow-[0_0_12px_rgba(13,148,136,0.45)]"
          />

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-edge pb-3.5">
            <div>
              <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-muted">
                Sample Bank · Synthetic
              </p>
              <p className="mt-0.5 font-mono text-[13px] text-paper tabular-nums">
                49 rows · Oct–Dec 2026
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-clear">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Every rupee accounted for</span>
            </span>
          </div>

          <div className="space-y-2">
            {HERO_ROWS.map((row) => (
              <div
                key={`${row.date}-${row.desc}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-edge bg-ink/60 px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <CategoryIcon category={row.cat} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[13px] font-medium text-paper">{row.desc}</p>
                      {row.flag && (
                        <span className="shrink-0 rounded-md bg-orange-100 px-1.5 py-0.5 text-[11px] font-medium text-leak">
                          {row.flag}
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[12px] text-muted tabular-nums">{row.date}</p>
                  </div>
                </div>
                <span className={`shrink-0 font-mono text-[14px] font-semibold tabular-nums ${row.tone}`}>
                  {row.amount}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* 2. 3-step Upload, Verify, Ask */}
      <section aria-labelledby="how-it-works" className="space-y-6">
        <div className="max-w-2xl">
          <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-scan">
            How PaisaPilot works
          </p>
          <h2 id="how-it-works" className="mt-1 font-display text-[28px] font-semibold tracking-tight text-paper sm:text-[34px]">
            Upload, Verify, Ask
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <article
                key={s.step}
                className="flex flex-col justify-between rounded-2xl border border-edge bg-film p-6 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-subtle text-scan">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[13px] font-medium text-muted">
                      {s.step}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-[20px] font-semibold text-paper">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-6 text-muted">{s.body}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. Feature grid with live deterministic previews */}
      <section aria-labelledby="feature-previews" className="space-y-6">
        <div className="max-w-2xl">
          <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-scan">
            Live previews on synthetic data
          </p>
          <h2 id="feature-previews" className="mt-1 font-display text-[28px] font-semibold tracking-tight text-paper sm:text-[34px]">
            Built for clarity, not guesswork
          </h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {/* Preview 1: Money Surplus */}
          <Link
            href="/money"
            className="group flex flex-col justify-between rounded-2xl border border-edge bg-film p-6 shadow-xs transition-colors hover:border-scan/40"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-paper">
                  <Wallet className="h-4 w-4 text-scan" aria-hidden="true" />
                  Money & Budgets
                </span>
                <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-scan" aria-hidden="true" />
              </div>
              <p className="mt-4 font-mono text-[32px] font-semibold tracking-tight text-clear tabular-nums">
                {inr(sampleSummary.surplus)}
              </p>
              <p className="mt-1 text-[13px] text-muted">
                3-month sample surplus · Income {inr(sampleSummary.income)} · Spend {inr(sampleSummary.spend)}
              </p>
            </div>
            <p className="mt-5 text-[13px] text-muted">
              Category breakdown, savings simulator, budgets, and printable report.
            </p>
          </Link>

          {/* Preview 2: Leaks */}
          <Link
            href="/xray?source=sample"
            className="group flex flex-col justify-between rounded-2xl border border-edge bg-film p-6 shadow-xs transition-colors hover:border-scan/40"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-paper">
                  <ScanLine className="h-4 w-4 text-leak" aria-hidden="true" />
                  Worth reviewing
                </span>
                <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-scan" aria-hidden="true" />
              </div>
              <div className="mt-4 space-y-2">
                {sampleLeaks.slice(0, 2).map((l) => (
                  <div key={l.kind} className="flex items-center justify-between rounded-xl bg-subtle/70 px-3 py-2 text-[13px]">
                    <span className="font-medium text-paper">{l.title}</span>
                    <span className="font-mono font-semibold text-leak tabular-nums">
                      {inr(l.yearlyPaise)}/yr
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-5 text-[13px] text-muted">
              Spots recurring subscriptions, food delivery, and bank fees automatically.
            </p>
          </Link>

          {/* Preview 3: Explore & Bridge */}
          <Link
            href="/bridge"
            className="group flex flex-col justify-between rounded-2xl border border-edge bg-film p-6 shadow-xs transition-colors hover:border-scan/40"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-paper">
                  <Sparkles className="h-4 w-4 text-scan" aria-hidden="true" />
                  Explore & Money Bridge
                </span>
                <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-scan" aria-hidden="true" />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {["Mutual Funds", "Verified FDs", "IPOs", "Stocks", "Bridge"].map((tag) => (
                  <span key={tag} className="rounded-lg border border-edge bg-ink px-2.5 py-1 text-[12px] font-medium text-paper">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <p className="mt-5 text-[13px] text-muted">
              Compare saving options side by side with sourced FD rates and AMFI NAVs — no advice or scores.
            </p>
          </Link>
        </div>
      </section>

      {/* 4. Example questions in three languages */}
      <section aria-labelledby="multilingual-ask" className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-scan">
              Text & Voice Q&A
            </p>
            <h2 id="multilingual-ask" className="mt-1 font-display text-[28px] font-semibold tracking-tight text-paper sm:text-[34px]">
              Ask in the language you think in
            </h2>
          </div>
          <Link
            href="/ask"
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-scan hover:underline"
          >
            <span>Try Ask PaisaPilot</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {EXAMPLE_QUESTIONS.map((item) => (
            <article
              key={item.lang}
              className="rounded-2xl border border-edge bg-film p-5 shadow-xs"
            >
              <span className="inline-block rounded-lg bg-subtle px-2.5 py-1 text-[12px] font-semibold text-scan">
                {item.lang}
              </span>
              <p className="mt-3 text-[16px] font-medium leading-6 text-paper">
                “{item.question}”
              </p>
              <p className="mt-2 text-[13px] text-muted">{item.note}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 5. The five Sarvam AI products */}
      <section aria-labelledby="sarvam-stack" className="space-y-6">
        <div className="max-w-2xl">
          <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-scan">
            Powered by Sarvam AI
          </p>
          <h2 id="sarvam-stack" className="mt-1 font-display text-[28px] font-semibold tracking-tight text-paper sm:text-[34px]">
            Five Sarvam products working together
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SARVAM_PRODUCTS.map((p) => (
            <article
              key={p.name}
              className="rounded-2xl border border-edge bg-film p-4 shadow-xs"
            >
              <h3 className="font-display text-[16px] font-semibold text-paper">{p.name}</h3>
              <p className="mt-0.5 text-[12px] font-medium text-scan">{p.role}</p>
              <p className="mt-2 text-[13px] leading-5 text-muted">{p.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 6. Privacy section */}
      <section
        aria-labelledby="privacy-promise"
        className="flex flex-col justify-between gap-6 rounded-2xl border border-edge bg-film p-6 shadow-xs sm:p-8 lg:flex-row lg:items-center"
      >
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-scan">
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>Private by design</span>
          </div>
          <h2 id="privacy-promise" className="font-display text-[24px] font-semibold text-paper">
            Your documents are never kept. Your rows stay yours.
          </h2>
          <p className="text-[14px] leading-6 text-muted">
            {t(lang, "disclosure")} Protected by Row Level Security, with one-click deletion anytime.
          </p>
        </div>
        <Link
          href="/privacy"
          className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl border border-edge bg-ink px-5 text-[14px] font-medium text-paper transition-colors hover:border-scan/50"
        >
          <ShieldCheck className="h-4 w-4 text-clear" aria-hidden="true" />
          <span>Review privacy & delete data</span>
        </Link>
      </section>

      {/* 7. Mobile-visible educational footer */}
      <p className="border-t border-edge pt-6 text-center text-[13px] text-muted lg:hidden">
        {t(lang, "educationNote")}
      </p>
    </div>
  );
}
