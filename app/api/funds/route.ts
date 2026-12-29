import { errorResponse, AppError } from "@/lib/server/sarvam";
import { navCagr } from "@/lib/analytics";

/** /api/funds?q=parag  or  /api/funds?code=122639  (MFAPI needs no key) */
export async function GET(req: Request) {
  try {
    const p = new URL(req.url).searchParams;
    const code = p.get("code"), q = p.get("q")?.trim();
    if (code && !/^\d{3,8}$/.test(code)) throw new AppError(400, "BAD_INPUT", "Invalid scheme code.");
    if (!code && (!q || q.length < 3 || q.length > 60)) throw new AppError(400, "BAD_INPUT", "Type at least 3 letters.");
    const url = code ? `https://api.mfapi.in/mf/${code}` : `https://api.mfapi.in/mf/search?q=${encodeURIComponent(q!)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok) throw new AppError(502, "MF_UNAVAILABLE", "Fund data is unavailable right now.");
    const json = await res.json();
    if (!code) return Response.json({ results: json.slice(0, 20) });
    const data: { date: string; nav: string }[] = json.data ?? [];
    return Response.json({
      meta: json.meta, latest: data[0] ?? null, history: data.slice(0, 1300),
      returns: { y1: navCagr(data, 1), y3: navCagr(data, 3), y5: navCagr(data, 5) },
      source: "MFAPI.in (AMFI NAV data)",
    });
  } catch (e) { return errorResponse(e); }
}
