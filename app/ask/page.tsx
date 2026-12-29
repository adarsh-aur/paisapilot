"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  FileSearch,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Send,
  Square,
  X,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { useStatement } from "@/components/StatementProvider";
import { api } from "@/lib/client";
import { CATEGORIES } from "@/lib/categories";
import { LANG_OPTIONS, t, type Lang } from "@/lib/i18n";
import { inr } from "@/lib/money";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  language: Lang;
  evidenceRows?: number[];
  tools?: string[];
};

const SUGGESTIONS: Record<Lang, string[]> = {
  "en-IN": [
    "Give me my income, spending, and surplus.",
    "Which recurring subscriptions should I review?",
    "How much did I spend on food?",
    "Explain the difference between an FD and an equity fund.",
  ],
  "bn-IN": [
    "আমার আয়, খরচ আর উদ্বৃত্ত কত?",
    "কোন কোন সাবস্ক্রিপশন আমার দেখা উচিত?",
    "খাবারে আমার কত টাকা খরচ হয়েছে?",
    "এফডি আর ইক্যুইটি ফান্ডের পার্থক্য বুঝিয়ে বলুন।",
  ],
  "hi-IN": [
    "मेरी आय, खर्च और बचत कितनी है?",
    "मुझे कौन-से सब्सक्रिप्शन की समीक्षा करनी चाहिए?",
    "खाने पर मेरा कितना खर्च हुआ?",
    "FD और इक्विटी फंड में क्या अंतर है?",
  ],
};

const COPY: Record<
  Lang,
  {
    placeholder: string;
    send: string;
    micStart: string;
    micStop: string;
    listening: string;
    transcribing: string;
    thinking: string;
    showEvidence: string;
    play: string;
    stop: string;
    replay: string;
    evidenceTitle: string;
    evidenceEmpty: string;
    noDoc: string;
  }
> = {
  "en-IN": {
    placeholder: "Ask about your spending, subscriptions, or how money works...",
    send: "Send",
    micStart: "Ask by voice",
    micStop: "Stop recording",
    listening: "Listening",
    transcribing: "Transcribing...",
    thinking: "Thinking...",
    showEvidence: "Show the transactions",
    play: "Play",
    stop: "Stop",
    replay: "Replay",
    evidenceTitle: "Transactions used in this answer",
    evidenceEmpty: "No matching rows are loaded in this browser.",
    noDoc: "No saved statement is attached yet. General education questions still work.",
  },
  "bn-IN": {
    placeholder: "আপনার খরচ, সাবস্ক্রিপশন বা টাকা-পয়সা নিয়ে প্রশ্ন লিখুন...",
    send: "পাঠান",
    micStart: "কথায় প্রশ্ন করুন",
    micStop: "রেকর্ডিং থামান",
    listening: "শুনছি",
    transcribing: "লেখায় বদলানো হচ্ছে...",
    thinking: "ভাবছি...",
    showEvidence: "লেনদেনগুলো দেখুন",
    play: "শুনুন",
    stop: "থামান",
    replay: "আবার শুনুন",
    evidenceTitle: "এই উত্তরে ব্যবহৃত লেনদেন",
    evidenceEmpty: "এই ব্রাউজারে মিল থাকা কোনো সারি লোড করা নেই।",
    noDoc: "কোনো সংরক্ষিত স্টেটমেন্ট যুক্ত নেই। সাধারণ শিক্ষামূলক প্রশ্ন করতে পারেন।",
  },
  "hi-IN": {
    placeholder: "अपने खर्च, सब्सक्रिप्शन या पैसों के बारे में सवाल लिखें...",
    send: "भेजें",
    micStart: "बोलकर पूछें",
    micStop: "रिकॉर्डिंग रोकें",
    listening: "सुन रहे हैं",
    transcribing: "टेक्स्ट में बदल रहे हैं...",
    thinking: "सोच रहे हैं...",
    showEvidence: "लेनदेन देखें",
    play: "सुनें",
    stop: "रोकें",
    replay: "फिर से सुनें",
    evidenceTitle: "इस उत्तर में उपयोग किए गए लेनदेन",
    evidenceEmpty: "इस ब्राउज़र में कोई मिलती हुई पंक्ति लोड नहीं है।",
    noDoc: "अभी कोई सहेजा हुआ स्टेटमेंट जुड़ा नहीं है। सामान्य शैक्षिक सवाल पूछ सकते हैं।",
  },
};

