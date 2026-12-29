"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { useStatement } from "@/components/StatementProvider";
import { useLang } from "@/components/LanguageProvider";
import { CategoryIcon } from "@/components/CategoryBadge";
import { MoneyInsights } from "@/components/MoneyInsights";
import { CardSkeleton } from "@/components/Skeleton";
import { byMonth, simulate, summarise } from "@/lib/analytics";
import { CATEGORIES, type Category } from "@/lib/categories";
import { inr, toPaise } from "@/lib/money";
import { t } from "@/lib/i18n";

const CHART_COLORS = ["#115E59", "#15803D", "#C2410C", "#4F46E5", "#B45309", "#5C626E"];
const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];

export default function MoneyPage() {
  const { lang } = useLang();
  const {
    doc,
    txns,
    goals,
    loading,
    error,
    clearError,
    loadSample,
    updateTxnCategory,
    addGoal,
    updateGoalSaved,
    deleteGoal,
    localOnlyMode,
  } = useStatement();

  const [cuts, setCuts] = useState<Record<string, number>>({});
  const [simMonths, setSimMonths] = useState(6);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalSaved, setGoalSaved] = useState("");
  const [goalDate, setGoalDate] = useState("");

  const hasData = doc && (doc.status === "ready" || doc.status === "partial") && txns.length > 0;

  const summary = useMemo(() => summarise(txns), [txns]);
  const monthly = useMemo(() => byMonth(txns), [txns]);
  const monthsCount = Math.max(1, monthly.length);

  const categoryData = useMemo(() => {
    return Object.entries(summary.byCategory)
      .filter(([, paise]) => paise > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, paise]) => ({
        key: cat,
        label: cat.replace("_", " "),
        fullLabel: CATEGORIES[cat as Category] ?? cat,
        rupees: Math.round(paise / 100),
        monthlyPaise: Math.round(paise / monthsCount),
      }));
  }, [summary.byCategory, monthsCount]);

  const monthlyChartData = useMemo(
    () =>
      monthly.map((m) => ({
        month: m.month,
        Income: Math.round(m.income / 100),
        Spend: Math.round(Math.max(0, m.spend) / 100),
        Invested: Math.round(m.invested / 100),
      })),
    [monthly]
  );

  const simCategories = useMemo(
    () => categoryData.filter((c) => !["housing", "loans", "utilities", "education"].includes(c.key)).slice(0, 4),
    [categoryData]
  );

  const simResult = useMemo(() => simulate(cuts, simMonths), [cuts, simMonths]);

  const filteredTxns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return txns.filter((row) => {
      if (categoryFilter !== "all" && row.category !== categoryFilter) return false;
      if (q && !row.description.toLowerCase().includes(q) && !row.txn_date.includes(q)) return false;
      return true;
    });
  }, [txns, search, categoryFilter]);

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetPaise = toPaise(goalTarget);
    const savedPaise = toPaise(goalSaved);
    if (!goalName.trim() || targetPaise <= 0) return;
    await addGoal(goalName, targetPaise, savedPaise, goalDate || null);
    setGoalName("");
    setGoalTarget("");
    setGoalSaved("");
    setGoalDate("");
  };

  if (loading && !hasData) {
    return <CardSkeleton rows={5} />;
  }

  if (!hasData) {
    return (
      <section className="rounded-2xl border border-edge bg-film p-8 text-center shadow-xs sm:p-12">
        <h1 className="font-display text-[28px] font-semibold text-paper sm:text-[38px]">
          {t(lang, "moneyTitle")}
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-[15px] leading-6 text-muted">
          Load a statement or try the synthetic sample first to see your surplus, category breakdown, budgets, and savings simulator.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => void loadSample()}
            disabled={loading}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-scan px-5 text-[14px] font-semibold text-white hover:opacity-92 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{t(lang, "trySample")}</span>
          </button>
          <Link
            href="/xray"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-edge bg-ink px-5 text-[14px] font-medium text-paper hover:border-scan/50"
          >
            <span>Go to X-Ray</span>
            <ArrowRight className="h-4 w-4 text-scan" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[28px] font-semibold tracking-tight text-paper sm:text-[38px]">
            {t(lang, "moneyTitle")}
          </h1>
          <p className="text-[14px] text-muted">
            {doc.bank_name || doc.file_name} · {monthsCount} {monthsCount === 1 ? "month" : "months"} ·{" "}
            {txns.length} transactions
          </p>
        </div>
        <Link
          href="/xray"
          className="inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-xl border border-edge bg-film px-3.5 text-[13px] font-medium text-muted shadow-xs hover:border-scan/50 hover:text-paper"
        >
          <span>Back to X-Ray</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-[14px] text-paper"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-leak" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={clearError}
            aria-label="Dismiss error"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-film hover:text-paper"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {localOnlyMode && (
        <div
          role="status"
          className="rounded-xl border border-edge bg-subtle px-4 py-2.5 text-[13px] text-muted"
        >
          Viewing sample data in this browser (database is not connected yet). Edits persist in this browser only.
        </div>
      )}

      <MoneyInsights txns={txns} closingPaise={doc.closing_paise} />

      {/* Big surplus hero + stats */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-edge bg-film p-6 shadow-xs lg:col-span-5">
          <p className="text-[13px] font-medium text-muted">
            Total surplus ({monthsCount} {monthsCount === 1 ? "month" : "months"})
          </p>
          <p
            className={`mt-2 font-mono text-[40px] font-semibold leading-none tracking-tight tabular-nums sm:text-[46px] ${
              summary.surplus >= 0 ? "text-clear" : "text-leak"
            }`}
          >
            {inr(summary.surplus)}
          </p>
          <p className="mt-3 text-[13px] text-muted">
            About{" "}
            <span className="font-mono font-medium text-paper tabular-nums">
              {inr(Math.round(summary.surplus / monthsCount))}
            </span>{" "}
            per month after spending and investments.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:col-span-7">
          <div className="rounded-2xl border border-edge bg-film p-4 shadow-xs">
            <p className="text-[13px] text-muted">Income</p>
            <p className="mt-1 font-mono text-[22px] font-semibold text-clear tabular-nums sm:text-[24px]">
              {inr(summary.income)}
            </p>
          </div>
          <div className="rounded-2xl border border-edge bg-film p-4 shadow-xs">
            <p className="text-[13px] text-muted">Spending</p>
            <p className="mt-1 font-mono text-[22px] font-semibold text-leak tabular-nums sm:text-[24px]">
              {inr(summary.spend)}
            </p>
          </div>
          <div className="rounded-2xl border border-edge bg-film p-4 shadow-xs">
            <p className="text-[13px] text-muted">Invested</p>
            <p className="mt-1 font-mono text-[22px] font-semibold text-scan tabular-nums sm:text-[24px]">
              {inr(summary.invested)}
            </p>
          </div>
          <div className="rounded-2xl border border-edge bg-film p-4 shadow-xs">
            <p className="text-[13px] text-muted">Refunds (reduce spend)</p>
            <p className="mt-1 font-mono text-[22px] font-semibold text-paper tabular-nums sm:text-[24px]">
              {inr(summary.refunds)}
            </p>
          </div>
        </div>
      </section>

      {/* Charts */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-edge bg-film p-5 shadow-xs">
          <h2 className="font-display text-[18px] font-semibold text-paper">
            Spending by category
          </h2>
          <p className="mt-0.5 text-[13px] text-muted">
            Transfers and investments are excluded from spending.
          </p>
          <div className="mt-4 h-[260px] w-full">
            {categoryData.length === 0 ? (
              <p className="pt-20 text-center text-[14px] text-muted">No spending categories yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData.slice(0, 8)} layout="vertical" margin={{ left: 10, right: 16, top: 4, bottom: 4 }}>
                  <CartesianGrid stroke="#E5E0D5" horizontal={false} />
                  <XAxis type="number" tick={{ fill: "#5C626E", fontSize: 12 }} axisLine={{ stroke: "#E5E0D5" }} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={92}
                    tick={{ fill: "#17191C", fontSize: 12 }}
                    axisLine={{ stroke: "#E5E0D5" }}
                  />
                  <Tooltip
                    formatter={(val) => [`₹${Number(val).toLocaleString("en-IN")}`, "Spent"]}
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#E5E0D5",
                      borderRadius: "12px",
                      color: "#17191C",
                    }}
                  />
                  <Bar dataKey="rupees" radius={[0, 6, 6, 0]}>
                    {categoryData.slice(0, 8).map((entry, idx) => (
                      <Cell key={entry.key} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-edge bg-film p-5 shadow-xs">
          <h2 className="font-display text-[18px] font-semibold text-paper">
            Monthly trend
          </h2>
          <p className="mt-0.5 text-[13px] text-muted">
            Income, spending, and investments by month (₹).
          </p>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData} margin={{ left: 0, right: 10, top: 8, bottom: 4 }}>
                <CartesianGrid stroke="#E5E0D5" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: "#17191C", fontSize: 12 }} axisLine={{ stroke: "#E5E0D5" }} />
                <YAxis tick={{ fill: "#5C626E", fontSize: 12 }} axisLine={{ stroke: "#E5E0D5" }} width={58} />
                <Tooltip
                  formatter={(val) => [`₹${Number(val).toLocaleString("en-IN")}`, ""]}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E5E0D5",
                    borderRadius: "12px",
                    color: "#17191C",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", color: "#5C626E" }} />
                <Bar dataKey="Income" fill="#15803D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Spend" fill="#C2410C" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Invested" fill="#115E59" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Simulator + Goals */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-edge bg-film p-5 shadow-xs lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[18px] font-semibold text-paper">
                Savings simulator
              </h2>
              <p className="text-[13px] text-muted">
                Slide how much less you might spend each month.
              </p>
            </div>
            <div className="flex rounded-xl border border-edge bg-subtle p-0.5">
              {[3, 6, 12].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSimMonths(m)}
                  aria-pressed={simMonths === m}
                  className={`min-h-[34px] rounded-[9px] px-2.5 text-[13px] font-medium ${
                    simMonths === m ? "bg-film text-paper shadow-xs" : "text-muted hover:text-paper"
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="text-[13px] text-muted">Saved in {simMonths} months</p>
            <p className="mt-1 font-mono text-[32px] font-semibold text-clear tabular-nums">
              {inr(simResult.totalPaise)}
            </p>
            <p className="mt-1 text-[13px] text-muted">
              <span className="font-mono font-medium text-paper tabular-nums">{inr(simResult.monthlyPaise)}</span> / month
            </p>
          </div>

          <div className="mt-4 space-y-4">
            {simCategories.map((c) => {
              const maxRupees = Math.max(500, Math.round(c.monthlyPaise / 100));
              const currentPaise = cuts[c.key] ?? 0;
              const currentRupees = Math.round(currentPaise / 100);
              return (
                <div key={c.key}>
                  <div className="mb-1 flex items-center justify-between text-[13px]">
                    <label htmlFor={`sim-${c.key}`} className="font-medium capitalize text-paper">
                      {c.label}
                    </label>
                    <span className="font-mono font-medium text-scan tabular-nums">
                      -{inr(currentPaise)} / mo
                    </span>
                  </div>
                  <input
                    id={`sim-${c.key}`}
                    type="range"
                    min={0}
                    max={maxRupees}
                    step={50}
                    value={Math.min(currentRupees, maxRupees)}
                    onChange={(e) =>
                      setCuts((prev) => ({
                        ...prev,
                        [c.key]: Number(e.target.value) * 100,
                      }))
                    }
                    className="h-2 w-full cursor-pointer accent-[#115E59]"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Goals */}
        <div className="rounded-2xl border border-edge bg-film p-5 shadow-xs lg:col-span-6">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-scan" aria-hidden="true" />
            <h2 className="font-display text-[18px] font-semibold text-paper">Goals</h2>
          </div>
          <p className="mt-0.5 text-[13px] text-muted">
            Track targets like an emergency fund or a trip.
          </p>

          <form onSubmit={handleAddGoal} className="mt-4 grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Goal name"
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              maxLength={80}
              required
              className="min-h-[44px] rounded-xl border border-edge bg-ink px-3 text-[14px] text-paper placeholder:text-muted sm:col-span-2"
            />
            <input
              type="number"
              min="1"
              step="1"
              placeholder="Target (₹)"
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              required
              className="min-h-[44px] rounded-xl border border-edge bg-ink px-3 font-mono text-[14px] text-paper placeholder:font-sans placeholder:text-muted"
            />
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Already saved (₹)"
              value={goalSaved}
              onChange={(e) => setGoalSaved(e.target.value)}
              className="min-h-[44px] rounded-xl border border-edge bg-ink px-3 font-mono text-[14px] text-paper placeholder:font-sans placeholder:text-muted"
            />
            <input
              type="date"
              value={goalDate}
              onChange={(e) => setGoalDate(e.target.value)}
              aria-label="Target date"
              className="min-h-[44px] rounded-xl border border-edge bg-ink px-3 text-[14px] text-paper"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-scan px-4 text-[14px] font-semibold text-white hover:opacity-92"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add goal</span>
            </button>
          </form>

          <div className="mt-4 space-y-3">
            {goals.length === 0 ? (
              <p className="rounded-xl bg-subtle/60 p-4 text-[13px] text-muted">
                No goals saved yet. Add one above to track your progress.
              </p>
            ) : (
              goals.map((g) => {
                const pct = Math.min(100, Math.round((g.saved_paise / Math.max(1, g.target_paise)) * 100));
                return (
                  <div key={g.id} className="rounded-xl border border-edge bg-ink/60 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-medium text-paper">{g.name}</p>
                        <p className="mt-0.5 font-mono text-[13px] text-muted tabular-nums">
                          {inr(g.saved_paise)} / {inr(g.target_paise)} ({pct}%)
                          {g.target_date ? ` · ${g.target_date}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void deleteGoal(g.id)}
                        aria-label={`Delete goal ${g.name}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-film hover:text-leak"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-subtle">
                      <div
                        className="h-full rounded-full bg-clear transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-2.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => void updateGoalSaved(g.id, g.saved_paise + 1000_00)}
                        className="min-h-[36px] rounded-lg border border-edge bg-film px-3 text-[13px] font-medium text-scan hover:border-scan/50"
                      >
                        + ₹1,000
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Transactions list with category icons & inline editing */}
      <section className="rounded-2xl border border-edge bg-film p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-[18px] font-semibold text-paper">
              Transactions
            </h2>
            <p className="text-[13px] text-muted">
              Change any category to recalculate totals immediately.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search narration or date"
                className="min-h-[44px] w-full rounded-xl border border-edge bg-ink pl-9 pr-3 text-[14px] text-paper placeholder:text-muted sm:w-56"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="min-h-[44px] rounded-xl border border-edge bg-ink px-3 text-[14px] text-paper"
            >
              <option value="all">All categories</option>
              {CATEGORY_KEYS.map((key) => (
                <option key={key} value={key}>
                  {CATEGORIES[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 divide-y divide-edge overflow-hidden rounded-xl border border-edge bg-film">
          {filteredTxns.length === 0 ? (
            <p className="p-6 text-center text-[14px] text-muted">
              No transactions match your filter.
            </p>
          ) : (
            filteredTxns.map((row) => {
              const isCredit = row.credit_paise > 0;
              const amount = isCredit ? row.credit_paise : row.debit_paise;
              return (
                <div
                  key={row.row_no}
                  className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <CategoryIcon category={row.category} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-medium text-paper">
                        {row.description}
                      </p>
                      <p className="mt-0.5 font-mono text-[12px] text-muted tabular-nums">
                        #{row.row_no} · {row.txn_date}
                        {row.category_source === "user" ? " · edited" : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <select
                      value={row.category}
                      onChange={(e) => void updateTxnCategory(row.row_no, e.target.value as Category)}
                      aria-label={`Category for ${row.description}`}
                      className="min-h-[38px] max-w-[200px] rounded-lg border border-edge bg-ink px-2.5 text-[13px] text-paper"
                    >
                      {CATEGORY_KEYS.map((key) => (
                        <option key={key} value={key}>
                          {key.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                    <span
                      className={`min-w-[88px] text-right font-mono text-[14px] font-semibold tabular-nums ${
                        isCredit ? "text-clear" : "text-paper"
                      }`}
                    >
                      {isCredit ? "+" : "-"}
                      {inr(amount)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
