import { PDFDocument } from "pdf-lib";
import { requireUser, consumeQuota } from "@/lib/server/auth";
import { sarvam, errorResponse, AppError } from "@/lib/server/sarvam";

export const maxDuration = 60;
const MAX_BYTES = 4 * 1024 * 1024, MAX_PAGES = 10;
const num = (description: string) => ({ type: "number", description });
const str = (description: string) => ({ type: "string", description });
const SCHEMA = {
  type: "object",
  properties: {
    bank_name: str("Name of the bank"),
    opening_balance: num("Opening balance of the statement period"),
    closing_balance: num("Closing balance of the statement period"),
    transactions: {
      type: "array", description: "Every transaction row, in the printed order",
      items: { type: "object", properties: {
        date: str("Transaction date in YYYY-MM-DD"), description: str("Narration exactly as printed"),
        debit: num("Withdrawal amount, 0 if none"), credit: num("Deposit amount, 0 if none"), balance: num("Running balance after this row"),
      } },
    },
  },
};

export async function POST(req: Request) {
  try {
    const { db, userId } = await requireUser(req);
    const file = (await req.formData()).get("file");
    if (!(file instanceof File)) throw new AppError(400, "NO_FILE", "Choose a file to upload.");
    if (file.size > MAX_BYTES) throw new AppError(413, "TOO_LARGE", "The file must be under 4 MB.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const isPdf = bytes.subarray(0, 5).toString() === "%PDF-";
    const isPng = bytes.subarray(0, 4).toString("hex") === "89504e47";
    const isJpg = bytes.subarray(0, 3).toString("hex") === "ffd8ff";
    if (!isPdf && !isPng && !isJpg) throw new AppError(415, "BAD_TYPE", "Upload a PDF, PNG or JPG.");
    let pages = 1;
    if (isPdf) {
      try { pages = (await PDFDocument.load(bytes)).getPageCount(); }
      catch { throw new AppError(400, "LOCKED_PDF", "This PDF is password-protected or damaged. Remove the password and try again."); }
    }
    if (pages > MAX_PAGES) throw new AppError(413, "TOO_MANY_PAGES", `The demo accepts up to ${MAX_PAGES} pages.`);
    const client = sarvam();
    await consumeQuota(userId, "extract_pages", pages);
    const type = isPdf ? "application/pdf" : isPng ? "image/png" : "image/jpeg";
    const filename = isPdf ? "statement.pdf" : isPng ? "statement.png" : "statement.jpg";
    const job = await client.docAi.extract({ file: [{ data: bytes, filename, contentType: type }], schema: JSON.stringify(SCHEMA), mode: "basic" });
    const { data, error } = await db.from("documents")
      .insert({ file_name: file.name.slice(0, 120), source: "upload", status: "processing", job_id: job.job_id })
      .select("id").single();
    if (error) throw new AppError(500, "DB_ERROR", "Could not save the upload.");
    return Response.json({ documentId: data.id, status: "processing" });
  } catch (e) { return errorResponse(e); }
}
