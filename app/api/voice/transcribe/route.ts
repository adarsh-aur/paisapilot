import { requireUser, consumeQuota } from "@/lib/server/auth";
import { sarvam, errorResponse, AppError } from "@/lib/server/sarvam";

export const maxDuration = 60;
const LANGS = ["unknown", "bn-IN", "hi-IN", "en-IN"] as const;

export async function POST(req: Request) {
  try {
    const { userId } = await requireUser(req);
    const form = await req.formData();
    const audio = form.get("audio");
    const language = LANGS.find((l) => l === form.get("language")) ?? "unknown";
    if (!(audio instanceof File) || audio.size === 0) throw new AppError(400, "NO_AUDIO", "No audio was recorded.");
    if (audio.size > 2 * 1024 * 1024) throw new AppError(413, "TOO_LONG", "Keep recordings under 30 seconds.");
    const type = audio.type.split(";")[0] || "audio/webm"; // drop ";codecs=opus"
    const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "webm";
    const client = sarvam();
    await consumeQuota(userId, "stt");
    const res = await client.speechToText.transcribe({
      file: { data: Buffer.from(await audio.arrayBuffer()), filename: `q.${ext}`, contentType: type },
      model: "saaras:v4", language_code: language,
    });
    return Response.json({ transcript: res.transcript, language: res.language_code ?? language });
  } catch (e) { return errorResponse(e); }
}
