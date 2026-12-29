import type { Txn } from "./types";

/** Proof that extraction is complete: opening + credits - debits = closing, plus a row-by-row check. */
export function reconcile(txns: Txn[], openingPaise: number | null, closingPaise: number | null) {
  const credits = txns.reduce((s, t) => s + t.credit_paise, 0);
  const debits = txns.reduce((s, t) => s + t.debit_paise, 0);
  let firstBadRow: number | null = null;
  let prev = openingPaise;
  for (const t of txns) {
    if (prev !== null && t.balance_paise !== null && prev + t.credit_paise - t.debit_paise !== t.balance_paise) { firstBadRow = t.row_no; break; }
    prev = t.balance_paise ?? (prev === null ? null : prev + t.credit_paise - t.debit_paise);
  }
  if (openingPaise === null || closingPaise === null) return { status: "unverifiable" as const, differencePaise: null, firstBadRow, credits, debits };
  const differencePaise = openingPaise + credits - debits - closingPaise;
  return { status: differencePaise === 0 && firstBadRow === null ? ("verified" as const) : ("mismatch" as const), differencePaise, firstBadRow, credits, debits };
}

/** Transfers and investments are not spending. Refunds reduce spending and are not income. */
export function summarise(txns: Txn[]) {
  let income = 0, spend = 0, invested = 0, refunds = 0;
  const byCategory: Record<string, number> = {};
  for (const t of txns) {
    if (t.credit_paise > 0) {
      if (t.category === "refund") refunds += t.credit_paise;
      else if (t.category === "income") income += t.credit_paise;
      continue;
    }
    if (t.category === "transfers") continue;
    if (t.category === "investments") { invested += t.debit_paise; continue; }
    spend += t.debit_paise;
    byCategory[t.category] = (byCategory[t.category] ?? 0) + t.debit_paise;
  }
  spend -= refunds;
  return { income, spend, invested, refunds, surplus: income - spend - invested, byCategory };
}

export const byMonth = (txns: Txn[]) =>
  [...new Set(txns.map((t) => t.txn_date.slice(0, 7)))].sort()
    .map((month) => ({ month, ...summarise(txns.filter((t) => t.txn_date.startsWith(month))) }));

const merchantKey = (d: string) => d.toUpperCase().replace(/UPI|NACH|POS|ACH|AUTOPAY/g, "").replace(/[^A-Z ]/g, " ").trim().split(/\s+/).slice(0, 2).join(" ");

/** Same merchant, amount within 10%, roughly monthly gaps, at least twice. */
export function recurring(txns: Txn[]) {
  const groups = new Map<string, Txn[]>();
  for (const t of txns) if (t.debit_paise > 0 && t.category !== "transfers") {
    const k = merchantKey(t.description);
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }
  return [...groups.entries()].flatMap(([merchant, list]) => {
    if (list.length < 2) return [];
    list.sort((a, b) => a.txn_date.localeCompare(b.txn_date));
    const monthly = list.slice(1).every((t, i) => {
      const gap = (Date.parse(t.txn_date) - Date.parse(list[i].txn_date)) / 86400000;
      return gap >= 25 && gap <= 35 && Math.abs(t.debit_paise - list[i].debit_paise) <= list[i].debit_paise * 0.1;
    });
    if (!monthly) return [];
    const latest = list[list.length - 1];
    return [{ merchant, category: latest.category, monthlyPaise: latest.debit_paise, yearlyPaise: latest.debit_paise * 12, rows: list.map((t) => t.row_no) }];
  }).sort((a, b) => b.yearlyPaise - a.yearlyPaise);
}

/** cuts: category -> rupees-in-paise the user chooses to spend less each month. */
export const simulate = (cuts: Record<string, number>, months: number) => {
  const monthlyPaise = Object.values(cuts).reduce((s, v) => s + Math.max(0, v), 0);
  return { monthlyPaise, totalPaise: monthlyPaise * months };
};

