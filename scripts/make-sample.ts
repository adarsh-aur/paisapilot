/** npm run sample  ->  public/sample-statement.pdf and .csv (synthetic data only) */
import { writeFileSync, mkdirSync } from "node:fs";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { sampleStatement } from "../lib/sample";

const s = sampleStatement();
const f = (p: number) => (p / 100).toFixed(2);

async function main() {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Courier), bold = await pdf.embedFont(StandardFonts.CourierBold);
  let page = pdf.addPage([595, 842]), y = 800;
  const line = (cols: string[], b = false) => {
    [40, 120, 330, 405, 480].forEach((x, i) => page.drawText(cols[i] ?? "", { x, y, size: 9, font: b ? bold : font }));
    y -= 15;
  };
  page.drawText("SAMPLE BANK - SYNTHETIC STATEMENT (not a real account)", { x: 40, y, size: 11, font: bold }); y -= 24;
  page.drawText(`Opening balance: ${f(s.openingPaise)}    Closing balance: ${f(s.closingPaise)}`, { x: 40, y, size: 10, font }); y -= 26;
  line(["Date", "Description", "Debit", "Credit", "Balance"], true);
  for (const t of s.txns) {
    if (y < 50) { page = pdf.addPage([595, 842]); y = 800; line(["Date", "Description", "Debit", "Credit", "Balance"], true); }
    line([t.txn_date, t.description, t.debit_paise ? f(t.debit_paise) : "", t.credit_paise ? f(t.credit_paise) : "", f(t.balance_paise!)]);
  }
  mkdirSync("public", { recursive: true });
  writeFileSync("public/sample-statement.pdf", await pdf.save());
  writeFileSync("public/sample-statement.csv", ["date,description,debit,credit,balance", ...s.txns.map((t) => [t.txn_date, t.description, f(t.debit_paise), f(t.credit_paise), f(t.balance_paise!)].join(","))].join("\n"));
  console.log("rows", s.txns.length, "pages", pdf.getPageCount());
}
main();
