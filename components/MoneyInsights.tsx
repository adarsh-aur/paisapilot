"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  Printer,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useLang } from "./LanguageProvider";
import {
  BUDGETS_STORAGE_KEY,
  budgetStatus,
  moneyMetrics,
  monthEndEstimate,
  monthStory,
  upcomingBills,
  worthChecking,
} from "@/lib/insights";
import type { Category } from "@/lib/categories";
import type { Lang } from "@/lib/i18n";
import { inr } from "@/lib/money";
import type { Txn } from "@/lib/types";

const LABELS: Record<
  Lang,
  {
    storyTitle: string;
    savingsRate: string;
    avgDaily: string;
    momTitle: string;
    budgetsTitle: string;
    budgetsSub: string;
    warn80: string;
    over100: string;
    projOver: string;
    checkTitle: string;
    checkSub: string;
    checkEmpty: string;
    dup: string;
    bankCharge: string;
    spike: string;
    billsTitle: string;
    billsSub: string;
    billsEmpty: string;
    dueAround: string;
    estimateTitle: string;
    estimateNote: string;
    reportBtn: string;
    budgetPlaceholder: string;
  }
> = {
  "en-IN": {
    storyTitle: "Where did my money go",
    savingsRate: "Savings rate",
    avgDaily: "Average daily spend",
    momTitle: "Month-over-month change",
    budgetsTitle: "Monthly budgets",
    budgetsSub: "Saved in this browser only and cleared if you delete all data.",
    warn80: "80% warning",
    over100: "Over budget",
    projOver: "Projected overrun",
    checkTitle: "Worth checking",
    checkSub: "Items flagged for review from your statement patterns. Not a fraud determination.",
    checkEmpty: "No possible duplicates, bank charges, or unusual spikes found.",
    dup: "Possible duplicate to review",
    bankCharge: "Bank charge to review",
    spike: "Unusual spike to review",
    billsTitle: "Upcoming bills & subscriptions",
    billsSub: "Estimated from recurring monthly payments and recent price changes.",
    billsEmpty: "No recurring monthly bills detected yet.",
    dueAround: "Next est.",
    estimateTitle: "Month-end balance estimate",
    estimateNote: "Estimate only: latest balance minus remaining days at average daily spend and upcoming bills.",
    reportBtn: "Printable report",
    budgetPlaceholder: "Budget ₹",
  },
  "hi-IN": {
    storyTitle: "मेरा पैसा कहाँ गया",
    savingsRate: "बचत दर",
    avgDaily: "औसत दैनिक खर्च",
    momTitle: "पिछले महीने से बदलाव",
    budgetsTitle: "मासिक बजट",
    budgetsSub: "केवल इस ब्राउज़र में सहेजा जाता है और 'सभी डेटा हटाएँ' पर मिट जाता है।",
    warn80: "80% चेतावनी",
    over100: "बजट से अधिक",
    projOver: "अनुमानित अधिक खर्च",
    checkTitle: "जाँचने योग्य चीज़ें",
    checkSub: "समीक्षा के लिए चिह्नित लेनदेन। यह धोखाधड़ी का निर्णय नहीं है।",
    checkEmpty: "कोई संभावित डुप्लिकेट, बैंक शुल्क या असामान्य खर्च नहीं मिला।",
    dup: "समीक्षा हेतु संभावित डुप्लिकेट",
    bankCharge: "समीक्षा हेतु बैंक शुल्क",
    spike: "समीक्षा हेतु असामान्य खर्च",
    billsTitle: "आगामी बिल और सब्सक्रिप्शन",
    billsSub: "आवर्ती मासिक भुगतानों और हाल के मूल्य बदलावों से अनुमानित।",
    billsEmpty: "अभी कोई आवर्ती मासिक बिल नहीं मिला।",
    dueAround: "अगली अनुमानित तिथि",
    estimateTitle: "माह-अंत बैलेंस अनुमान",
    estimateNote: "केवल अनुमान: अंतिम बैलेंस से शेष दिनों का औसत खर्च और आगामी बिल घटाकर।",
    reportBtn: "प्रिंट करने योग्य रिपोर्ट",
    budgetPlaceholder: "बजट ₹",
  },
  "bn-IN": {
    storyTitle: "আমার টাকা কোথায় গেল",
    savingsRate: "সঞ্চয়ের হার",
    avgDaily: "দৈনিক গড় খরচ",
    momTitle: "আগের মাসের তুলনায় পরিবর্তন",
    budgetsTitle: "মাসিক বাজেট",
    budgetsSub: "শুধু এই ব্রাউজারে সংরক্ষিত থাকে এবং সব ডেটা মুছলে এটিও মুছে যায়।",
    warn80: "৮০% সতর্কতা",
    over100: "বাজেটের বেশি",
    projOver: "সম্ভাব্য অতিরিক্ত খরচ",
    checkTitle: "দেখে নেওয়া দরকার",
    checkSub: "পর্যালোচনার জন্য চিহ্নিত লেনদেন। এটি কোনো জালিয়াতির সিদ্ধান্ত নয়।",
    checkEmpty: "কোনো সম্ভাব্য ডুপ্লিকেট, ব্যাংক চার্জ বা অস্বাভাবিক খরচ পাওয়া যায়নি।",
    dup: "পর্যালোচনার জন্য সম্ভাব্য ডুপ্লিকেট",
    bankCharge: "পর্যালোচনার জন্য ব্যাংক চার্জ",
    spike: "পর্যালোচনার জন্য অস্বাভাবিক খরচ",
    billsTitle: "আসন্ন বিল ও সাবস্ক্রিপশন",
    billsSub: "নিয়মিত মাসিক পেমেন্ট ও সাম্প্রতিক দামের পরিবর্তন থেকে হিসাব করা।",
    billsEmpty: "এখনও কোনো নিয়মিত মাসিক বিল পাওয়া যায়নি।",
    dueAround: "পরবর্তী সম্ভাব্য",
    estimateTitle: "মাস শেষে ব্যালেন্সের অনুমান",
    estimateNote: "শুধুমাত্র অনুমান: শেষ ব্যালেন্স থেকে বাকি দিনের গড় খরচ ও আসন্ন বিল বাদ দিয়ে।",
    reportBtn: "প্রিন্টযোগ্য রিপোর্ট",
    budgetPlaceholder: "বাজেট ₹",
  },
};

