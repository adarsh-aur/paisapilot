import { test } from "node:test";
import assert from "node:assert/strict";
import { sampleStatement } from "../lib/sample";
import { reconcile, summarise, recurring, fdMaturity, depositIllustration, sipValue, simulate, navCagr } from "../lib/analytics";
import { toPaise } from "../lib/money";

const s = sampleStatement();
test("sample reconciles", () => assert.equal(reconcile(s.txns, s.openingPaise, s.closingPaise).status, "verified"));
test("a missing row is caught", () => assert.equal(reconcile(s.txns.filter((t) => t.row_no !== 8), s.openingPaise, s.closingPaise).status, "mismatch"));
test("refunds are not income", () => { const x = summarise(s.txns); assert.equal(x.income, 72000_00 * 3); assert.equal(x.refunds, 799_00); assert.equal(x.surplus, x.income - x.spend - x.invested); });
test("subscriptions are recurring", () => { const names = recurring(s.txns).map((r) => r.merchant); assert.ok(names.includes("NETFLIX")); assert.ok(!names.some((n) => n.includes("SWIGGY"))); });
test("fd", () => assert.equal(fdMaturity(100000_00, 7.25, 12).maturityPaise, 107449_50));
test("depositIllustration handles bank, LIC yearly, and Post Office annual payout", () => {
  const bank = depositIllustration(100000_00, 6.90, 36, "HDFC Bank");
  assert.equal(bank.mode, "quarterly_compounding");
  assert.equal(bank.totalPaise, fdMaturity(100000_00, 6.90, 36, 4).maturityPaise);

  const lic = depositIllustration(100000_00, 7.95, 36, "LIC Housing Finance deposit (company, not DICGC insured)");
  assert.equal(lic.mode, "yearly_compounding");
  assert.equal(lic.totalPaise, Math.round(100000_00 * Math.pow(1.0795, 3)));

  const po = depositIllustration(100000_00, 7.50, 60, "Post Office Time Deposit (government scheme)");
  assert.equal(po.mode, "annual_payout");
  const expectedYr = Math.round(100000_00 * (Math.pow(1 + 0.075 / 4, 4) - 1));
  assert.equal(po.yearlyInterestPaise, expectedYr);
  assert.equal(po.interestPaise, expectedYr * 5);
  assert.equal(po.totalPaise, 100000_00 + expectedYr * 5);
});
test("sip", () => assert.equal(Math.round(sipValue(5000_00, 15, 60).valuePaise / 100), 448408));
test("simulate", () => assert.equal(simulate({ food: 100000, fun: 50000 }, 6).totalPaise, 900000));
test("money parsing", () => { assert.equal(toPaise("₹1,23,456.70"), 12345670); assert.equal(toPaise(""), 0); });
test("cagr", () => { assert.equal(Math.round(navCagr([{ date: "28-12-2026", nav: "121" }, { date: "26-12-2025", nav: "110" }], 1)!), 10); assert.equal(navCagr([{ date: "28-12-2026", nav: "121" }], 3), null); });

import { parseStatementCsv } from "../lib/csv";
import { leaks } from "../lib/analytics";
import { readFileSync } from "node:fs";
test("sample csv round-trips and reconciles", () => {
  const c = parseStatementCsv(readFileSync("public/sample-statement.csv", "utf8"));
  assert.equal(c.openingPaise, s.openingPaise); assert.equal(c.closingPaise, s.closingPaise); assert.equal(c.rows.length, s.txns.length);
});
test("bad csv date is rejected", () => assert.throws(() => parseStatementCsv("date,description,debit,credit,balance\n31/02/2026,x,1,,1")));
test("leaks exclude rent and sip", () => { const l = leaks(s.txns); assert.deepEqual(l.map((x) => x.kind).sort(), ["bank_charges", "food", "subscriptions"]); assert.equal(l.find((x) => x.kind === "subscriptions")!.yearlyPaise, (649 + 119 + 130) * 1200); });
