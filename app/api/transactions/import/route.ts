import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { errorResponse, AppError } from "@/lib/server/sarvam";
import { categorise } from "@/lib/server/categorise";
import { sampleStatement } from "@/lib/sample";

export const maxDuration = 60;
const money = z.number().int().min(0).max(1e13);
const Body = z.discriminatedUnion("source", [
  z.object({ source: z.literal("sample") }),
  z.object({
    source: z.literal("csv"), fileName: z.string().max(120),
    openingPaise: z.number().int().nullable(), closingPaise: z.number().int().nullable(),
    rows: z.array(z.object({ txn_date: z.iso.date(), description: z.string().max(300), debit_paise: money, credit_paise: money, balance_paise: z.number().int().nullable() })).min(1).max(1000),
  }),
]);

export async function POST(req: Request) {
  try {
    const { db, userId } = await requireUser(req);
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw new AppError(400, "BAD_INPUT", "The file does not match the CSV template.");
    const b = parsed.data;
    const s = b.source === "sample" ? sampleStatement() : null;
    const txns = s ? s.txns : await categorise(userId, (b as Extract<typeof b, { source: "csv" }>).rows.map((r, i) => ({ ...r, row_no: i + 1 })));
    if (s) await db.from("documents").delete().eq("source", "sample");
    const { data: doc, error } = await db.from("documents").insert({
      source: b.source, status: "ready",
      file_name: b.source === "csv" ? b.fileName : "sample-statement",
      bank_name: s?.bankName ?? null,
      opening_paise: b.source === "csv" ? b.openingPaise : s!.openingPaise,
      closing_paise: b.source === "csv" ? b.closingPaise : s!.closingPaise,
    }).select("id").single();
    if (error) throw new AppError(500, "DB_ERROR", "Could not save the data.");
    const { error: e2 } = await db.from("transactions").insert(txns.map((t) => ({ ...t, document_id: doc.id })));
    if (e2) throw new AppError(500, "DB_ERROR", "Could not save the transactions.");
    return Response.json({ documentId: doc.id, status: "ready" });
  } catch (e) { return errorResponse(e); }
}
