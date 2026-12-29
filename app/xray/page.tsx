"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileUp,
  HelpCircle,
  Loader2,
  RefreshCw,
  ScanLine,
  Sparkles,
  X,
} from "lucide-react";
import { useStatement } from "@/components/StatementProvider";
import { useLang } from "@/components/LanguageProvider";
import { CategoryIcon } from "@/components/CategoryBadge";
import { CountUpInr } from "@/components/CountUpInr";
import { CardSkeleton } from "@/components/Skeleton";
import { leaks, reconcile } from "@/lib/analytics";
import { CATEGORIES } from "@/lib/categories";
import { inr } from "@/lib/money";
import { t } from "@/lib/i18n";

function XrayContent() {
  const { lang } = useLang();
  const reduced = useReducedMotion();
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const autoSampleRef = useRef(false);

  const {
    doc,
    txns,
    loading,
    polling,
    pollTimedOut,
    error,
    clearError,
    scanVersion,
    loadSample,
    uploadCsvFile,
    uploadDocumentFile,
    retryPoll,
    localOnlyMode,
  } = useStatement();

  const [selectedLeakKind, setSelectedLeakKind] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    if (searchParams.get("source") === "sample" && !autoSampleRef.current) {
      autoSampleRef.current = true;
      void loadSample();
    }
  }, [searchParams, loadSample]);

  useEffect(() => {
    setSelectedLeakKind(null);
  }, [doc?.id]);

  const recon = useMemo(
    () => (doc ? reconcile(txns, doc.opening_paise, doc.closing_paise) : null),
    [doc, txns]
  );

  const leakList = useMemo(() => (txns.length ? leaks(txns) : []), [txns]);
  const allLeakRows = useMemo(() => new Set(leakList.flatMap((l) => l.rows)), [leakList]);
  const activeLeak = useMemo(
    () => leakList.find((l) => l.kind === selectedLeakKind) ?? null,
    [leakList, selectedLeakKind]
  );
  const activeLeakRows = useMemo(
    () => (activeLeak ? new Set(activeLeak.rows) : null),
    [activeLeak]
  );

  const handleFile = async (file: File | null | undefined) => {
    if (!file) return;
    clearError();
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".csv") || file.type === "text/csv") {
      await uploadCsvFile(file);
    } else {
      await uploadDocumentFile(file);
    }
  };

  const hasData = doc && (doc.status === "ready" || doc.status === "partial") && txns.length > 0;
  const isScanning = polling || doc?.status === "processing";

  return (
    <div className="space-y-6">
      {/* Header + actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[28px] font-semibold tracking-tight text-paper sm:text-[38px]">
            {t(lang, "xrayTitle")}
          </h1>
          <p className="mt-1 max-w-2xl text-[15px] leading-6 text-muted">
            {t(lang, "xraySubtitle")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadSample()}
            disabled={loading || isScanning}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-edge bg-film px-4 text-[13px] font-medium text-paper shadow-xs transition-colors hover:border-scan/50 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4 text-scan" aria-hidden="true" />
            <span>{t(lang, "trySample")}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading || isScanning}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-scan px-4 text-[13px] font-semibold text-white shadow-xs transition-opacity hover:opacity-92 disabled:opacity-50"
          >
            <FileUp className="h-4 w-4" aria-hidden="true" />
            <span>{t(lang, "uploadStatement")}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.csv,application/pdf,image/png,image/jpeg,text/csv"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              void handleFile(f);
            }}
          />
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-[14px] text-paper"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-leak" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={clearError}
            aria-label="Dismiss error"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-film hover:text-paper"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Partial warning */}
      {doc?.status === "partial" && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13px] text-paper"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          <span>
            Some rows could not be extracted cleanly. Check the balance stamp and highlighted rows carefully.
          </span>
        </div>
      )}

      {/* Local-only note */}
      {localOnlyMode && hasData && (
        <div
          role="status"
          className="rounded-xl border border-edge bg-subtle px-4 py-2.5 text-[13px] text-muted"
        >
          Viewing sample data in this browser (database is not connected yet). Changes stay in this tab.
        </div>
      )}

      {/* Loading skeleton */}
      {loading && !isScanning && <CardSkeleton rows={5} />}

      {/* Empty / upload state */}
      {!loading && !hasData && !isScanning && !pollTimedOut && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            void handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`rounded-2xl border border-dashed bg-film p-8 text-center shadow-xs transition-colors sm:p-12 ${
            dragActive ? "border-scan bg-subtle/40" : "border-edge"
          }`}
        >
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-subtle text-scan">
            <ScanLine className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-[20px] font-semibold text-paper">
            Drop a PDF, image, or CSV statement here
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-[14px] leading-6 text-muted">
            PDF, PNG, or JPG up to 4 MB and 10 pages, or a CSV with columns: date, description, debit, credit, balance.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => void loadSample()}
              disabled={loading}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-scan px-5 text-[14px] font-semibold text-white hover:opacity-92 disabled:opacity-50"
            >
              <span>{t(lang, "trySample")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-edge bg-ink px-5 text-[14px] font-medium text-paper hover:border-scan/50 disabled:opacity-50"
            >
              <FileUp className="h-4 w-4 text-scan" aria-hidden="true" />
              <span>Choose file</span>
            </button>
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-4 text-[13px] text-muted">
            <a href="/sample-statement.csv" download className="underline hover:text-paper">
              Download sample CSV
            </a>
            <a href="/sample-statement.pdf" download className="underline hover:text-paper">
              Download sample PDF
            </a>
          </div>
          <p className="mx-auto mt-5 max-w-xl text-[13px] leading-5 text-muted">
            {t(lang, "disclosure")}
          </p>
        </div>
      )}

      {/* Reading / polling state */}
      {isScanning && (
        <div className="relative overflow-hidden rounded-2xl border border-edge bg-film p-8 text-center shadow-xs sm:p-12">
          <div
            aria-hidden="true"
            className="scan-sweep pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-scan-bright shadow-[0_0_12px_rgba(13,148,136,0.45)]"
          />
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-subtle text-scan">
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          </div>
          <h2 className="font-display text-[22px] font-semibold text-paper">
            Reading your statement. This can take a minute.
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-[14px] leading-6 text-muted">
            {doc?.file_name ? `Checking ${doc.file_name} row by row.` : "Extracting transactions."}
          </p>
        </div>
      )}

      {/* Timeout retry state */}
      {pollTimedOut && !hasData && (
        <div className="rounded-2xl border border-orange-200 bg-film p-6 text-center shadow-xs sm:p-8">
          <AlertTriangle className="mx-auto mb-3 h-7 w-7 text-leak" aria-hidden="true" />
          <h2 className="font-display text-[20px] font-semibold text-paper">
            This is taking longer than expected
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[14px] text-muted">
            We stopped checking after 3 minutes. You can retry checking the same upload or try a CSV file.
          </p>
          <button
            type="button"
            onClick={retryPoll}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-scan px-5 text-[14px] font-semibold text-white hover:opacity-92"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry status check</span>
          </button>
        </div>
      )}

      {/* Loaded X-Ray split view */}
      {hasData && recon && (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Findings panel */}
          <aside className="space-y-4 lg:order-2 lg:col-span-5">
            {/* Balance check stamp */}
            <motion.section
              key={`stamp-${scanVersion}-${doc.id}`}
              initial={reduced ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: reduced ? 0 : 0.7 }}
              aria-label="Balance check"
              className={`rounded-2xl border p-5 shadow-xs ${
                recon.status === "verified"
                  ? "border-emerald-200 bg-film"
                  : recon.status === "mismatch"
                    ? "border-orange-200 bg-film"
                    : "border-edge bg-film"
              }`}
            >
              <div className="flex items-start gap-3">
                {recon.status === "verified" ? (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-clear">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                ) : recon.status === "mismatch" ? (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-leak">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  </span>
                ) : (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-subtle text-muted">
                    <HelpCircle className="h-5 w-5" aria-hidden="true" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  {doc.source === "csv" && (
                    <p className="mb-1 text-[12px] font-medium text-muted">
                      Row-by-row balance check
                    </p>
                  )}
                  <h2
                    className={`font-display text-[21px] font-semibold leading-tight ${
                      recon.status === "verified"
                        ? "text-clear"
                        : recon.status === "mismatch"
                          ? "text-leak"
                          : "text-paper"
                    }`}
                  >
                    {recon.status === "verified"
                      ? "Every rupee accounted for"
                      : recon.status === "mismatch"
                        ? "Balance does not match"
                        : "This statement has no balance column"}
                  </h2>

                  {recon.status === "mismatch" && (
                    <p className="mt-1.5 text-[14px] text-paper">
                      Difference:{" "}
                      <span className="font-mono font-semibold text-leak tabular-nums">
                        {recon.differencePaise === null ? "—" : inr(recon.differencePaise)}
                      </span>
                      {recon.firstBadRow !== null ? ` · First mismatch at row ${recon.firstBadRow}` : ""}
                    </p>
                  )}

                  {doc.opening_paise !== null && doc.closing_paise !== null && (
                    <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl bg-subtle/70 p-3.5 text-[13px]">
                      <div>
                        <p className="text-muted">Opening</p>
                        <p className="font-mono font-semibold text-paper tabular-nums">{inr(doc.opening_paise)}</p>
                      </div>
                      <div>
                        <p className="text-muted">Closing</p>
                        <p className="font-mono font-semibold text-paper tabular-nums">{inr(doc.closing_paise)}</p>
                      </div>
                      <div>
                        <p className="text-muted">In (credits)</p>
                        <p className="font-mono font-semibold text-clear tabular-nums">+{inr(recon.credits)}</p>
                      </div>
                      <div>
                        <p className="text-muted">Out (debits)</p>
                        <p className="font-mono font-semibold text-leak tabular-nums">-{inr(recon.debits)}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.section>

            {/* Leaks */}
            <section aria-label="Spending worth reviewing" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[18px] font-semibold text-paper">
                  Worth reviewing
                </h2>
                {activeLeak && (
                  <button
                    type="button"
                    onClick={() => setSelectedLeakKind(null)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-edge bg-film px-2.5 text-[12px] font-medium text-scan hover:border-scan/50"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Show all</span>
                  </button>
                )}
              </div>

              {leakList.length === 0 ? (
                <div className="rounded-2xl border border-edge bg-film p-4 text-[14px] text-muted shadow-xs">
                  No recurring subscriptions, food delivery, or bank charges detected.
                </div>
              ) : (
                leakList.map((leak, idx) => {
                  const selected = selectedLeakKind === leak.kind;
                  return (
                    <motion.button
                      key={`${scanVersion}-${leak.kind}`}
                      type="button"
                      onClick={() => setSelectedLeakKind(selected ? null : leak.kind)}
                      initial={reduced ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: reduced ? 0 : 0.9 + idx * 0.1 }}
                      aria-pressed={selected}
                      className={`w-full rounded-2xl border p-4 text-left shadow-xs transition-all ${
                        selected
                          ? "border-leak bg-orange-50/70"
                          : "border-edge bg-film hover:border-leak/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[15px] font-semibold text-paper">{leak.title}</span>
                        <span className="rounded-md bg-subtle px-2 py-0.5 text-[12px] font-medium text-muted">
                          {leak.rows.length} rows
                        </span>
                      </div>
                      <p className="mt-2 text-[24px] font-semibold text-leak">
                        <CountUpInr paise={leak.yearlyPaise} delayMs={reduced ? 0 : 950 + idx * 100} />
                        <span className="ml-1.5 font-sans text-[13px] font-normal text-muted">
                          / year estimate
                        </span>
                      </p>
                    </motion.button>
                  );
                })
              )}
            </section>

            {/* Next step link */}
            <Link
              href="/money"
              className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border border-edge bg-film px-5 text-[15px] font-medium text-paper shadow-xs transition-colors hover:border-scan/50"
            >
              <span>Open Money overview</span>
              <ArrowRight className="h-4 w-4 text-scan" aria-hidden="true" />
            </Link>
          </aside>

          {/* Statement film table */}
          <section
            aria-label="Statement rows"
            className="relative overflow-hidden rounded-2xl border border-edge bg-film shadow-xs lg:order-1 lg:col-span-7"
          >
            {!reduced && (
              <div
                key={`sweep-${scanVersion}-${doc.id}`}
                aria-hidden="true"
                className="scan-sweep-once pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-scan-bright shadow-[0_0_12px_rgba(13,148,136,0.45)]"
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-edge px-4 py-3.5">
              <div className="min-w-0">
                <p className="truncate font-display text-[16px] font-semibold text-paper">
                  {doc.bank_name || doc.file_name}
                </p>
                <p className="text-[13px] text-muted">
                  {txns.length} rows · {doc.source === "sample" ? "synthetic sample" : doc.source.toUpperCase()}
                </p>
              </div>
              {activeLeak && (
                <span className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[12px] font-medium text-leak">
                  Filtered: {activeLeak.title}
                </span>
              )}
            </div>

            <motion.div
              key={`rows-${scanVersion}-${doc.id}`}
              initial={reduced ? false : { opacity: 0.4 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7 }}
              className="divide-y divide-edge"
            >
              {txns.map((row) => {
                const isBadRow = recon.firstBadRow === row.row_no;
                const isLeak = allLeakRows.has(row.row_no);
                const dimmed = activeLeakRows !== null && !activeLeakRows.has(row.row_no);
                const amount = row.credit_paise > 0 ? row.credit_paise : row.debit_paise;
                const isCredit = row.credit_paise > 0;

                return (
                  <div
                    key={row.row_no}
                    className={`flex items-center justify-between gap-3 px-4 py-3 transition-opacity ${
                      dimmed ? "opacity-25" : "opacity-100"
                    } ${
                      isBadRow
                        ? "bg-orange-100/70"
                        : isLeak
                          ? "bg-orange-50/50"
                          : ""
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <CategoryIcon category={row.category} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[12px] text-muted tabular-nums">
                            #{row.row_no}
                          </span>
                          <p className="truncate text-[14px] font-medium text-paper">
                            {row.description}
                          </p>
                          {isBadRow && (
                            <span className="shrink-0 rounded border border-orange-300 bg-orange-100 px-1.5 py-0.5 text-[11px] font-medium text-leak">
                              Mismatch
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-[12px] text-muted tabular-nums">
                          {row.txn_date} · {CATEGORIES[row.category] ?? row.category}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={`font-mono text-[14px] font-semibold tabular-nums ${
                          isCredit ? "text-clear" : isLeak ? "text-leak" : "text-paper"
                        }`}
                      >
                        {isCredit ? "+" : "-"}
                        {inr(amount)}
                      </p>
                      {row.balance_paise !== null && (
                        <p className="font-mono text-[12px] text-muted tabular-nums">
                          {inr(row.balance_paise)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </motion.div>
          </section>
        </div>
      )}
    </div>
  );
}

export default function XrayPage() {
  return (
    <Suspense fallback={<CardSkeleton rows={4} />}>
      <XrayContent />
    </Suspense>
  );
}
