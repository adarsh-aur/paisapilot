"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Info } from "lucide-react";
import { ExploreTabs } from "@/components/ExploreTabs";
import { depositIllustration } from "@/lib/analytics";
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

const rows = (fdRates.banks ?? []) as BankRateRow[];

function bankInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function tenureLabel(months: number) {
  if (months % 12 === 0) {
    const y = months / 12;
    return `${y} ${y === 1 ? "year" : "years"} (${months}m)`;
  }
  return `${months} months`;
}

export default function FdPage() {
  const [customerType, setCustomerType] = useState<"general" | "senior">("general");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [principalRupees, setPrincipalRupees] = useState("100000");

  const groupedByBank = useMemo(() => {
    const map = new Map<
      string,
      { name: string; sourceUrl: string; effectiveDate: string; tenures: BankRateRow[] }
    >();
    for (const r of rows) {
      const existing = map.get(r.name);
      if (existing) {
        existing.tenures.push(r);
      } else {
        map.set(r.name, {
          name: r.name,
          sourceUrl: r.sourceUrl,
          effectiveDate: r.effectiveDate,
          tenures: [r],
        });
      }
    }
    for (const group of map.values()) {
      group.tenures.sort((a, b) => a.tenureMonths - b.tenureMonths);
    }
    return [...map.values()];
  }, []);

  const allTenures = useMemo(
    () => [...new Set(rows.map((r) => r.tenureMonths))].sort((a, b) => a - b),
    []
  );

  const activeRow = rows[selectedIdx] ?? rows[0] ?? null;
  const activeRate = activeRow
    ? customerType === "senior"
      ? activeRow.senior
      : activeRow.general
    : 0;

  const calc = useMemo(() => {
    if (!activeRow) return null;
    const principalPaise = Math.max(0, Math.round(Number(principalRupees) * 100));
    if (!Number.isFinite(principalPaise) || principalPaise <= 0) return null;
    return depositIllustration(principalPaise, activeRate, activeRow.tenureMonths, activeRow.name);
  }, [activeRow, activeRate, principalRupees]);

  return (
    <div className="space-y-6">
      <ExploreTabs />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[28px] font-semibold tracking-tight text-paper sm:text-[40px]">
            Fixed Deposits (FDs)
          </h1>
          <p className="mt-1 max-w-2xl text-[15px] leading-6 text-muted">
            Verified retail domestic term deposit rates across tenures, sourced directly from official bank pages.
            {fdRates.verifiedOn ? ` Verified on ${fdRates.verifiedOn}.` : ""}
          </p>
        </div>

        <div
          role="group"
          aria-label="Customer type"
          className="flex self-start rounded-xl border border-edge bg-subtle p-0.5"
        >
          <button
            type="button"
            onClick={() => setCustomerType("general")}
            aria-pressed={customerType === "general"}
            className={`min-h-[36px] rounded-[9px] px-3.5 text-[13px] font-medium ${
              customerType === "general" ? "bg-film text-paper shadow-xs" : "text-muted hover:text-paper"
            }`}
          >
            General
          </button>
          <button
            type="button"
            onClick={() => setCustomerType("senior")}
            aria-pressed={customerType === "senior"}
            className={`min-h-[36px] rounded-[9px] px-3.5 text-[13px] font-medium ${
              customerType === "senior" ? "bg-film text-paper shadow-xs" : "text-muted hover:text-paper"
            }`}
          >
            Senior citizen
          </button>
        </div>
      </div>

      {/* Bank cards showing all tenures clearly */}
      <section className="grid gap-4 lg:grid-cols-3">
        {groupedByBank.map((bank) => (
          <article
            key={bank.name}
            className="flex flex-col justify-between rounded-2xl border border-edge bg-film p-5"
          >
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-edge bg-ink font-display text-[14px] font-semibold text-scan">
                  {bankInitials(bank.name)}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate font-display text-[18px] font-semibold text-paper">
                    {bank.name}
                  </h2>
                  <p className="text-[12px] text-muted">
                    Effective {bank.effectiveDate}
                  </p>
                </div>
              </div>

              <div className="mt-4 divide-y divide-edge overflow-hidden rounded-xl border border-edge bg-ink">
                {bank.tenures.map((r) => {
                  const rate = customerType === "senior" ? r.senior : r.general;
                  const idx = rows.indexOf(r);
                  const isPicked = idx === selectedIdx;
                  return (
                    <button
                      key={`${r.name}-${r.tenureMonths}`}
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      className={`flex min-h-[44px] w-full items-center justify-between px-3.5 py-2 text-left transition-colors ${
                        isPicked ? "bg-subtle font-semibold text-scan" : "hover:bg-subtle/60 text-paper"
                      }`}
                    >
                      <span className="text-[13px]">{tenureLabel(r.tenureMonths)}</span>
                      <span className="font-mono text-[15px] font-semibold tabular-nums">
                        {rate.toFixed(2)}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-edge pt-3 text-[12px] text-muted">
              <span>Verified · {fdRates.verifiedOn}</span>
              <a
                href={bank.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-scan hover:underline"
              >
                <span>Source</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </article>
        ))}
      </section>

      {/* Side-by-side comparison table across tenures */}
      <section className="rounded-2xl border border-edge bg-film p-5">
        <h2 className="font-display text-[18px] font-semibold text-paper">
          Rate comparison by tenure ({customerType === "senior" ? "Senior citizen" : "General"} p.a.)
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-edge text-[13px] text-muted">
                <th className="py-2.5 pr-4 font-medium">Bank</th>
                {allTenures.map((tm) => (
                  <th key={tm} className="px-3 py-2.5 text-right font-medium">
                    {tm / 12}Y ({tm}m)
                  </th>
                ))}
                <th className="py-2.5 pl-4 text-right font-medium">Effective</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge">
              {groupedByBank.map((bank) => (
                <tr key={bank.name}>
                  <td className="py-3 pr-4 font-medium text-paper">
                    <a
                      href={bank.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 hover:text-scan hover:underline"
                    >
                      <span>{bank.name}</span>
                      <ExternalLink className="h-3 w-3 text-muted" aria-hidden="true" />
                    </a>
                  </td>
                  {allTenures.map((tm) => {
                    const match = bank.tenures.find((t) => t.tenureMonths === tm);
                    const rate = match ? (customerType === "senior" ? match.senior : match.general) : null;
                    return (
                      <td
                        key={tm}
                        className="px-3 py-3 text-right font-mono text-paper tabular-nums"
                      >
                        {rate === null ? "—" : `${rate.toFixed(2)}%`}
                      </td>
                    );
                  })}
                  <td className="py-3 pl-4 text-right font-mono text-[13px] text-muted tabular-nums">
                    {bank.effectiveDate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Maturity calculator */}
      {activeRow && (
        <section className="rounded-2xl border border-edge bg-film p-6">
          <h2 className="font-display text-[20px] font-semibold text-paper">
            FD Maturity Calculator (Illustrative)
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            {calc?.mode === "annual_payout"
              ? "Pays interest every year without reinvesting it (quarterly compounding within each year)."
              : calc?.mode === "yearly_compounding"
                ? "Cumulative deposit compounding yearly."
                : "Quarterly compounding illustration. Banks may use different day-count rules."}
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="block space-y-1.5 text-[13px] text-muted">
              <span>Bank & tenure rate</span>
              <select
                value={selectedIdx}
                onChange={(e) => setSelectedIdx(Number(e.target.value))}
                className="min-h-[44px] w-full rounded-xl border border-edge bg-ink px-3 text-[14px] text-paper"
              >
                {rows.map((r, idx) => {
                  const rate = customerType === "senior" ? r.senior : r.general;
                  return (
                    <option key={`${r.name}-${r.tenureMonths}`} value={idx}>
                      {r.name} · {tenureLabel(r.tenureMonths)} · {rate.toFixed(2)}%
                    </option>
                  );
                })}
              </select>
            </label>

            <label className="block space-y-1.5 text-[13px] text-muted">
              <span>Deposit amount (₹)</span>
              <input
                type="number"
                min="1000"
                step="1000"
                value={principalRupees}
                onChange={(e) => setPrincipalRupees(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-edge bg-ink px-3 font-mono text-[15px] text-paper tabular-nums"
              />
            </label>
          </div>

          {calc && (
            <div className="mt-4 grid gap-3 rounded-xl border border-edge bg-ink p-4 sm:grid-cols-3">
              {calc.mode === "annual_payout" ? (
                <>
                  <div>
                    <p className="text-[13px] text-muted">Yearly interest ({activeRate.toFixed(2)}% p.a.)</p>
                    <p className="mt-1 font-mono text-[20px] font-semibold text-clear tabular-nums">
                      {inr(calc.yearlyInterestPaise ?? 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[13px] text-muted">Total interest</p>
                    <p className="mt-1 font-mono text-[20px] font-semibold text-paper tabular-nums">
                      {inr(calc.interestPaise)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[13px] text-muted">Total (principal + interest)</p>
                    <p className="mt-1 font-mono text-[20px] font-semibold text-scan tabular-nums">
                      {inr(calc.totalPaise)}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-[13px] text-muted">Rate used</p>
                    <p className="mt-1 font-mono text-[20px] font-semibold text-paper tabular-nums">
                      {activeRate.toFixed(2)}% p.a.
                    </p>
                  </div>
                  <div>
                    <p className="text-[13px] text-muted">Interest earned</p>
                    <p className="mt-1 font-mono text-[20px] font-semibold text-clear tabular-nums">
                      {inr(calc.interestPaise)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[13px] text-muted">Maturity amount</p>
                    <p className="mt-1 font-mono text-[20px] font-semibold text-scan tabular-nums">
                      {inr(calc.totalPaise)}
                    </p>
                  </div>
                </>
              )}
            </div>
          )}

          <p className="mt-3 text-[12px] text-muted">
            Source: {activeRow.name} · Effective {activeRow.effectiveDate} · Verified {fdRates.verifiedOn}
          </p>
        </section>
      )}

      {/* DICGC note */}
      <aside className="flex items-start gap-2.5 rounded-2xl border border-edge bg-film p-4 text-[13px] leading-5 text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-scan" aria-hidden="true" />
        <span>
          Eligible bank deposits are insured up to ₹5 lakh per depositor per bank, principal and interest together (DICGC). It does not cover NBFC or company deposits.
        </span>
      </aside>
    </div>
  );
}