const MAX_RECORD_SECONDS = 28;

export default function AskPage() {
  const { lang, setLang } = useLang();
  const { doc, txns } = useStatement();
  const c = COPY[lang];

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);

  // TTS playback state
  const [ttsLoadingId, setTtsLoadingId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioCache, setAudioCache] = useState<Record<string, string>>({});

  // Evidence drawer state
  const [evidenceRows, setEvidenceRows] = useState<number[] | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number>(0);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const attachedDocId = doc && doc.id !== "local-sample" ? doc.id : null;

  const stopTracksAndMeter = useCallback(() => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (autoStopRef.current) {
      clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const stopPlayback = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    setPlayingId(null);
  }, []);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      stopTracksAndMeter();
      stopPlayback();
    };
  }, [stopPlayback, stopTracksAndMeter]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  const sendQuestion = useCallback(
    async (rawText: string, languageOverride?: Lang) => {
      const text = rawText.trim();
      if (!text || sending) return;
      const askLang = languageOverride ?? lang;
      setError(null);
      setInput("");
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: text,
        language: askLang,
      };
      setMessages((prev) => [...prev, userMsg]);
      setSending(true);
      try {
        const res = await api<{ answer: string; evidenceRows: number[]; tools: string[] }>(
          "/api/chat",
          {
            method: "POST",
            body: JSON.stringify({
              message: text,
              language: askLang,
              documentId: attachedDocId,
            }),
          }
        );
        const botMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: res.answer,
          language: askLang,
          evidenceRows: res.evidenceRows ?? [],
          tools: res.tools ?? [],
        };
        setMessages((prev) => [...prev, botMsg]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not get an answer right now.");
      } finally {
        setSending(false);
      }
    },
    [attachedDocId, lang, sending]
  );

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  }, []);

  const startRecording = useCallback(async () => {
    if (recording || transcribing || sending) return;
    setError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice recording is not supported in this browser. You can still type your question.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Live level ring using Web Audio AnalyserNode (optional best-effort)
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const updateMeter = () => {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / data.length;
          setAudioLevel(Math.min(1, avg / 90));
          rafRef.current = requestAnimationFrame(updateMeter);
        };
        rafRef.current = requestAnimationFrame(updateMeter);
      } catch {
        // Proceed without visual level ring if AudioContext is unavailable.
      }

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        const mime = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        chunksRef.current = [];
        stopTracksAndMeter();
        setRecording(false);
        setRecordSeconds(0);

        if (blob.size === 0) return;

        setTranscribing(true);
        try {
          const form = new FormData();
          form.append("audio", new File([blob], "q", { type: mime }));
          form.append("language", lang);
          const res = await api<{ transcript: string; language: string }>(
            "/api/voice/transcribe",
            { method: "POST", body: form }
          );
          const transcript = res.transcript?.trim();
          if (!transcript) {
            setError("Could not hear a clear question. Please try again or type it below.");
            return;
          }
          setInput(transcript);
          const replyLang: Lang =
            res.language === "bn-IN" || res.language === "hi-IN" || res.language === "en-IN"
              ? res.language
              : lang;
          await sendQuestion(transcript, replyLang);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Voice transcription failed. You can still type.");
        } finally {
          setTranscribing(false);
        }
      };

      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
      autoStopRef.current = setTimeout(() => {
        stopRecording();
      }, MAX_RECORD_SECONDS * 1000);
    } catch {
      stopTracksAndMeter();
      setRecording(false);
      setError("Microphone access was denied or unavailable. You can still type your question.");
    }
  }, [lang, recording, sendQuestion, sending, stopRecording, stopTracksAndMeter, transcribing]);

  const playAnswer = useCallback(
    async (msg: ChatMessage, replay = false) => {
      if (playingId === msg.id && !replay) {
        stopPlayback();
        return;
      }
      stopPlayback();
      setError(null);

      try {
        let base64 = audioCache[msg.id];
        if (!base64) {
          setTtsLoadingId(msg.id);
          const res = await api<{ audio: string; mime: string }>("/api/voice/speak", {
            method: "POST",
            body: JSON.stringify({ text: msg.content, language: msg.language }),
          });
          base64 = res.audio;
          setAudioCache((prev) => ({ ...prev, [msg.id]: base64 }));
        }
        const audio = new Audio(`data:audio/mpeg;base64,${base64}`);
        audioElRef.current = audio;
        setPlayingId(msg.id);
        audio.onended = () => {
          setPlayingId(null);
          audioElRef.current = null;
        };
        audio.onerror = () => {
          setPlayingId(null);
          audioElRef.current = null;
          setError("Could not play the audio clip.");
        };
        await audio.play();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not generate audio right now.");
      } finally {
        setTtsLoadingId(null);
      }
    },
    [audioCache, playingId, stopPlayback]
  );

  const evidenceTxns = useMemo(() => {
    if (!evidenceRows) return [];
    const set = new Set(evidenceRows);
    return txns.filter((row) => set.has(row.row_no));
  }, [evidenceRows, txns]);

  const ringScale = 1 + audioLevel * 0.45;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[28px] font-semibold tracking-tight text-paper sm:text-[40px]">
            {t(lang, "askTitle")}
          </h1>
          <p className="mt-1 max-w-2xl text-[15px] leading-6 text-muted">
            {t(lang, "askSubtitle")}
          </p>
        </div>

        <div
          role="group"
          aria-label="Answer language"
          className="flex self-start rounded-xl border border-edge bg-subtle p-0.5"
        >
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLang(opt.code)}
              aria-pressed={lang === opt.code}
              className={`min-h-[36px] rounded-[9px] px-3 text-[13px] font-medium transition-all ${
                lang === opt.code ? "bg-film text-paper shadow-xs" : "text-muted hover:text-paper"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Attached statement status */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-edge bg-film px-4 py-3 text-[13px]">
        {attachedDocId && doc ? (
          <span className="text-muted">
            Statement context:{" "}
            <span className="font-medium text-paper">
              {doc.bank_name || doc.file_name}
            </span>{" "}
            ({txns.length} rows)
          </span>
        ) : (
          <>
            <span className="text-muted">{c.noDoc}</span>
            <Link
              href="/xray"
              className="inline-flex items-center gap-1 font-medium text-scan hover:underline"
            >
              <span>Open X-Ray</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-2xl border border-leak/50 bg-film p-4 text-[14px] text-paper"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-leak" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-ink hover:text-paper"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Voice mic hero */}
      <section className="flex flex-col items-center rounded-2xl border border-edge bg-film p-6 text-center shadow-xs">
        <div className="relative flex h-24 w-24 items-center justify-center">
          {recording && (
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border-2 border-scan/40 bg-scan/10 transition-transform duration-100"
              style={{ transform: `scale(${ringScale})` }}
            />
          )}
          <button
            type="button"
            onClick={() => (recording ? stopRecording() : void startRecording())}
            disabled={transcribing || sending}
            aria-label={recording ? c.micStop : c.micStart}
            className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-2 shadow-xs transition-all disabled:opacity-50 ${
              recording
                ? "border-leak bg-leak text-white"
                : "border-scan bg-scan text-white hover:opacity-92"
            }`}
          >
            {transcribing ? (
              <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
            ) : recording ? (
              <Square className="h-6 w-6 fill-current" aria-hidden="true" />
            ) : (
              <Mic className="h-7 w-7" aria-hidden="true" />
            )}
          </button>
        </div>
        <p className="mt-2 text-[14px] font-medium text-paper">
          {transcribing
            ? c.transcribing
            : recording
              ? `${c.listening} · ${recordSeconds}s / ${MAX_RECORD_SECONDS}s`
              : c.micStart}
        </p>

        {/* Suggested question chips */}
        <div className="mt-5 flex max-w-2xl flex-wrap justify-center gap-2">
          {SUGGESTIONS[lang].map((q) => (
            <button
              key={q}
              type="button"
              disabled={sending || recording || transcribing}
              onClick={() => void sendQuestion(q)}
              className="min-h-[40px] rounded-xl border border-edge bg-ink px-3.5 py-2 text-left text-[13px] text-paper transition-colors hover:border-scan/60 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {/* Chat history */}
      {messages.length > 0 && (
        <section aria-label="Conversation" className="space-y-3">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            const isPlaying = playingId === msg.id;
            const isTtsLoading = ttsLoadingId === msg.id;
            const hasAudio = Boolean(audioCache[msg.id]);

            return (
              <article
                key={msg.id}
                className={`rounded-2xl border p-4 shadow-xs ${
                  isUser
                    ? "ml-auto max-w-[85%] border-scan/25 bg-subtle"
                    : "mr-auto max-w-[92%] border-edge bg-film"
                }`}
              >
                <p className="whitespace-pre-wrap text-[15px] leading-6 text-paper">
                  {msg.content}
                </p>

                {!isUser && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-edge pt-3">
                    <button
                      type="button"
                      onClick={() => void playAnswer(msg)}
                      disabled={isTtsLoading}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-edge bg-ink px-3 text-[13px] font-medium text-paper hover:border-scan/60 disabled:opacity-50"
                    >
                      {isTtsLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-scan" aria-hidden="true" />
                      ) : isPlaying ? (
                        <Square className="h-3.5 w-3.5 text-leak" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5 text-scan" aria-hidden="true" />
                      )}
                      <span>{isPlaying ? c.stop : c.play}</span>
                    </button>

                    {hasAudio && !isPlaying && (
                      <button
                        type="button"
                        onClick={() => void playAnswer(msg, true)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-edge bg-ink px-3 text-[13px] text-muted hover:border-scan/60 hover:text-paper"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{c.replay}</span>
                      </button>
                    )}

                    {msg.evidenceRows && msg.evidenceRows.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setEvidenceRows(msg.evidenceRows!)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-edge bg-ink px-3 text-[13px] font-medium text-scan hover:border-scan/60"
                      >
                        <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {c.showEvidence} ({msg.evidenceRows.length})
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}

          {sending && (
            <div className="mr-auto inline-flex items-center gap-2 rounded-2xl border border-edge bg-film px-4 py-3 text-[14px] text-muted">
              <Loader2 className="h-4 w-4 animate-spin text-scan" aria-hidden="true" />
              <span>{c.thinking}</span>
            </div>
          )}
          <div ref={endRef} />
        </section>
      )}

      {/* Text input composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuestion(input);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={c.placeholder}
          maxLength={1000}
          disabled={sending}
          aria-label={c.placeholder}
          className="min-h-[48px] flex-1 rounded-2xl border border-edge bg-film px-4 text-[15px] text-paper placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending || transcribing}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-scan px-6 text-[15px] font-semibold text-white shadow-xs transition-opacity hover:opacity-92 disabled:opacity-50"
        >
          {sending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{c.send}</span>
        </button>
      </form>

      <p className="text-[13px] text-muted">{t(lang, "educationNote")}</p>

      {/* Evidence drawer */}
      {evidenceRows !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={c.evidenceTitle}
          className="fixed inset-0 z-50 flex justify-end bg-ink/75 backdrop-blur-xs"
          onClick={() => setEvidenceRows(null)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col border-l border-edge bg-film p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-edge pb-3">
              <h2 className="font-display text-[18px] font-semibold text-paper">
                {c.evidenceTitle}
              </h2>
              <button
                type="button"
                onClick={() => setEvidenceRows(null)}
                aria-label="Close drawer"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-edge bg-ink text-muted hover:text-paper"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
              {evidenceTxns.length === 0 ? (
                <p className="text-[14px] text-muted">{c.evidenceEmpty}</p>
              ) : (
                evidenceTxns.map((row) => {
                  const isCredit = row.credit_paise > 0;
                  const amount = isCredit ? row.credit_paise : row.debit_paise;
                  return (
                    <div
                      key={row.row_no}
                      className="rounded-xl border border-edge bg-ink p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-medium text-paper">
                            #{row.row_no} · {row.description}
                          </p>
                          <p className="mt-0.5 font-mono text-[13px] text-muted tabular-nums">
                            {row.txn_date} · {CATEGORIES[row.category] ?? row.category}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 font-mono text-[14px] font-medium tabular-nums ${
                            isCredit ? "text-clear" : "text-paper"
                          }`}
                        >
                          {isCredit ? "+" : "-"}
                          {inr(amount)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
