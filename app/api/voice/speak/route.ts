import { z } from "zod";
import { requireUser, consumeQuota } from "@/lib/server/auth";
import { sarvam, errorResponse, AppError } from "@/lib/server/sarvam";

export const maxDuration = 60;
const Body = z.object({ text: z.string().min(1).max(2000), language: z.enum(["bn-IN", "hi-IN", "en-IN"]) });
const SPEAKER = { "bn-IN": "roopa_bn_conversational", "hi-IN": "simran_hi_assistant", "en-IN": "simran_en_customer" } as const;

export async function POST(req: Request) {
  try {
    const { userId } = await requireUser(req);
    const body = Body.safeParse(await req.json().catch(() => null));
    if (!body.success) throw new AppError(400, "BAD_INPUT", "Nothing to read aloud.");
    const text = body.data.text.replace(/[*_#`>|]/g, "").slice(0, 600); // short audio saves credits
    const client = sarvam();
    await consumeQuota(userId, "tts_chars", text.length);
    const res = await client.textToSpeech.convert({
      text, language_code: body.data.language, speaker: SPEAKER[body.data.language],
      model: "bulbul:v4-flash", output_audio_codec: "mp3",
    });
    return Response.json({ audio: res.audios[0], mime: "audio/mpeg" });
  } catch (e) { return errorResponse(e); }
}
