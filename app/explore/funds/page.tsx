"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Loader2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { ExploreTabs } from "@/components/ExploreTabs";
import { sipValue } from "@/lib/analytics";
import { inr } from "@/lib/money";

type SearchHit = {
  schemeCode: number;
  schemeName: string;
};

type NavPoint = { date: string; nav: string };

type FundDetail = {
  meta: {
    scheme_code: number;
    scheme_name: string;
    fund_house?: string;
    scheme_category?: string;
    scheme_type?: string;
  };
  latest: NavPoint | null;
  history: NavPoint[];
  returns: {
    y1: number | null;
    y3: number | null;
    y5: number | null;
  };
  source: string;
};

const LINE_COLORS = ["#115E59", "#15803D", "#C2410C"];

const fmtPct = (v: number | null) =>
  v === null || !Number.isFinite(v) ? "—" : `${v.toFixed(2)}%`;

function isoKey(ddmmyyyy: string) {
  const [dd, mm, yyyy] = ddmmyyyy.split("-");
  if (!dd || !mm || !yyyy) return ddmmyyyy;
  return `${yyyy}-${mm}-${dd}`;
}

export default function FundsPage() {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchHit[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [selected, setSelected] = useState<FundDetail[]>([]);
  const [loadingCode, setLoadingCode] = useState<number | null>(null);
  const [horizonYears, setHorizonYears] = useState<1 | 3 | 5>(3);

  // SIP calculator (user types assumed return!)
  const [sipMonthly, setSipMonthly] = useState("5000");
  const [sipRate, setSipRate] = useState("10");
  const [sipYears, setSipYears] = useState("5");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 3) {
      setSearchError("Type at least 3 letters to search mutual funds.");
      return;
    }
    setSearchError(null);
    setSearching(true);
    try {
      const res = await fetch(`/api/funds?q=${encodeURIComponent(q)}`, { cache: "no-store" });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body) throw new Error(body?.message ?? "Could not search funds right now.");
      setResults((body.results ?? []) as SearchHit[]);
      if ((body.results ?? []).length === 0) {
        setSearchError("No funds matched that search.");
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Could not search funds right now.");
    } finally {
      setSearching(false);
    }
  };

  const addFund = async (code: number) => {
    if (selected.some((f) => f.meta.scheme_code === code)) return;
    if (selected.length >= 3) {
      setSearchError("You can compare up to 3 funds at a time. Remove one first.");
      return;
    }
    setSearchError(null);
    setLoadingCode(code);
    try {
      const res = await fetch(`/api/funds?code=${code}`, { cache: "no-store" });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body) throw new Error(body?.message ?? "Could not load fund details.");
      setSelected((prev) => [...prev, body as FundDetail]);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Could not load fund details.");
    } finally {
      setLoadingCode(null);
    }
  };

  const removeFund = (code: number) => {
    setSelected((prev) => prev.filter((f) => f.meta.scheme_code !== code));
  };

  // Build normalized indexed chart data (base = 100 at earliest shared point) when comparing,
  // or raw NAV when showing 1 fund.
  const chartData = useMemo(() => {
    if (selected.length === 0) return [];
    const maxPoints = horizonYears * 252;
    const sliced = selected.map((f) => ({
      code: f.meta.scheme_code,
      points: [...f.history].slice(0, maxPoints).reverse(),
    }));

    // Downsample to at most ~90 points for clean rendering
    const datesMap = new Map<string, Record<string, number | string>>();
    for (const entry of sliced) {
      const firstNav = Number(entry.points[0]?.nav || 0);
      const step = Math.max(1, Math.floor(entry.points.length / 80));
      entry.points.forEach((pt, idx) => {
        if (idx % step !== 0 && idx !== entry.points.length - 1) return;
        const nav = Number(pt.nav);
        if (!Number.isFinite(nav) || nav <= 0) return;
        const key = isoKey(pt.date);
        const existing = datesMap.get(key) ?? { date: key };
        existing[`f_${entry.code}`] =
          selected.length > 1 && firstNav > 0
            ? Number(((nav / firstNav) * 100).toFixed(2))
            : Number(nav.toFixed(2));
        datesMap.set(key, existing);
      });
    }
    return [...datesMap.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, row]) => row);
  }, [selected, horizonYears]);

  const sipOut = useMemo(() => {
    const monthlyPaise = Math.max(0, Math.round(Number(sipMonthly) * 100));
    const rate = Number(sipRate);
    const months = Math.max(1, Math.min(600, Math.round(Number(sipYears) * 12)));
    if (!Number.isFinite(monthlyPaise) || !Number.isFinite(rate) || !Number.isFinite(months)) {
      return null;
    }
    return sipValue(monthlyPaise, rate, months);
  }, [sipMonthly, sipRate, sipYears]);

  return (
    <div className="space-y-6">
      <ExploreTabs />

      <div>
        <h1 className="font-display text-[28px] font-semibold tracking-tight text-paper sm:text-[40px]">
          Mutual Funds
        </h1>
        <p className="mt-1 max-w-2xl text-[15px] leading-6 text-muted">
          Search Indian mutual fund schemes, check NAV history and annualised returns, and compare up to 3 funds side by side.
        </p>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search fund name (e.g. Parag Parikh, Nifty 50, HDFC)"
            className="min-h-[48px] w-full rounded-2xl border border-edge bg-film pl-10 pr-4 text-[15px] text-paper placeholder:text-muted"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-scan px-6 text-[15px] font-semibold text-white shadow-xs hover:opacity-92 disabled:opacity-50"
        >
          {searching ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="h-4 w-4" aria-hidden="true" />
          )}
          <span>Search</span>
        </button>
      </form>

      {searchError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-leak/50 bg-film p-4 text-[14px] text-paper"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-leak" aria-hidden="true" />
          <span>{searchError}</span>
        </div>
      )}

      {/* Search results */}
      {results.length > 0 && (
        <section className="rounded-2xl border border-edge bg-film p-4">
          <h2 className="mb-3 font-display text-[16px] font-semibold text-paper">
            Search results ({results.length})
          </h2>
          <div className="max-h-72 divide-y divide-edge overflow-y-auto rounded-xl border border-edge bg-ink">
            {results.map((hit) => {
              const already = selected.some((f) => f.meta.scheme_code === hit.schemeCode);
              const isBusy = loadingCode === hit.schemeCode;
              return (
                <div
                  key={hit.schemeCode}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-paper">
                      {hit.schemeName}
                    </p>
                    <p className="font-mono text-[12px] text-muted tabular-nums">
                      Code: {hit.schemeCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={already || isBusy || selected.length >= 3}
                    onClick={() => void addFund(hit.schemeCode)}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-edge bg-film px-3 text-[13px] font-medium text-scan hover:border-scan/60 disabled:opacity-50"
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{already ? "Added" : "Compare"}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Selected funds comparison */}
      {selected.length > 0 && (
        <section className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {selected.map((f, idx) => (
              <article
                key={f.meta.scheme_code}
                className="flex flex-col justify-between rounded-2xl border border-edge bg-film p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: LINE_COLORS[idx % LINE_COLORS.length] }}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-[12px] text-muted tabular-nums">
                        {f.meta.scheme_code}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFund(f.meta.scheme_code)}
                      aria-label={`Remove ${f.meta.scheme_name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-ink hover:text-leak"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <h2 className="mt-2 font-display text-[17px] font-semibold leading-snug text-paper">
                    {f.meta.scheme_name}
                  </h2>
                  {f.meta.scheme_category && (
                    <p className="mt-1 text-[13px] text-muted">{f.meta.scheme_category}</p>
                  )}

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-edge bg-ink p-3 text-center">
                    <div>
                      <p className="text-[12px] text-muted">1Y CAGR</p>
                      <p className="mt-0.5 font-mono text-[14px] font-semibold text-paper tabular-nums">
                        {fmtPct(f.returns.y1)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] text-muted">3Y CAGR</p>
                      <p className="mt-0.5 font-mono text-[14px] font-semibold text-paper tabular-nums">
                        {fmtPct(f.returns.y3)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] text-muted">5Y CAGR</p>
                      <p className="mt-0.5 font-mono text-[14px] font-semibold text-paper tabular-nums">
                        {fmtPct(f.returns.y5)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 border-t border-edge pt-3 text-[12px] text-muted">
                  <p>
                    Latest NAV:{" "}
                    <span className="font-mono text-paper tabular-nums">
                      {f.latest ? `₹${Number(f.latest.nav).toFixed(2)}` : "—"}
                    </span>
                  </p>
                  <p className="mt-0.5">
                    Source: {f.source} · {f.latest?.date ?? "date unavailable"}
                  </p>
                </div>
              </article>
            ))}
          </div>

          {/* NAV chart */}
          <div className="rounded-2xl border border-edge bg-film p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[18px] font-semibold text-paper">
                  {selected.length > 1 ? "Indexed growth (base = 100)" : "NAV history (₹)"}
                </h2>
                <p className="text-[13px] text-muted">
                  Past returns do not predict future returns. Source: MFAPI.in (AMFI NAV data)
                </p>
              </div>
              <div className="flex rounded-xl border border-edge bg-subtle p-0.5">
                {([1, 3, 5] as const).map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setHorizonYears(yr)}
                    aria-pressed={horizonYears === yr}
                    className={`min-h-[34px] rounded-[9px] px-3 text-[13px] font-medium ${
                      horizonYears === yr ? "bg-film text-paper shadow-xs" : "text-muted hover:text-paper"
                    }`}
                  >
                    {yr}Y
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid stroke="#E5E0D5" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "#5C626E", fontSize: 12 }}
                    axisLine={{ stroke: "#E5E0D5" }}
                    minTickGap={32}
                  />
                  <YAxis
                    tick={{ fill: "#5C626E", fontSize: 12 }}
                    axisLine={{ stroke: "#E5E0D5" }}
                    domain={["auto", "auto"]}
                    width={54}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#E5E0D5",
                      borderRadius: "12px",
                      color: "#17191C",
                    }}
                  />
                  {selected.map((f, idx) => (
                    <Line
                      key={f.meta.scheme_code}
                      type="monotone"
                      dataKey={`f_${f.meta.scheme_code}`}
                      name={f.meta.scheme_name}
                      stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                      strokeWidth={2}
                      dot={false}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      )}

      {/* SIP Calculator (user-typed assumed return) */}
      <section className="rounded-2xl border border-edge bg-film p-6">
        <h2 className="font-display text-[20px] font-semibold text-paper">
          SIP Illustration Calculator
        </h2>
        <p className="mt-1 text-[13px] text-muted">
          Enter an assumed annual return yourself. This is an illustration only — market returns are not guaranteed.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <label className="block space-y-1.5 text-[13px] text-muted">
            <span>Monthly amount (₹)</span>
            <input
              type="number"
              min="100"
              step="100"
              value={sipMonthly}
              onChange={(e) => setSipMonthly(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-edge bg-ink px-3 font-mono text-[15px] text-paper tabular-nums"
            />
          </label>
          <label className="block space-y-1.5 text-[13px] text-muted">
            <span>Assumed annual return (%)</span>
            <input
              type="number"
              min="0"
              max="30"
              step="0.5"
              value={sipRate}
              onChange={(e) => setSipRate(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-edge bg-ink px-3 font-mono text-[15px] text-paper tabular-nums"
            />
          </label>
          <label className="block space-y-1.5 text-[13px] text-muted">
            <span>Years</span>
            <input
              type="number"
              min="1"
              max="40"
              step="1"
              value={sipYears}
              onChange={(e) => setSipYears(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-edge bg-ink px-3 font-mono text-[15px] text-paper tabular-nums"
            />
          </label>
        </div>

        {sipOut && (
          <div className="mt-4 grid gap-3 rounded-xl border border-edge bg-ink p-4 sm:grid-cols-3">
            <div>
              <p className="text-[13px] text-muted">Total put in</p>
              <p className="mt-1 font-mono text-[20px] font-semibold text-paper tabular-nums">
                {inr(sipOut.investedPaise)}
              </p>
            </div>
            <div>
              <p className="text-[13px] text-muted">Illustrative value</p>
              <p className="mt-1 font-mono text-[20px] font-semibold text-scan tabular-nums">
                {inr(sipOut.valuePaise)}
              </p>
            </div>
            <div>
              <p className="text-[13px] text-muted">Estimated gain</p>
              <p className="mt-1 font-mono text-[20px] font-semibold text-clear tabular-nums">
                {inr(Math.max(0, sipOut.valuePaise - sipOut.investedPaise))}
              </p>
            </div>
          </div>
        )}
      </section>

      <p className="text-[13px] text-muted">
        Educational tool, not financial advice. Past returns do not predict future returns.
      </p>
    </div>
  );
}
