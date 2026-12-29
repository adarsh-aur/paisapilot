import { requireUser } from "@/lib/server/auth";
import { sarvam, errorResponse, AppError } from "@/lib/server/sarvam";
import { categorise } from "@/lib/server/categorise";
import { toPaise } from "@/lib/money";

export const maxDuration = 60;
type Row = { date?: string; description?: string; debit?: number; credit?: number; balance?: number | null };

/** The browser polls this every 4 seconds. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { db, userId } = await requireUser(req);
    const { id } = await ctx.params;
    const { data: doc } = await db.from("documents").select("*").eq("id", id).maybeSingle(); // RLS: own rows only
    if (!doc) throw new AppError(404, "NOT_FOUND", "Document not found.");
    if (doc.status !== "processing" || !doc.job_id) return Response.json({ status: doc.status });

    const client = sarvam();
    const job = await client.docAi.getStatus(doc.job_id);
    const state = job.status.toLowerCase();
    if (state === "failed" || state === "rejected") {
      await db.from("documents").update({ status: "failed" }).eq("id", id);
      return Response.json({ status: "failed" });
    }
    if (state !== "completed" && state !== "partially_completed") return Response.json({ status: "processing" });

    const res = (await client.docAi.getResults(doc.job_id)) as unknown as {
      result?: { bank_name?: string; opening_balance?: number; closing_balance?: number; transactions?: Row[] };
    };
    const out = res.result;
    const rows = (out?.transactions ?? []).filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date ?? "") && !Number.isNaN(Date.parse(r.date!)));
    if (rows.length > 1 && rows[0].date! > rows[rows.length - 1].date!) rows.reverse(); // newest-first statements
    if (!rows.length) {
      await db.from("documents").update({ status: "failed" }).eq("id", id);
      return Response.json({ status: "failed", message: "No transactions were found. Try a clearer statement or a CSV." });
    }
    const txns = await categorise(userId, rows.map((r, i) => ({
      row_no: i + 1, txn_date: r.date!, description: String(r.description ?? "").slice(0, 300),
      debit_paise: Math.abs(toPaise(r.debit)), credit_paise: Math.abs(toPaise(r.credit)),
      balance_paise: r.balance === null || r.balance === undefined ? null : toPaise(r.balance),
    })));
    const { error } = await db.from("transactions")
      .upsert(txns.map((t) => ({ ...t, document_id: id })), { onConflict: "document_id,row_no" });
    if (error) throw new AppError(500, "DB_ERROR", "Could not save the transactions.");
    await db.from("documents").update({
      status: state === "completed" && rows.length === out!.transactions!.length ? "ready" : "partial",
      bank_name: out?.bank_name ?? null,
      opening_paise: out?.opening_balance == null ? null : toPaise(out.opening_balance),
      closing_paise: out?.closing_balance == null ? null : toPaise(out.closing_balance),
    }).eq("id", id);
    return Response.json({ status: "ready" });
  } catch (e) { return errorResponse(e); }
}
