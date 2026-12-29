import { SarvamAIClient } from "sarvamai";
const seen = [];
globalThis.fetch = async (url, init = {}) => {
  const h = new Headers(init.headers); let body = init.body;
  if (typeof body !== "string") body = body ? await new Response(body).text() : "";
  seen.push({ url: String(url), method: init.method, key: h.get("api-subscription-key") });
  console.log(init.method, String(url), "key-header:", h.get("api-subscription-key") === "TEST", "|", body.replace(/\s+/g, " ").slice(0, 260));
  return new Response(JSON.stringify({ job_id: "j", status: "completed", run_id: "r", transcript: "t", audios: ["a"], answers: {}, choices: [] }), { headers: { "content-type": "application/json" } });
};
const c = new SarvamAIClient({ apiSubscriptionKey: "TEST" });
await c.docAi.extract({ file: [{ data: Buffer.from("%PDF-"), filename: "s.pdf", contentType: "application/pdf" }], schema: "{}", mode: "basic" });
await c.docAi.getStatus("j"); await c.docAi.getResults("j");
await c.docAi.parse({ file: [{ data: Buffer.from("%PDF-"), filename: "s.pdf", contentType: "application/pdf" }] });
await c.speechToText.transcribe({ file: { data: Buffer.from("x"), filename: "q.webm", contentType: "audio/webm" }, model: "saaras:v4", language_code: "unknown" });
await c.textToSpeech.convert({ text: "hi", language_code: "bn-IN", speaker: "roopa_bn_conversational", model: "bulbul:v4-flash", output_audio_codec: "mp3" });
await c.decisions.create({ model: "sarvam-prism", state: "x", questions: { q: { type: "choice", instructions: "?", criteria: { a: "A" } } } });
await c.chat.completionsV2({ model: "sarvam-105b", messages: [{ role: "user", content: "hi" }], max_tokens: 100, reasoning_effort: "low" });
