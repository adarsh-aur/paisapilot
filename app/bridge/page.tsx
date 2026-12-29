"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Info, ShieldAlert } from "lucide-react";
import { useStatement } from "@/components/StatementProvider";
import { byMonth, depositIllustration, sipValue, summarise } from "@/lib/analytics";
import { inr } from "@/lib/money";
import fdRates from "@/data/fd-rates.json";

type BankRateRow = {
  name: string;
  sourceUrl: string;
  effectiveDate: string;
  tenureMonths: number;
  general: number;
  senior: number;
};

const fdRows = (fdRates.banks ?? []) as BankRateRow[];

const OPTIONS = [
  {
    name: "Savings account",
    canFall: "No (principal stays stable in eligible scheduled banks).",
    liquidity: "Instant via UPI, ATM, or net banking.",
    cost: "Possible minimum-balance penalty; no exit load.",
    tax: "Interest is added to income and taxed at your slab (basic deduction rules apply).",
    check: "Check if idle cash earns less than inflation over long periods.",
  },
  {
    name: "Fixed Deposit (FD)",
    canFall: "No for principal if held to maturity at an insured bank.",
    liquidity: "Locked for the chosen tenure; early withdrawal usually allowed with a penalty.",
    cost: "Premature withdrawal penalty typically reduces the effective interest rate.",
    tax: "Interest is taxed at your income-tax slab; TDS rules may apply.",
    check: "DICGC insures up to ₹5 lakh per depositor per bank (principal + interest).",
  },
  {
    name: "Debt / liquid fund",
    canFall: "Low to moderate fluctuation depending on interest-rate and credit risk.",
    liquidity: "Typically 1 working day (some liquid funds offer limited instant redemption).",
    cost: "Expense ratio applies; liquid funds may have a small exit load in the first 7 days.",
    tax: "Gains on most debt funds bought after April 2023 are generally taxed at slab rates.",
    check: "Check the fund's credit quality, average maturity, and expense ratio.",
  },
  {
    name: "Equity mutual fund",
    canFall: "Yes — value can fall meaningfully in the short term.",
    liquidity: "Usually 2–3 working days to redeem (except ELSS, which has a 3-year lock-in).",
    cost: "Expense ratio applies; some schemes charge an exit load within 1 year.",
    tax: "Depends on holding period and current capital-gains tax rules.",
    check: "Check whether you can leave the money untouched through market drops.",
  },
  {
    name: "Stocks / IPO",
    canFall: "Yes — single companies can fall sharply or lose substantial value.",
    liquidity: "Sold on the exchange during market hours; settlement is typically T+1 day.",
    cost: "Brokerage, STT, stamp duty, and demat charges apply.",
    tax: "Depends on holding period and current equity capital-gains tax rules.",
    check: "Check the company's financials, debt, and risks before forming any view.",
  },
];

