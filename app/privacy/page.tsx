"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileText,
  Loader2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { useStatement } from "@/components/StatementProvider";
import { t } from "@/lib/i18n";

export default function PrivacyPage() {
  const { lang } = useLang();
  const { doc, txns, goals, clearAllData } = useStatement();

  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletedOk, setDeletedOk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDeleteAll = async () => {
    setDeleting(true);
    setError(null);
    setDeletedOk(false);
    try {
      await clearAllData();
      setConfirming(false);
      setDeletedOk(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete your data. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-edge bg-film p-6 sm:p-8">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-edge bg-ink text-scan">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="font-display text-[28px] font-semibold tracking-tight text-paper sm:text-[40px]">
          {t(lang, "privacyTitle")}
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-6 text-muted">
          {t(lang, "disclosure")}
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-2xl border border-edge bg-film p-5">
          <div className="mb-2 flex items-center gap-2 text-paper">
            <FileText className="h-5 w-5 text-scan" aria-hidden="true" />
            <h2 className="font-display text-[18px] font-semibold">
              What is sent to Sarvam AI
            </h2>
          </div>
          <ul className="space-y-2 text-[14px] leading-6 text-muted">
            <li>Uploaded PDF, PNG, or JPG statements are sent to Sarvam Document AI to be read. PaisaPilot does not keep the uploaded file.</li>
            <li>Unclear transaction descriptions may be sent to Sarvam Prism to suggest a category.</li>
            <li>Questions you ask on the Ask screen, and summary numbers from tool calls, are sent to Sarvam 105B.</li>
            <li>Voice clips you record are sent to Sarvam Saaras v4 for transcription. Answers you press Play on are sent to Sarvam Bulbul v4 Flash for audio.</li>
          </ul>
        </article>

        <article className="rounded-2xl border border-edge bg-film p-5">
          <div className="mb-2 flex items-center gap-2 text-paper">
            <Database className="h-5 w-5 text-clear" aria-hidden="true" />
            <h2 className="font-display text-[18px] font-semibold">
              What is stored in your account
            </h2>
          </div>
          <ul className="space-y-2 text-[14px] leading-6 text-muted">
            <li>Each browser gets its own anonymous Supabase account protected by Row Level Security, so other visitors cannot read your rows.</li>
            <li>Extracted transactions, statement balances, and goals are stored there so they stay available when you reload.</li>
            <li>Your chosen language (English, Bengali, or Hindi) is saved in your browser.</li>
            <li>If the database is not connected in an environment, sample data stays only in your browser.</li>
          </ul>
        </article>
      </section>

      {/* Current data summary + delete */}
      <section className="rounded-2xl border border-edge bg-film p-6">
        <h2 className="font-display text-[20px] font-semibold text-paper">
          Delete all my data
        </h2>
        <p className="mt-1 max-w-2xl text-[14px] leading-6 text-muted">
          Currently loaded in this account:{" "}
          <span className="font-mono text-paper tabular-nums">{doc ? 1 : 0}</span> document,{" "}
          <span className="font-mono text-paper tabular-nums">{txns.length}</span> transactions,{" "}
          <span className="font-mono text-paper tabular-nums">{goals.length}</span> goals.
          Deleting removes all your documents, transactions, and goals immediately.
        </p>

        {deletedOk && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-clear/50 bg-ink px-4 py-3 text-[14px] text-clear"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>All your documents, transactions, and goals have been deleted.</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-leak/50 bg-ink px-4 py-3 text-[14px] text-leak"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {!confirming ? (
            <button
              type="button"
              onClick={() => {
                setConfirming(true);
                setDeletedOk(false);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-orange-300 bg-orange-50 px-5 text-[14px] font-medium text-leak transition-colors hover:bg-leak hover:text-white"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Delete all my data</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDeleteAll()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-leak px-5 text-[14px] font-semibold text-white hover:opacity-92 disabled:opacity-50"
              >
                {deleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Yes, delete everything</span>
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirming(false)}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-edge bg-ink px-5 text-[14px] text-paper hover:border-scan/50 disabled:opacity-50"
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </section>

      <p className="text-[13px] text-muted">{t(lang, "educationNote")}</p>
    </div>
  );
}
