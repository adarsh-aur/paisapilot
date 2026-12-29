import "server-only";
import { SarvamAIClient, SarvamAIError } from "sarvamai";

export class AppError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

/** Created lazily so that a missing key never breaks the build or the app. */
export function sarvam() {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new AppError(503, "SARVAM_NOT_CONFIGURED", "AI features are not configured yet. The rest of the app still works.");
  return new SarvamAIClient({ apiSubscriptionKey: key, timeoutInSeconds: 55, maxRetries: 2 });
}

export function errorResponse(e: unknown) {
  if (e instanceof AppError) return Response.json({ code: e.code, message: e.message }, { status: e.status });
  if (e instanceof SarvamAIError) {
    console.error("sarvam_error", { status: e.statusCode }); // never log request bodies or headers
    const status = e.statusCode === 429 ? 429 : 502;
    return Response.json({ code: "SARVAM_ERROR", message: status === 429 ? "Sarvam is busy. Try again in a minute." : "The AI service could not complete this request." }, { status });
  }
  console.error("server_error", e instanceof Error ? e.message : "unknown");
  return Response.json({ code: "SERVER_ERROR", message: "Something went wrong. Please try again." }, { status: 500 });
}
