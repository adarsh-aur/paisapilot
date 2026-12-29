import "server-only";
import { createClient } from "@supabase/supabase-js";
import { AppError } from "./sarvam";

const env = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !pub || !secret) throw new AppError(503, "DB_NOT_CONFIGURED", "The database is not configured yet.");
  return { url, pub, secret };
};
const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

/** Verifies the caller and returns a client that obeys Row Level Security as that user. */
export async function requireUser(req: Request) {
  const { url, pub } = env();
  const token = req.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token) throw new AppError(401, "NO_SESSION", "Please refresh the page and try again.");
  const db = createClient(url, pub, { ...noSession, global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) throw new AppError(401, "BAD_SESSION", "Your session expired. Refresh the page.");
  return { db, userId: data.user.id };
}

/** Protects your credits. The secret key is used ONLY here. */
export async function consumeQuota(userId: string, kind: "extract_pages" | "chat" | "stt" | "tts_chars" | "prism", units = 1) {
  const { url, secret } = env();
  const admin = createClient(url, secret, noSession);
  const { data, error } = await admin.rpc("consume_quota", { p_user: userId, p_kind: kind, p_units: units });
  if (error) throw new AppError(500, "QUOTA_ERROR", "Could not check usage limits.");
  if (!data) throw new AppError(429, "DAILY_LIMIT", "Today's demo limit for this feature is used up. Sample data still works.");
}