export default function BridgePage() {
  const { doc, txns } = useStatement();
  const hasData = doc && (doc.status === "ready" || doc.status === "partial") && txns.length > 0;

  const monthlySurplusPaise = useMemo(() => {
    if (!hasData) return 0;
    const months = Math.max(1, byMonth(txns).length);
    return Math.round(summarise(txns).surplus / months);
  }, [hasData, txns]);

  const [amountRupees, setAmountRupees] = useState("10000");
  const [horizonMonths, setHorizonMonths] = useState("36");
  const [fdIdx, setFdIdx] = useState(0);
  const [assumedSipPct, setAssumedSipPct] = useState("10");

  const activeFd = fdRows[fdIdx] ?? null;
  const amountPaise = Math.max(0, Math.round((Number(amountRupees) || 0) * 100));
  const months = Math.max(1, Math.min(360, Math.round(Number(horizonMonths) || 12)));
  const sipPct = Number(assumedSipPct);

  const fdIllustration = useMemo(() => {
    if (!activeFd || amountPaise <= 0) return null;
    return depositIllustration(amountPaise * months, activeFd.general, months, activeFd.name);
  }, [activeFd, amountPaise, months]);

  const sipIllustration = useMemo(() => {
    if (amountPaise <= 0 || !Number.isFinite(sipPct)) return null;
    return sipValue(amountPaise, sipPct, months);
  }, [amountPaise, sipPct, months]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[28px] font-semibold tracking-tight text-paper sm:text-[40px]">
            Money Bridge
          </h1>
          <p className="mt-1 max-w-2xl text-[15px] leading-6 text-muted">
            Compare how common saving and investing options work side by side. No ranking, no score, and no recommended pick.
          </p>
        </div>

        {hasData ? (
          <div className="rounded-2xl border border-edge bg-film px-4 py-3 text-right">
            <p className="text-[12px] text-muted">Your monthly surplus</p>
            <p className="font-mono text-[20px] font-semibold text-clear tabular-nums">
              {inr(monthlySurplusPaise)}
            </p>
            <button
              type="button"
              onClick={() => setAmountRupees(String(Math.max(500, Math.round(monthlySurplusPaise / 100))))}
              className="mt-1 text-[12px] font-medium text-scan hover:underline"
            >
              Use this amount
            </button>
          </div>
        ) : (
          <Link
            href="/xray"
            className="inline-flex min-h-[42px] items-center gap-1.5 self-start rounded-xl border border-edge bg-film px-4 text-[13px] font-medium text-scan hover:border-scan/60"
          >
            <span>Load a statement to see surplus</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      {/* Educational prompt BEFORE the columns */}
      <aside className="flex items-start gap-3 rounded-2xl border border-leak/50 bg-film p-5">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-leak" aria-hidden="true" />
        <div>
          <h2 className="font-display text-[18px] font-semibold text-paper">
            Do you have an emergency fund and any costly debt?
          </h2>
          <p className="mt-1 text-[14px] leading-6 text-muted">
            Before comparing market-linked options, many households first think about 3–6 months of essential expenses in an accessible place and any high-interest debt such as credit-card balances.
          </p>
        </div>
      </aside>

      {/* Controls */}
      <section className="grid gap-4 rounded-2xl border border-edge bg-film p-5 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block space-y-1.5 text-[13px] text-muted">
          <span>Monthly amount to think about (₹)</span>
          <input
            type="number"
            min="100"
            step="500"
            value={amountRupees}
            onChange={(e) => setAmountRupees(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-edge bg-ink px-3 font-mono text-[15px] text-paper tabular-nums"
          />
        </label>

        <label className="block space-y-1.5 text-[13px] text-muted">
          <span>Time horizon (months)</span>
          <input
            type="number"
            min="1"
            max="360"
            step="6"
            value={horizonMonths}
            onChange={(e) => setHorizonMonths(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-edge bg-ink px-3 font-mono text-[15px] text-paper tabular-nums"
          />
        </label>

        <label className="block space-y-1.5 text-[13px] text-muted">
          <span>Sourced FD rate (illustration)</span>
          <select
            value={fdIdx}
            onChange={(e) => setFdIdx(Number(e.target.value))}
            className="min-h-[44px] w-full rounded-xl border border-edge bg-ink px-3 text-[13px] text-paper"
          >
            {fdRows.map((r, idx) => (
              <option key={`${r.name}-${r.tenureMonths}`} value={idx}>
                {r.name} · {r.tenureMonths}m · {r.general.toFixed(2)}%
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5 text-[13px] text-muted">
          <span>Assumed SIP return % (you choose)</span>
          <input
            type="number"
            min="0"
            max="30"
            step="0.5"
            value={assumedSipPct}
            onChange={(e) => setAssumedSipPct(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-edge bg-ink px-3 font-mono text-[15px] text-paper tabular-nums"
          />
        </label>
      </section>

      {/* The only two computed money figures */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-edge bg-film p-5">
          <p className="text-[13px] font-medium text-muted">
            {fdIllustration?.mode === "annual_payout"
              ? `Deposit total (${inr(amountPaise * months)} held ${months}m, paid yearly)`
              : `FD lump-sum illustration (${inr(amountPaise * months)} held ${months}m)`}
          </p>
          <p className="mt-2 font-mono text-[28px] font-semibold text-paper tabular-nums">
            {fdIllustration ? inr(fdIllustration.totalPaise) : "—"}
          </p>
          {activeFd && (
            <p className="mt-1 text-[12px] text-muted">
              {fdIllustration?.mode === "annual_payout" && fdIllustration.yearlyInterestPaise !== null
                ? `Yearly interest ${inr(fdIllustration.yearlyInterestPaise)} (not reinvested) · Total interest ${inr(fdIllustration.interestPaise)} · `
                : fdIllustration?.mode === "yearly_compounding"
                  ? "Yearly compounding · "
                  : ""}
              Rate {activeFd.general.toFixed(2)}% p.a. ({activeFd.name}, effective {activeFd.effectiveDate}, verified {fdRates.verifiedOn})
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-edge bg-film p-5">
          <p className="text-[13px] font-medium text-muted">
            SIP illustration ({inr(amountPaise)}/mo for {months}m at {sipPct || 0}% assumed)
          </p>
          <p className="mt-2 font-mono text-[28px] font-semibold text-paper tabular-nums">
            {sipIllustration ? inr(sipIllustration.valuePaise) : "—"}
          </p>
          <p className="mt-1 text-[12px] text-muted">
            Total put in: {sipIllustration ? inr(sipIllustration.investedPaise) : "—"}. Assumed return typed by you; not guaranteed.
          </p>
        </div>
      </section>

      {/* 5 Neutral comparison columns */}
      <section aria-label="Option comparison" className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {OPTIONS.map((opt) => (
          <article
            key={opt.name}
            className="flex flex-col gap-3 rounded-2xl border border-edge bg-film p-4"
          >
            <h3 className="border-b border-edge pb-2.5 font-display text-[17px] font-semibold text-paper">
              {opt.name}
            </h3>
            <div className="space-y-3 text-[13px] leading-5">
              <div>
                <p className="font-medium text-muted">Can value fall?</p>
                <p className="text-paper">{opt.canFall}</p>
              </div>
              <div>
                <p className="font-medium text-muted">How fast money comes out</p>
                <p className="text-paper">{opt.liquidity}</p>
              </div>
              <div>
                <p className="font-medium text-muted">Cost or penalty</p>
                <p className="text-paper">{opt.cost}</p>
              </div>
              <div>
                <p className="font-medium text-muted">How it is taxed</p>
                <p className="text-paper">{opt.tax}</p>
              </div>
              <div className="rounded-xl border border-edge bg-ink p-2.5">
                <p className="font-medium text-scan">One thing to check</p>
                <p className="mt-0.5 text-paper">{opt.check}</p>
              </div>
            </div>
          </article>
        ))}
      </section>

      <aside className="flex items-start gap-2.5 text-[13px] text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-scan" aria-hidden="true" />
        <span>
          Educational comparison only, not financial advice. Tax rules change over time; verify against current law or a qualified professional before deciding.
        </span>
      </aside>
    </div>
  );
}
