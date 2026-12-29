import "server-only";
import { CATEGORIES, ruleCategory, type Category } from "../categories";
import type { Txn } from "../types";
import { sarvam } from "./sarvam";
import { consumeQuota } from "./auth";

/** Rules first; Sarvam Prism only for what rules cannot decide. Failure never blocks the import. */
export async function categorise(userId: string, raw: Omit<Txn, "category" | "category_source" | "confidence">[]): Promise<Txn[]> {
  const txns: Txn[] = raw.map((t) => {
    const c = ruleCategory(t.description, t.credit_paise > 0);
    return { ...t, category: c ?? "other", category_source: c ? "rule" : "none", confidence: null };
  });
  const unknown = txns.filter((t) => t.category_source === "none").slice(0, 60);
  for (let i = 0; i < unknown.length; i += 20) {
    const batch = unknown.slice(i, i + 20);
    try {
      await consumeQuota(userId, "prism");
      const res = await sarvam().decisions.create({
        model: "sarvam-prism",
        state: batch.map((t) => ({ id: `t${t.row_no}`, description: t.description, direction: t.credit_paise > 0 ? "credit" : "debit" })),
        questions: Object.fromEntries(batch.map((t) => [`t${t.row_no}`, { type: "choice" as const, instructions: `Which category is the bank transaction with id t${t.row_no}?`, criteria: { ...CATEGORIES } }])),
      });
      for (const t of batch) {
        const a = res.answers[`t${t.row_no}`];
        if (a?.type === "choice" && a.confidence >= 0.6 && a.choice in CATEGORIES) {
          t.category = a.choice as Category; t.category_source = "prism"; t.confidence = a.confidence;
        }
      }
    } catch (e) {
      console.error("categorise_skipped", e instanceof Error ? e.name : "unknown");
      break;
    }
  }
  return txns;
}
