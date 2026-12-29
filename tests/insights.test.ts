import { test } from "node:test";
import assert from "node:assert/strict";
import { sampleStatement } from "../lib/sample";
import {
  budgetStatus,
  daysInMonth,
  moneyMetrics,
  monthEndEstimate,
  monthStory,
  upcomingBills,
  worthChecking,
} from "../lib/insights";
import type { Txn } from "../lib/types";

const sample = sampleStatement();

test("daysInMonth handles leap and normal months", () => {
  assert.equal(daysInMonth("2026-12"), 31);
  assert.equal(daysInMonth("2026-11"), 30);
  assert.equal(daysInMonth("2026-02"), 28);
  assert.equal(daysInMonth("2024-02"), 29);
});

test("monthStory computes top categories, bank charges, and 20% food cut", () => {
  const story = monthStory(sample.txns, "2026-12");
  assert.ok(story);
  assert.equal(story.month, "2026-12");
  assert.equal(story.incomePaise, 72000_00);
  assert.equal(story.bankChargesPaise, 29_50);
  assert.equal(story.topCategories.length, 3);
  assert.equal(story.foodCut20Paise, Math.round(story.foodMonthlyPaise * 0.2));
  assert.equal(story.foodCut20YearlyPaise, story.foodCut20Paise * 12);
});

test("moneyMetrics calculates savings rate, avg daily spend, and MoM change", () => {
  const m = moneyMetrics(sample.txns);
  assert.equal(m.latestMonth, "2026-12");
  assert.equal(m.prevMonth, "2026-11");
  assert.ok(m.savingsRatePct !== null && m.savingsRatePct > 0);
  assert.ok(m.avgDailySpendPaise > 0);
  const foodMom = m.momByCategory.find((c) => c.category === "food");
  assert.ok(foodMom && foodMom.diffPaise > 0);
});

test("budgetStatus triggers warning at 80%, over at 100%, and projected overrun", () => {
  assert.equal(budgetStatus(700_00, 1000_00, 25, 30).level, "ok");
  assert.equal(budgetStatus(850_00, 1000_00, 28, 30).level, "warning");
  assert.equal(budgetStatus(1050_00, 1000_00, 20, 30).level, "over");
  const proj = budgetStatus(500_00, 1000_00, 10, 30);
  assert.equal(proj.level, "projected_overrun");
  assert.equal(proj.projectedPaise, 1500_00);
  assert.equal(proj.projectedOverrunPaise, 500_00);
});

test("worthChecking flags duplicates, bank charges, and spikes", () => {
  const custom: Txn[] = [
    { row_no: 1, txn_date: "2026-12-01", description: "UPI SWIGGY ORDER", debit_paise: 300_00, credit_paise: 0, balance_paise: 9700_00, category: "food", category_source: "rule", confidence: null },
    { row_no: 2, txn_date: "2026-12-02", description: "UPI SWIGGY ORDER", debit_paise: 300_00, credit_paise: 0, balance_paise: 9400_00, category: "food", category_source: "rule", confidence: null },
    { row_no: 3, txn_date: "2026-12-05", description: "UPI SWIGGY FEAST", debit_paise: 2500_00, credit_paise: 0, balance_paise: 6900_00, category: "food", category_source: "rule", confidence: null },
    { row_no: 4, txn_date: "2026-12-10", description: "SMS ALERT CHARGE", debit_paise: 29_50, credit_paise: 0, balance_paise: 6870_50, category: "bank_charges", category_source: "rule", confidence: null },
  ];
  const items = worthChecking(custom);
  assert.ok(items.some((i) => i.kind === "duplicate" && i.rows[0] === 1 && i.rows[1] === 2));
  assert.ok(items.some((i) => i.kind === "bank_charge" && i.rows[0] === 4));
  assert.ok(items.some((i) => i.kind === "spike" && i.rows[0] === 3));
});

test("upcomingBills detects recurring payments and price changes", () => {
  const custom: Txn[] = [
    { row_no: 1, txn_date: "2026-11-05", description: "NETFLIX AUTOPAY", debit_paise: 649_00, credit_paise: 0, balance_paise: 5000_00, category: "subscriptions", category_source: "rule", confidence: null },
    { row_no: 2, txn_date: "2026-12-05", description: "NETFLIX AUTOPAY", debit_paise: 699_00, credit_paise: 0, balance_paise: 4301_00, category: "subscriptions", category_source: "rule", confidence: null },
  ];
  const bills = upcomingBills(custom);
  assert.equal(bills.length, 1);
  assert.equal(bills[0].monthlyPaise, 699_00);
  assert.equal(bills[0].priceChangePaise, 50_00);
  assert.equal(bills[0].nextDueDate, "2027-01-04");
});

test("monthEndEstimate subtracts remaining days spend and due bills", () => {
  const est = monthEndEstimate(sample.txns, sample.closingPaise);
  assert.ok(est);
  assert.equal(est.latestBalancePaise, sample.closingPaise);
  assert.equal(
    est.estimatedBalancePaise,
    est.latestBalancePaise - est.remainingBillsPaise - est.remainingDailySpendPaise
  );
});
