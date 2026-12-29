"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowLeft, Printer } from "lucide-react";
import { useStatement } from "@/components/StatementProvider";
import { useLang } from "@/components/LanguageProvider";
import { reconcile, summarise } from "@/lib/analytics";
import {
  moneyMetrics,
  monthEndEstimate,
  monthStory,
  upcomingBills,
  worthChecking,
} from "@/lib/insights";
import { inr } from "@/lib/money";

export default function MoneyReportPage() {
  const { lang } = useLang();
  const { doc, txns } = useStatement();

  const hasData = doc && (doc.status === "ready" || doc.status === "partial") && txns.length > 0;
  const recon = useMemo(
    () => (doc ? reconcile(txns, doc.opening_paise, doc.closing_paise) : null),
    [doc, txns]
  );
  const summary = useMemo(() => summarise(txns), [txns]);
  const story = useMemo(() => monthStory(txns), [txns]);
  const metrics = useMemo(() => moneyMetrics(txns), [txns]);
  const bills = useMemo(() => upcomingBills(txns), [txns]);
  const checks = useMemo(() => worthChecking(txns), [txns]);
  const estimate = useMemo(
    () => monthEndEstimate(txns, doc?.closing_paise ?? null),
    [txns, doc?.closing_paise]
  );

  if (!hasData || !story || !recon) {
    return (
      <section className="rounded-2xl border border-edge bg-film p-8 text-center">
        <h1 className="font-display text-[24px] font-semibold text-paper">Money Report</h1>
        <p className="mt-2 text-[14px] text-muted">
          Load a statement first to generate a printable report.
        </p>
        <Link
          href="/money"
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-scan px-5 text-[14px] font-semibold text-white"
        >
          Back to Money
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/money"
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-edge bg-film px-4 text-[13px] font-medium text-paper hover:border-scan/60"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Money</span>
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-scan px-5 text-[14px] font-semibold text-white shadow-xs hover:opacity-92"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Print / Save as PDF</span>
        </button>
      </div>

      <article className="print-card space-y-6 rounded-2xl border border-edge bg-film p-6 sm:p-8">
        <header className="border-b border-edge pb-4">
          <p className="print-muted font-mono text-[12px] uppercase tracking-wider text-muted">
            PaisaPilot · {lang} · Educational Report
          </p>
          <h1 className="mt-1 font-display text-[28px] font-semibold text-paper">
            {doc.bank_name || doc.file_name} — {story.month}
          </h1>
          <p className="print-muted mt-1 text-[13px] text-muted">
            Balance check:{" "}
            {recon.status === "verified"
              ? "Every rupee accounted for"
              : recon.status === "mismatch"
                ? `Mismatch (${recon.differencePaise === null ? "—" : inr(recon.differencePaise)})`
                : "No balance column"}
            {" · "}
            {txns.length} rows
          </p>
        </header>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="print-card rounded-xl border border-edge bg-ink p-3">
            <p className="print-muted text-[12px] text-muted">Income (total)</p>
            <p className="mt-1 font-mono text-[18px] font-semibold tabular-nums">{inr(summary.income)}</p>
          </div>
          <div className="print-card rounded-xl border border-edge bg-ink p-3">
            <p className="print-muted text-[12px] text-muted">Spending (total)</p>
            <p className="mt-1 font-mono text-[18px] font-semibold tabular-nums">{inr(summary.spend)}</p>
          </div>
          <div className="print-card rounded-xl border border-edge bg-ink p-3">
            <p className="print-muted text-[12px] text-muted">Savings rate</p>
            <p className="mt-1 font-mono text-[18px] font-semibold tabular-nums">
              {metrics.savingsRatePct === null ? "—" : `${metrics.savingsRatePct.toFixed(1)}%`}
            </p>
          </div>
          <div className="print-card rounded-xl border border-edge bg-ink p-3">
            <p className="print-muted text-[12px] text-muted">Avg daily spend</p>
            <p className="mt-1 font-mono text-[18px] font-semibold tabular-nums">
              {inr(metrics.avgDailySpendPaise)}
            </p>
          </div>
        </section>

        <section>
          <h2 className="font-display text-[18px] font-semibold">Top categories ({story.month})</h2>
          <div className="mt-2 divide-y divide-edge rounded-xl border border-edge">
            {story.topCategories.map((c) => (
              <div key={c.category} className="flex justify-between px-4 py-2 text-[14px]">
                <span className="capitalize">{c.category.replace("_", " ")}</span>
                <span className="font-mono tabular-nums">{inr(c.paise)}</span>
              </div>
            ))}
          </div>
          {story.foodMonthlyPaise > 0 && (
            <p className="print-muted mt-2 text-[13px] text-muted">
              Cutting food delivery/dining by 20% would save about {inr(story.foodCut20Paise)}/month ({inr(story.foodCut20YearlyPaise)}/year).
            </p>
          )}
        </section>

        {estimate && (
          <section className="print-card rounded-xl border border-edge bg-ink p-4">
            <h2 className="font-display text-[16px] font-semibold">Month-end balance estimate</h2>
            <p className="mt-1 font-mono text-[22px] font-semibold tabular-nums">
              {inr(estimate.estimatedBalancePaise)}
            </p>
            <p className="print-muted mt-1 text-[12px] text-muted">
              Estimate only: latest balance minus remaining days at average daily spend and upcoming bills.
            </p>
          </section>
        )}

        <section>
          <h2 className="font-display text-[18px] font-semibold">Upcoming bills & subscriptions</h2>
          <div className="mt-2 divide-y divide-edge rounded-xl border border-edge">
            {bills.length === 0 ? (
              <p className="print-muted px-4 py-2 text-[13px] text-muted">None detected.</p>
            ) : (
              bills.map((b) => (
                <div key={b.merchant} className="flex justify-between px-4 py-2 text-[14px]">
                  <span>
                    {b.merchant} (est. {b.nextDueDate})
                  </span>
                  <span className="font-mono tabular-nums">{inr(b.monthlyPaise)}</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section>
          <h2 className="font-display text-[18px] font-semibold">Worth checking (for review)</h2>
          <div className="mt-2 divide-y divide-edge rounded-xl border border-edge">
            {checks.length === 0 ? (
              <p className="print-muted px-4 py-2 text-[13px] text-muted">No items flagged.</p>
            ) : (
              checks.map((item, idx) => (
                <div key={idx} className="flex justify-between px-4 py-2 text-[13px]">
                  <span>
                    {item.kind.replace("_", " ")}: {item.merchant} (row {item.rows.join(", ")})
                  </span>
                  <span className="font-mono tabular-nums">{inr(item.amountPaise)}</span>
                </div>
              ))
            )}
          </div>
        </section>

        <footer className="print-muted border-t border-edge pt-3 text-[12px] text-muted">
          Educational tool, not financial advice. Figures come strictly from your loaded statement rows.
        </footer>
      </article>
    </div>
  );
}
