"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;
export function supabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return (client ??= createClient(url, key));
}

let pending: Promise<string> | null = null;
/** One anonymous account per browser. The shared promise stops duplicate sign-ins. */
export function accessToken() {
  return (pending ??= (async () => {
    const sb = supabase();
    if (!sb) throw new Error("The database is not configured yet.");
    let { data: { session } } = await sb.auth.getSession();
    if (!session) {
      const { data, error } = await sb.auth.signInAnonymously();
      if (error || !data.session) throw new Error("Could not start a private session.");
      session = data.session;
    }
    return session.access_token;
  })().finally(() => { pending = null; }));
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${await accessToken()}`);
  if (typeof init.body === "string") headers.set("content-type", "application/json");
  const res = await fetch(path, { ...init, headers });
  const body = await res.json().catch(() => null);
  if (!res.ok || body === null) throw new Error(body?.message ?? "Request failed. Please try again.");
  return body as T;
}