const BUDGET_CATS: Category[] = [
  "food",
  "groceries",
  "transport",
  "shopping",
  "entertainment",
  "subscriptions",
];

function buildStoryParagraph(lang: Lang, story: NonNullable<ReturnType<typeof monthStory>>) {
  const top = story.topCategories
    .map((c) => `${c.category.replace("_", " ")} (${inr(c.paise)})`)
    .join(", ");

  if (lang === "hi-IN") {
    return `${story.month} में आपकी आय ${inr(story.incomePaise)} और खर्च ${inr(story.spendPaise)} रहा। सबसे बड़े 3 खर्च: ${top || "कोई नहीं"}। ${story.recurringCount} आवर्ती भुगतानों का अनुमानित मासिक कुल ${inr(story.recurringTotalPaise)} है और बैंक शुल्क ${inr(story.bankChargesPaise)} रहा।${story.foodMonthlyPaise > 0 ? ` खाने की डिलीवरी/डाइनिंग 20% कम करने पर लगभग ${inr(story.foodCut20Paise)}/माह (${inr(story.foodCut20YearlyPaise)}/वर्ष) की बचत होगी।` : ""}`;
  }
  if (lang === "bn-IN") {
    return `${story.month} মাসে আপনার আয় ছিল ${inr(story.incomePaise)} এবং খরচ ${inr(story.spendPaise)}। শীর্ষ ৩টি খরচ: ${top || "নেই"}। ${story.recurringCount}টি নিয়মিত পেমেন্টের আনুমানিক মাসিক মোট ${inr(story.recurringTotalPaise)} এবং ব্যাংক চার্জ ছিল ${inr(story.bankChargesPaise)}।${story.foodMonthlyPaise > 0 ? ` খাবার ডেলিভারি/ডাইনিং ২০% কমালে প্রায় ${inr(story.foodCut20Paise)}/মাস (${inr(story.foodCut20YearlyPaise)}/বছর) সাশ্রয় হতে পারে।` : ""}`;
  }
  return `In ${story.month}, you earned ${inr(story.incomePaise)} and spent ${inr(story.spendPaise)}. Your top 3 spending categories were ${top || "none yet"}. You have ${story.recurringCount} recurring monthly payments totalling ${inr(story.recurringTotalPaise)}, and bank charges of ${inr(story.bankChargesPaise)}.${story.foodMonthlyPaise > 0 ? ` Cutting food delivery and dining by 20% would save about ${inr(story.foodCut20Paise)}/month (${inr(story.foodCut20YearlyPaise)}/year).` : ""}`;
}