/** Illustrative cumulative FD. Banks may use different day-count rules. */
export const fdMaturity = (principalPaise: number, annualRatePct: number, months: number, perYear = 4) => {
  const maturityPaise = Math.round(principalPaise * Math.pow(1 + annualRatePct / 100 / perYear, (perYear * months) / 12));
  return { maturityPaise, interestPaise: maturityPaise - principalPaise };
};

/**
 * Deposit illustration by issuer rule:
 * - Post Office TD: quarterly compounding within each year, paid out yearly without reinvestment.
 * - LIC Housing Finance: cumulative yearly compounding.
 * - Banks: quarterly compounding.
 */
export const depositIllustration = (principalPaise: number, annualRatePct: number, months: number, issuerName: string) => {
  if (/post office/i.test(issuerName)) {
    const yearlyInterestPaise = Math.round(principalPaise * (Math.pow(1 + annualRatePct / 100 / 4, 4) - 1));
    const interestPaise = Math.round(yearlyInterestPaise * (months / 12));
    return {
      mode: "annual_payout" as const,
      yearlyInterestPaise,
      interestPaise,
      totalPaise: principalPaise + interestPaise,
    };
  }
  const perYear = /lic housing finance/i.test(issuerName) ? 1 : 4;
  const { maturityPaise, interestPaise } = fdMaturity(principalPaise, annualRatePct, months, perYear);
  return {
    mode: perYear === 1 ? ("yearly_compounding" as const) : ("quarterly_compounding" as const),
    yearlyInterestPaise: null,
    interestPaise,
    totalPaise: maturityPaise,
  };
};

/** Contribution at the start of each month. The return is an assumption chosen by the user. */
export const sipValue = (monthlyPaise: number, annualRatePct: number, months: number) => {
  const r = annualRatePct / 100 / 12;
  const valuePaise = Math.round(r === 0 ? monthlyPaise * months : monthlyPaise * ((Math.pow(1 + r, months) - 1) / r) * (1 + r));
  return { investedPaise: monthlyPaise * months, valuePaise };
};

/** data: newest first, as MFAPI returns it (date dd-mm-yyyy). Returns annualised % or null. */
export function navCagr(data: { date: string; nav: string }[], years: number) {
  if (!data.length) return null;
  const parse = (d: string) => { const [dd, mm, yyyy] = d.split("-").map(Number); return Date.UTC(yyyy, mm - 1, dd); };
  const latest = data[0];
  const end = new Date(parse(latest.date));
  const target = Date.UTC(end.getUTCFullYear() - years, end.getUTCMonth(), end.getUTCDate());
  const start = data.find((p) => parse(p.date) <= target);
  if (!start || target - parse(start.date) > 10 * 86400000 || Number(start.nav) <= 0) return null;
  return (Math.pow(Number(latest.nav) / Number(start.nav), 1 / years) - 1) * 100;
}

/** Spending worth reviewing. Rent, EMIs, utilities and SIPs are deliberately excluded. */
export function leaks(txns: Txn[]) {
  const months = Math.max(1, new Set(txns.map((t) => t.txn_date.slice(0, 7))).size);
  const subscriptions = recurring(txns).filter((r) => r.category === "subscriptions");
  const yearly = (category: string) => {
    const list = txns.filter((t) => t.category === category && t.debit_paise > 0);
    return { yearlyPaise: Math.round((list.reduce((s, t) => s + t.debit_paise, 0) / months) * 12), rows: list.map((t) => t.row_no) };
  };
  return [
    { kind: "subscriptions", title: "Subscriptions", yearlyPaise: subscriptions.reduce((s, r) => s + r.yearlyPaise, 0), rows: subscriptions.flatMap((r) => r.rows) },
    { kind: "food", title: "Food delivery and dining", ...yearly("food") },
    { kind: "bank_charges", title: "Bank charges", ...yearly("bank_charges") },
  ].filter((l) => l.yearlyPaise > 0).sort((a, b) => b.yearlyPaise - a.yearlyPaise);
}
