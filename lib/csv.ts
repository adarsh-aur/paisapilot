import Papa from "papaparse";
import { toPaise } from "./money";

/** Columns: date,description,debit,credit,balance. Dates: YYYY-MM-DD or DD/MM/YYYY or DD-MM-YYYY. */
export function parseStatementCsv(text: string) {
  const { data } = Papa.parse<Record<string, string>>(text.trim(), { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase() });
  const isoDate = (v = "") => {
    const m = v.trim().match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    const iso = m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : v.trim();
    const t = Date.parse(iso);
    return /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(t) && new Date(t).toISOString().startsWith(iso) ? iso : null;
  };
  const rows = data.map((r, i) => {
    const txn_date = isoDate(r.date);
    if (!txn_date) throw new Error(`Row ${i + 2}: unreadable date "${r.date ?? ""}".`);
    return { txn_date, description: (r.description ?? "").slice(0, 300), debit_paise: Math.abs(toPaise(r.debit)), credit_paise: Math.abs(toPaise(r.credit)), balance_paise: r.balance?.trim() ? toPaise(r.balance) : null };
  });
  if (!rows.length) throw new Error("The CSV has no rows.");
  if (rows.length > 1000) throw new Error("The demo accepts up to 1,000 rows.");
  if (rows[0].txn_date > rows[rows.length - 1].txn_date) rows.reverse();
  const first = rows[0], last = rows[rows.length - 1];
  return { rows, openingPaise: first.balance_paise === null ? null : first.balance_paise - first.credit_paise + first.debit_paise, closingPaise: last.balance_paise };
}
