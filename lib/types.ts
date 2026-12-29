import type { Category } from "./categories";
export type Txn = {
  id?: string; row_no: number; txn_date: string; description: string;
  debit_paise: number; credit_paise: number; balance_paise: number | null;
  category: Category; category_source: "rule" | "prism" | "user" | "none"; confidence: number | null;
};
