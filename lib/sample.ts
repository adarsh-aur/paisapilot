import type { Txn } from "./types";
import { ruleCategory } from "./categories";

/** Synthetic three-month statement. Balances are computed, so it always reconciles. */
export function sampleStatement() {
  const openingPaise = 25_000_00;
  const rows: [string, string, number, number][] = [];
  const months = ["2026-10", "2026-11", "2026-12"];
  months.forEach((m, i) => {
    rows.push(
      [`${m}-01`, "SALARY ACME TECH", 0, 72000], [`${m}-02`, "UPI RENT LANDLORD", 18000, 0],
      [`${m}-03`, "NACH SIP MUTUAL FUND", 5000, 0], [`${m}-05`, "NETFLIX AUTOPAY", 649, 0],
      [`${m}-06`, "SPOTIFY AUTOPAY", 119, 0], [`${m}-07`, "GOOGLE ONE AUTOPAY", 130, 0],
      [`${m}-09`, "UPI SWIGGY ORDER", 1450 + i * 520, 0], [`${m}-11`, "UPI BLINKIT", 2300, 0],
      [`${m}-13`, "UPI ZOMATO ORDER", 980 + i * 310, 0], [`${m}-15`, "AIRTEL BROADBAND", 999, 0],
      [`${m}-16`, "UBER TRIP", 640 + i * 90, 0], [`${m}-18`, "AMAZON PURCHASE", 3200 - i * 400, 0],
      [`${m}-20`, "UPI SWIGGY ORDER", 1720 + i * 480, 0], [`${m}-22`, "SMS ALERT CHARGE", 29.5, 0],
      [`${m}-24`, "UPI RAHUL K", 2500, 0], [`${m}-27`, "CESC ELECTRIC BILL", 1340, 0],
    );
  });
  rows.push(["2026-12-28", "REFUND AMAZON", 0, 799]);
  let bal = openingPaise;
  const txns: Txn[] = rows.map(([txn_date, description, debit, credit], i) => {
    const debit_paise = Math.round(debit * 100), credit_paise = Math.round(credit * 100);
    bal += credit_paise - debit_paise;
    const rule = ruleCategory(description, credit_paise > 0);
    return { row_no: i + 1, txn_date, description, debit_paise, credit_paise, balance_paise: bal,
      category: rule ?? "other", category_source: rule ? "rule" : "none", confidence: null };
  });
  return { bankName: "Sample Bank (synthetic data)", openingPaise, closingPaise: bal, txns };
}
