import { byMonth, recurring, summarise } from "./analytics";
import type { Category } from "./categories";
import type { Txn } from "./types";

export const BUDGETS_STORAGE_KEY = "paisapilot_budgets_v1";

const normalizeMerchant = (d: string) =>
  d
    .toUpperCase()
    .replace(/UPI|NACH|POS|ACH|AUTOPAY/g, "")
    .replace(/[^A-Z0-9 ]/g, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .join(" ");

export function daysInMonth(ym: string): number {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return 30;
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function monthStory(txns: Txn[], targetMonth?: string) {
  const months = byMonth(txns);
  const current = targetMonth
    ? months.find((m) => m.month === targetMonth) ?? {
        month: targetMonth,
        ...summarise(txns.filter((t) => t.txn_date.startsWith(targetMonth))),
      }
    : months[months.length - 1] ?? null;

  if (!current) {
    return null;
  }

  const monthTxns = txns.filter((t) => t.txn_date.startsWith(current.month));
  const topCategories = Object.entries(current.byCategory)
    .filter(([, paise]) => paise > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([category, paise]) => ({ category: category as Category, paise }));

  const recs = recurring(txns);
  const recurringTotalPaise = recs.reduce((s, r) => s + r.monthlyPaise, 0);
  const bankChargesPaise = monthTxns
    .filter((t) => t.category === "bank_charges" && t.debit_paise > 0)
    .reduce((s, t) => s + t.debit_paise, 0);

  const foodMonthlyPaise = current.byCategory.food ?? 0;
  const foodCut20Paise = Math.round(foodMonthlyPaise * 0.2);

  return {
    month: current.month,
    incomePaise: current.income,
    spendPaise: Math.max(0, current.spend),
    investedPaise: current.invested,
    surplusPaise: current.surplus,
    topCategories,
    recurringCount: recs.length,
    recurringTotalPaise,
    bankChargesPaise,
    foodMonthlyPaise,
    foodCut20Paise,
    foodCut20YearlyPaise: foodCut20Paise * 12,
  };
}

export function moneyMetrics(txns: Txn[]) {
  const months = byMonth(txns);
  const latest = months[months.length - 1] ?? null;
  const prev = months.length >= 2 ? months[months.length - 2] : null;

  if (!latest) {
    return {
      latestMonth: null as string | null,
      prevMonth: null as string | null,
      daysElapsed: 0,
      totalDaysInMonth: 30,
      savingsRatePct: null as number | null,
      avgDailySpendPaise: 0,
      momByCategory: [] as {
        category: Category;
        currentPaise: number;
        previousPaise: number;
        diffPaise: number;
        pctChange: number | null;
      }[],
    };
  }

  const latestDates = txns
    .filter((t) => t.txn_date.startsWith(latest.month))
    .map((t) => Number(t.txn_date.slice(8, 10)))
    .filter((d) => Number.isFinite(d) && d > 0);
  const totalDays = daysInMonth(latest.month);
  const daysElapsed = latestDates.length ? Math.max(1, Math.min(totalDays, Math.max(...latestDates))) : totalDays;

  // Savings rate includes invested money as saved: (income - spend) / income.
  const savingsRatePct =
    latest.income > 0
      ? Math.round(((latest.income - Math.max(0, latest.spend)) / latest.income) * 1000) / 10
      : null;

  const avgDailySpendPaise = Math.round(Math.max(0, latest.spend) / daysElapsed);

  const catKeys = new Set([
    ...Object.keys(latest.byCategory),
    ...Object.keys(prev?.byCategory ?? {}),
  ]);
  const momByCategory = [...catKeys]
    .map((cat) => {
      const currentPaise = latest.byCategory[cat] ?? 0;
      const previousPaise = prev?.byCategory[cat] ?? 0;
      const diffPaise = currentPaise - previousPaise;
      const pctChange =
        previousPaise > 0 ? Math.round((diffPaise / previousPaise) * 100) : null;
      return {
        category: cat as Category,
        currentPaise,
        previousPaise,
        diffPaise,
        pctChange,
      };
    })
    .filter((x) => x.currentPaise > 0 || x.previousPaise > 0)
    .sort((a, b) => Math.abs(b.diffPaise) - Math.abs(a.diffPaise));

  return {
    latestMonth: latest.month,
    prevMonth: prev?.month ?? null,
    daysElapsed,
    totalDaysInMonth: totalDays,
    savingsRatePct,
    avgDailySpendPaise,
    momByCategory,
  };
}

export function budgetStatus(
  spentPaise: number,
  budgetPaise: number,
  daysElapsed: number,
  totalDays: number
) {
  const safeSpent = Math.max(0, spentPaise);
  const safeBudget = Math.max(0, budgetPaise);
  const pct = safeBudget > 0 ? Math.round((safeSpent / safeBudget) * 100) : 0;
  const projectedPaise =
    daysElapsed > 0 ? Math.round((safeSpent / daysElapsed) * totalDays) : safeSpent;
  const projectedOverrunPaise = Math.max(0, projectedPaise - safeBudget);
  const level: "ok" | "warning" | "over" | "projected_overrun" =
    safeBudget === 0
      ? "ok"
      : pct >= 100
        ? "over"
        : pct >= 80
          ? "warning"
          : projectedPaise > safeBudget
            ? "projected_overrun"
            : "ok";

  return {
    pct,
    projectedPaise,
    projectedOverrunPaise,
    level,
  };
}

export type ReviewItem = {
  kind: "duplicate" | "bank_charge" | "spike";
  rows: number[];
  merchant: string;
  amountPaise: number;
  date: string;
  detail: string;
};

export function worthChecking(txns: Txn[]): ReviewItem[] {
  const items: ReviewItem[] = [];
  const debits = txns
    .filter((t) => t.debit_paise > 0)
    .sort((a, b) => a.txn_date.localeCompare(b.txn_date) || a.row_no - b.row_no);

  // 1. Possible duplicate payments: same merchant + exact same debit within 3 days.
  const seenDup = new Set<string>();
  for (let i = 0; i < debits.length; i++) {
    const a = debits[i];
    const ma = normalizeMerchant(a.description);
    if (!ma) continue;
    for (let j = i + 1; j < debits.length; j++) {
      const b = debits[j];
      const gap = (Date.parse(b.txn_date) - Date.parse(a.txn_date)) / 86400000;
      if (gap > 3) break;
      if (b.debit_paise === a.debit_paise && normalizeMerchant(b.description) === ma) {
        const key = `${a.row_no}-${b.row_no}`;
        if (!seenDup.has(key)) {
          seenDup.add(key);
          items.push({
            kind: "duplicate",
            rows: [a.row_no, b.row_no],
            merchant: a.description,
            amountPaise: a.debit_paise,
            date: b.txn_date,
            detail: `${a.txn_date} & ${b.txn_date}`,
          });
        }
      }
    }
  }

  // 2. Bank charges.
  for (const t of debits) {
    if (t.category === "bank_charges") {
      items.push({
        kind: "bank_charge",
        rows: [t.row_no],
        merchant: t.description,
        amountPaise: t.debit_paise,
        date: t.txn_date,
        detail: t.txn_date,
      });
    }
  }

  // 3. Unusual spikes: >= 2x category average and >= ₹500 when category has >= 3 debit rows.
  const byCat = new Map<Category, Txn[]>();
  const skipCats = new Set<Category>(["housing", "loans", "investments", "transfers", "income", "refund"]);
  for (const t of debits) {
    if (skipCats.has(t.category)) continue;
    const list = byCat.get(t.category) ?? [];
    list.push(t);
    byCat.set(t.category, list);
  }
  for (const [cat, list] of byCat.entries()) {
    if (list.length < 3) continue;
    const avg = list.reduce((s, t) => s + t.debit_paise, 0) / list.length;
    for (const t of list) {
      if (t.debit_paise >= avg * 2 && t.debit_paise >= 500_00) {
        items.push({
          kind: "spike",
          rows: [t.row_no],
          merchant: t.description,
          amountPaise: t.debit_paise,
          date: t.txn_date,
          detail: cat,
        });
      }
    }
  }

  return items;
}

export type UpcomingBill = {
  merchant: string;
  category: Category;
  lastDate: string;
  nextDueDate: string;
  monthlyPaise: number;
  previousPaise: number;
  priceChangePaise: number;
  priceChangePct: number | null;
  rows: number[];
};

export function upcomingBills(txns: Txn[]): UpcomingBill[] {
  const recs = recurring(txns);
  const byRow = new Map<number, Txn>(txns.map((t) => [t.row_no, t]));

  return recs.map((r) => {
    const matched = r.rows
      .map((rn) => byRow.get(rn))
      .filter((t): t is Txn => Boolean(t))
      .sort((a, b) => a.txn_date.localeCompare(b.txn_date));
    const latest = matched[matched.length - 1];
    const previous = matched.length >= 2 ? matched[matched.length - 2] : latest;

    const lastDate = latest?.txn_date ?? "";
    const lastMs = Date.parse(lastDate);
    const nextDueDate = Number.isNaN(lastMs)
      ? ""
      : new Date(lastMs + 30 * 86400000).toISOString().slice(0, 10);

    const priceChangePaise = (latest?.debit_paise ?? r.monthlyPaise) - (previous?.debit_paise ?? r.monthlyPaise);
    const priceChangePct =
      previous && previous.debit_paise > 0
        ? Math.round((priceChangePaise / previous.debit_paise) * 1000) / 10
        : null;

    return {
      merchant: r.merchant,
      category: r.category,
      lastDate,
      nextDueDate,
      monthlyPaise: r.monthlyPaise,
      previousPaise: previous?.debit_paise ?? r.monthlyPaise,
      priceChangePaise,
      priceChangePct,
      rows: r.rows,
    };
  });
}

export function monthEndEstimate(txns: Txn[], closingPaise: number | null) {
  if (!txns.length) return null;
  const latestTxn = [...txns].sort((a, b) => a.txn_date.localeCompare(b.txn_date) || a.row_no - b.row_no).pop()!;
  const latestBalancePaise = closingPaise ?? latestTxn.balance_paise ?? null;
  if (latestBalancePaise === null) return null;

  const metrics = moneyMetrics(txns);
  const remainingDays = Math.max(0, metrics.totalDaysInMonth - metrics.daysElapsed);
  const bills = upcomingBills(txns);
  const remainingBillsPaise = bills
    .filter((b) => {
      const dueDay = Number(b.lastDate.slice(8, 10));
      return Number.isFinite(dueDay) && dueDay > metrics.daysElapsed;
    })
    .reduce((s, b) => s + b.monthlyPaise, 0);

  const remainingDailySpendPaise = remainingDays * metrics.avgDailySpendPaise;
  const estimatedBalancePaise =
    latestBalancePaise - remainingBillsPaise - remainingDailySpendPaise;

  return {
    latestBalancePaise,
    remainingDays,
    remainingBillsPaise,
    remainingDailySpendPaise,
    estimatedBalancePaise,
    month: metrics.latestMonth,
  };
}