export function MoneyInsights({
  txns,
  closingPaise,
}: {
  txns: Txn[];
  closingPaise: number | null;
}) {
  const { lang } = useLang();
  const l = LABELS[lang];

  const [budgets, setBudgets] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(BUDGETS_STORAGE_KEY);
      if (raw) setBudgets(JSON.parse(raw) as Record<string, number>);
    } catch {}
  }, []);

  const setBudgetRupees = (cat: string, val: string) => {
    const rupees = Math.max(0, Math.round(Number(val) || 0));
    setBudgets((prev) => {
      const next = { ...prev, [cat]: rupees * 100 };
      try {
        window.localStorage.setItem(BUDGETS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const story = useMemo(() => monthStory(txns), [txns]);
  const metrics = useMemo(() => moneyMetrics(txns), [txns]);
  const checks = useMemo(() => worthChecking(txns), [txns]);
  const bills = useMemo(() => upcomingBills(txns), [txns]);
  const estimate = useMemo(() => monthEndEstimate(txns, closingPaise), [txns, closingPaise]);

  if (!story) return null;

  const latestCatSpend = new Map(metrics.momByCategory.map((m) => [m.category, m.currentPaise]));

  return (
    <div className="space-y-6">
      {/* 1. Plain-language monthly story */}
      <section className="rounded-2xl border border-scan/25 bg-film p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-scan">
              Monthly snapshot · {story.month}
            </p>
            <h2 className="mt-1 font-display text-[20px] font-semibold text-paper">
              {l.storyTitle}
            </h2>
            <p className="mt-2 max-w-3xl text-[15px] leading-6 text-paper">
              {buildStoryParagraph(lang, story)}
            </p>
          </div>
          <Link
            href="/money/report"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-edge bg-ink px-3.5 text-[13px] font-medium text-paper hover:border-scan/50"
          >
            <Printer className="h-4 w-4 text-scan" aria-hidden="true" />
            <span>{l.reportBtn}</span>
          </Link>
        </div>
      </section>

      {/* 2. Savings rate, avg daily spend, MoM change */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="grid grid-cols-2 gap-3 lg:col-span-5">
          <div className="rounded-2xl border border-edge bg-film p-4 shadow-xs">
            <p className="text-[13px] text-muted">{l.savingsRate}</p>
            <p className="mt-1 font-mono text-[26px] font-semibold text-clear tabular-nums">
              {metrics.savingsRatePct === null ? "—" : `${metrics.savingsRatePct.toFixed(1)}%`}
            </p>
          </div>
          <div className="rounded-2xl border border-edge bg-film p-4 shadow-xs">
            <p className="text-[13px] text-muted">{l.avgDaily}</p>
            <p className="mt-1 font-mono text-[26px] font-semibold text-paper tabular-nums">
              {inr(metrics.avgDailySpendPaise)}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-edge bg-film p-4 shadow-xs lg:col-span-7">
          <h3 className="font-display text-[16px] font-semibold text-paper">
            {l.momTitle}
            {metrics.prevMonth ? ` (${metrics.prevMonth} → ${metrics.latestMonth})` : ""}
          </h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {metrics.momByCategory.slice(0, 6).map((m) => {
              const up = m.diffPaise > 0;
              return (
                <div
                  key={m.category}
                  className="flex items-center justify-between gap-2 rounded-xl bg-subtle/70 px-3 py-2 text-[13px]"
                >
                  <span className="capitalize text-paper">{m.category.replace("_", " ")}</span>
                  <span
                    className={`inline-flex items-center gap-1 font-mono font-medium tabular-nums ${
                      up ? "text-leak" : "text-clear"
                    }`}
                  >
                    {up ? (
                      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {m.pctChange === null
                      ? `${up ? "+" : ""}${inr(m.diffPaise)}`
                      : `${up ? "+" : ""}${m.pctChange}%`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Monthly budgets per category */}
      <section className="rounded-2xl border border-edge bg-film p-5 shadow-xs">
        <h2 className="font-display text-[18px] font-semibold text-paper">{l.budgetsTitle}</h2>
        <p className="mt-0.5 text-[13px] text-muted">{l.budgetsSub}</p>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {BUDGET_CATS.map((cat) => {
            const spentPaise = latestCatSpend.get(cat) ?? 0;
            const budgetPaise = budgets[cat] ?? 0;
            const status = budgetStatus(
              spentPaise,
              budgetPaise,
              metrics.daysElapsed,
              metrics.totalDaysInMonth
            );
            const barWidth = budgetPaise > 0 ? Math.min(100, status.pct) : 0;
            const barColor =
              status.level === "over" || status.level === "warning"
                ? "bg-leak"
                : status.level === "projected_overrun"
                  ? "bg-gold"
                  : "bg-clear";

            return (
              <div key={cat} className="rounded-xl border border-edge bg-ink/60 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={`budget-${cat}`} className="text-[14px] font-medium capitalize text-paper">
                    {cat.replace("_", " ")}
                  </label>
                  <input
                    id={`budget-${cat}`}
                    type="number"
                    min="0"
                    step="100"
                    value={budgetPaise > 0 ? Math.round(budgetPaise / 100) : ""}
                    placeholder={l.budgetPlaceholder}
                    onChange={(e) => setBudgetRupees(cat, e.target.value)}
                    className="min-h-[36px] w-28 rounded-lg border border-edge bg-film px-2.5 text-right font-mono text-[13px] text-paper tabular-nums placeholder:font-sans placeholder:text-muted"
                  />
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-subtle">
                  <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${barWidth}%` }} />
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
                  <span className="font-mono tabular-nums">
                    {inr(spentPaise)}
                    {budgetPaise > 0 ? ` / ${inr(budgetPaise)} (${status.pct}%)` : ""}
                  </span>
                  {budgetPaise > 0 && status.level === "over" && (
                    <span className="font-semibold text-leak">{l.over100}</span>
                  )}
                  {budgetPaise > 0 && status.level === "warning" && (
                    <span className="font-semibold text-leak">{l.warn80}</span>
                  )}
                  {budgetPaise > 0 && status.level === "projected_overrun" && (
                    <span className="font-semibold text-gold">
                      {l.projOver}: +{inr(status.projectedOverrunPaise)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Worth checking + 5. Upcoming bills & month-end estimate */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-edge bg-film p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-leak" aria-hidden="true" />
            <h2 className="font-display text-[18px] font-semibold text-paper">{l.checkTitle}</h2>
          </div>
          <p className="mt-0.5 text-[13px] text-muted">{l.checkSub}</p>

          <div className="mt-4 space-y-2.5">
            {checks.length === 0 ? (
              <p className="rounded-xl bg-subtle/60 p-4 text-[13px] text-muted">
                {l.checkEmpty}
              </p>
            ) : (
              checks.map((item, idx) => (
                <div
                  key={`${item.kind}-${item.rows.join("-")}-${idx}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50/50 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-leak">
                      {item.kind === "duplicate"
                        ? l.dup
                        : item.kind === "bank_charge"
                          ? l.bankCharge
                          : l.spike}
                    </p>
                    <p className="truncate text-[14px] font-medium text-paper">{item.merchant}</p>
                    <p className="font-mono text-[12px] text-muted tabular-nums">
                      Row {item.rows.join(", ")} · {item.detail}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[14px] font-semibold text-paper tabular-nums">
                    {inr(item.amountPaise)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-4">
          {estimate && (
            <div className="rounded-2xl border border-edge bg-film p-5 shadow-xs">
              <p className="text-[13px] font-medium text-muted">{l.estimateTitle}</p>
              <p className="mt-1 font-mono text-[30px] font-semibold text-scan tabular-nums">
                {inr(estimate.estimatedBalancePaise)}
              </p>
              <p className="mt-1.5 text-[12px] leading-5 text-muted">{l.estimateNote}</p>
            </div>
          )}

          <div className="rounded-2xl border border-edge bg-film p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-scan" aria-hidden="true" />
              <h2 className="font-display text-[18px] font-semibold text-paper">{l.billsTitle}</h2>
            </div>
            <p className="mt-0.5 text-[13px] text-muted">{l.billsSub}</p>

            <div className="mt-4 space-y-2.5">
              {bills.length === 0 ? (
                <p className="rounded-xl bg-subtle/60 p-4 text-[13px] text-muted">
                  {l.billsEmpty}
                </p>
              ) : (
                bills.map((b) => (
                  <div
                    key={b.merchant}
                    className="flex items-center justify-between gap-3 rounded-xl bg-ink/60 px-3.5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-paper">{b.merchant}</p>
                      <p className="font-mono text-[12px] text-muted tabular-nums">
                        {l.dueAround}: {b.nextDueDate}
                        {b.priceChangePaise !== 0
                          ? ` · ${b.priceChangePaise > 0 ? "+" : ""}${inr(b.priceChangePaise)}`
                          : ""}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[14px] font-semibold text-paper tabular-nums">
                      {inr(b.monthlyPaise)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
