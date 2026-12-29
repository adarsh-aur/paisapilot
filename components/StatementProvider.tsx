"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { accessToken, api, supabase } from "@/lib/client";
import { parseStatementCsv } from "@/lib/csv";
import { BUDGETS_STORAGE_KEY } from "@/lib/insights";
import { sampleStatement } from "@/lib/sample";
import type { Category } from "@/lib/categories";
import type { Txn } from "@/lib/types";

export type DocRecord = {
  id: string;
  file_name: string;
  source: "upload" | "csv" | "sample";
  status: "processing" | "ready" | "partial" | "failed";
  bank_name: string | null;
  opening_paise: number | null;
  closing_paise: number | null;
  created_at?: string;
};

export type GoalRecord = {
  id: string;
  name: string;
  target_paise: number;
  saved_paise: number;
  target_date: string | null;
};

type Health = { sarvam: boolean; database: boolean };

type StatementContextValue = {
  health: Health | null;
  doc: DocRecord | null;
  txns: Txn[];
  goals: GoalRecord[];
  loading: boolean;
  polling: boolean;
  pollTimedOut: boolean;
  error: string | null;
  clearError: () => void;
  /** Incremented each time a new statement finishes loading so X-Ray replays its scan sequence. */
  scanVersion: number;
  loadSample: () => Promise<void>;
  uploadCsvFile: (file: File) => Promise<void>;
  uploadDocumentFile: (file: File) => Promise<void>;
  retryPoll: () => void;
  updateTxnCategory: (rowNo: number, category: Category) => Promise<void>;
  addGoal: (name: string, targetPaise: number, savedPaise: number, targetDate: string | null) => Promise<void>;
  updateGoalSaved: (id: string, savedPaise: number) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  clearAllData: () => Promise<void>;
  localOnlyMode: boolean;
};

const StatementContext = createContext<StatementContextValue | null>(null);

const LOCAL_SAMPLE_KEY = "paisapilot_local_sample_v1";
const LOCAL_GOALS_KEY = "paisapilot_local_goals_v1";
const POLL_INTERVAL_MS = 4000;
const POLL_MAX_MS = 3 * 60 * 1000;

function makeLocalSample(): { doc: DocRecord; txns: Txn[] } {
  const s = sampleStatement();
  return {
    doc: {
      id: "local-sample",
      file_name: "sample-statement",
      source: "sample",
      status: "ready",
      bank_name: s.bankName,
      opening_paise: s.openingPaise,
      closing_paise: s.closingPaise,
    },
    txns: s.txns,
  };
}

export function StatementProvider({ children }: { children: ReactNode }) {
  const [health, setHealth] = useState<Health | null>(null);
  const [doc, setDoc] = useState<DocRecord | null>(null);
  const [txns, setTxns] = useState<Txn[]>([]);
  const [goals, setGoals] = useState<GoalRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [polling, setPolling] = useState(false);
  const [pollTimedOut, setPollTimedOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanVersion, setScanVersion] = useState(0);
  const [localOnlyMode, setLocalOnlyMode] = useState(false);

  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollActiveIdRef = useRef<string | null>(null);
  const pollStartedAtRef = useRef<number>(0);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    pollActiveIdRef.current = null;
    setPolling(false);
  }, []);

  const readDocFromDb = useCallback(async (documentId: string) => {
    const sb = supabase();
    if (!sb) return false;
    await accessToken();
    const { data: docRow, error: docErr } = await sb
      .from("documents")
      .select("id,file_name,source,status,bank_name,opening_paise,closing_paise,created_at")
      .eq("id", documentId)
      .maybeSingle();
    if (docErr || !docRow) throw new Error("Could not load the statement.");

    const { data: txnRows, error: txnErr } = await sb
      .from("transactions")
      .select("id,row_no,txn_date,description,debit_paise,credit_paise,balance_paise,category,category_source,confidence")
      .eq("document_id", documentId)
      .order("row_no", { ascending: true });
    if (txnErr) throw new Error("Could not load the transactions.");

    setDoc(docRow as DocRecord);
    setTxns((txnRows ?? []) as Txn[]);
    setLocalOnlyMode(false);
    setScanVersion((v) => v + 1);
    return true;
  }, []);

  const loadGoalsFromDb = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    await accessToken();
    const { data, error: gErr } = await sb
      .from("goals")
      .select("id,name,target_paise,saved_paise,target_date")
      .order("created_at", { ascending: true });
    if (!gErr && data) setGoals(data as GoalRecord[]);
  }, []);

  const startPolling = useCallback(
    (documentId: string) => {
      stopPolling();
      pollActiveIdRef.current = documentId;
      pollStartedAtRef.current = Date.now();
      setPolling(true);
      setPollTimedOut(false);
      setError(null);

      const tick = async () => {
        if (pollActiveIdRef.current !== documentId) return;
        if (Date.now() - pollStartedAtRef.current > POLL_MAX_MS) {
          stopPolling();
          setPollTimedOut(true);
          return;
        }
        try {
          const res = await api<{ status: DocRecord["status"]; message?: string }>(
            `/api/documents/${encodeURIComponent(documentId)}`
          );
          if (pollActiveIdRef.current !== documentId) return;
          if (res.status === "ready" || res.status === "partial") {
            stopPolling();
            await readDocFromDb(documentId);
            return;
          }
          if (res.status === "failed") {
            stopPolling();
            setDoc((prev) => (prev && prev.id === documentId ? { ...prev, status: "failed" } : prev));
            setError(res.message ?? "Could not read transactions from this document. Try a clearer file or a CSV.");
            return;
          }
        } catch (err) {
          if (pollActiveIdRef.current !== documentId) return;
          stopPolling();
          setError(err instanceof Error ? err.message : "Could not check document status.");
          return;
        }
        pollTimerRef.current = setTimeout(tick, POLL_INTERVAL_MS);
      };

      pollTimerRef.current = setTimeout(tick, POLL_INTERVAL_MS);
    },
    [readDocFromDb, stopPolling]
  );

  // Initial health check + restore latest saved document/goals (if DB is configured)
  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(async (h: Health | null) => {
        if (!active) return;
        if (h) setHealth(h);
        const sb = supabase();
        if (h?.database && sb) {
          try {
            await accessToken();
            const [{ data: docs }, { data: goalRows }] = await Promise.all([
              sb
                .from("documents")
                .select("id,file_name,source,status,bank_name,opening_paise,closing_paise,created_at")
                .order("created_at", { ascending: false })
                .limit(1),
              sb
                .from("goals")
                .select("id,name,target_paise,saved_paise,target_date")
                .order("created_at", { ascending: true }),
            ]);
            if (!active) return;
            if (goalRows) setGoals(goalRows as GoalRecord[]);
            const latest = docs?.[0] as DocRecord | undefined;
            if (latest) {
              setDoc(latest);
              if (latest.status === "processing") {
                startPolling(latest.id);
              } else if (latest.status === "ready" || latest.status === "partial") {
                const { data: txnRows } = await sb
                  .from("transactions")
                  .select("id,row_no,txn_date,description,debit_paise,credit_paise,balance_paise,category,category_source,confidence")
                  .eq("document_id", latest.id)
                  .order("row_no", { ascending: true });
                if (active && txnRows) setTxns(txnRows as Txn[]);
              }
            }
          } catch {
            // Stay calm if anonymous session cannot be established yet.
          }
        } else {
          // Restore local-only sample/goals if present
          try {
            const rawGoals = window.localStorage.getItem(LOCAL_GOALS_KEY);
            if (rawGoals) setGoals(JSON.parse(rawGoals) as GoalRecord[]);
            const rawSample = window.localStorage.getItem(LOCAL_SAMPLE_KEY);
            if (rawSample) {
              const parsed = JSON.parse(rawSample) as { doc: DocRecord; txns: Txn[] };
              setDoc(parsed.doc);
              setTxns(parsed.txns);
              setLocalOnlyMode(true);
            }
          } catch {
            // Ignore malformed storage.
          }
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      stopPolling();
    };
  }, [startPolling, stopPolling]);

  const saveLocalSample = useCallback((nextDoc: DocRecord, nextTxns: Txn[]) => {
    try {
      window.localStorage.setItem(LOCAL_SAMPLE_KEY, JSON.stringify({ doc: nextDoc, txns: nextTxns }));
    } catch {
      // Ignore storage quota errors.
    }
  }, []);

  const loadSample = useCallback(async () => {
    stopPolling();
    setPollTimedOut(false);
    setError(null);
    setLoading(true);
    try {
      const canUseDb = Boolean(supabase()) && health?.database !== false;
      if (canUseDb) {
        try {
          const res = await api<{ documentId: string; status: string }>("/api/transactions/import", {
            method: "POST",
            body: JSON.stringify({ source: "sample" }),
          });
          await readDocFromDb(res.documentId);
          return;
        } catch (err) {
          // Fall back to in-browser sample only when DB isn't configured.
          const msg = err instanceof Error ? err.message : "";
          if (msg.toLowerCase().includes("database is not configured") || !supabase()) {
            const local = makeLocalSample();
            setDoc(local.doc);
            setTxns(local.txns);
            setLocalOnlyMode(true);
            saveLocalSample(local.doc, local.txns);
            setScanVersion((v) => v + 1);
            return;
          }
          throw err;
        }
      }
      const local = makeLocalSample();
      setDoc(local.doc);
      setTxns(local.txns);
      setLocalOnlyMode(true);
      saveLocalSample(local.doc, local.txns);
      setScanVersion((v) => v + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load sample data.");
    } finally {
      setLoading(false);
    }
  }, [health?.database, readDocFromDb, saveLocalSample, stopPolling]);

  const uploadCsvFile = useCallback(
    async (file: File) => {
      stopPolling();
      setPollTimedOut(false);
      setError(null);
      setLoading(true);
      try {
        const text = await file.text();
        const parsed = parseStatementCsv(text);
        const canUseDb = Boolean(supabase()) && health?.database !== false;
        if (!canUseDb) {
          throw new Error("The database is not configured yet. Try sample data to explore without saving.");
        }
        const res = await api<{ documentId: string; status: string }>("/api/transactions/import", {
          method: "POST",
          body: JSON.stringify({
            source: "csv",
            fileName: file.name,
            rows: parsed.rows,
            openingPaise: parsed.openingPaise,
            closingPaise: parsed.closingPaise,
          }),
        });
        await readDocFromDb(res.documentId);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not import the CSV file.");
      } finally {
        setLoading(false);
      }
    },
    [health?.database, readDocFromDb, stopPolling]
  );

  const uploadDocumentFile = useCallback(
    async (file: File) => {
      stopPolling();
      setPollTimedOut(false);
      setError(null);
      setLoading(true);
      try {
        const form = new FormData();
        form.append("file", file);
        const res = await api<{ documentId: string; status: "processing" }>("/api/documents", {
          method: "POST",
          body: form,
        });
        setDoc({
          id: res.documentId,
          file_name: file.name,
          source: "upload",
          status: "processing",
          bank_name: null,
          opening_paise: null,
          closing_paise: null,
        });
        setTxns([]);
        setLocalOnlyMode(false);
        startPolling(res.documentId);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not upload the document.");
      } finally {
        setLoading(false);
      }
    },
    [startPolling, stopPolling]
  );

  const retryPoll = useCallback(() => {
    if (doc && doc.id !== "local-sample") {
      startPolling(doc.id);
    }
  }, [doc, startPolling]);

  const updateTxnCategory = useCallback(
    async (rowNo: number, category: Category) => {
      setError(null);
      const target = txns.find((t) => t.row_no === rowNo);
      if (!target) return;

      const updatedTxns = txns.map((t) =>
        t.row_no === rowNo ? { ...t, category, category_source: "user" as const } : t
      );
      setTxns(updatedTxns);

      if (localOnlyMode || !target.id) {
        if (doc) saveLocalSample(doc, updatedTxns);
        return;
      }

      try {
        const sb = supabase();
        if (!sb) throw new Error("The database is not configured yet.");
        await accessToken();
        const { error: uErr } = await sb
          .from("transactions")
          .update({ category, category_source: "user" })
          .eq("id", target.id);
        if (uErr) throw new Error("Could not save the category change.");
      } catch (err) {
        // Revert optimistic change on failure
        setTxns(txns);
        setError(err instanceof Error ? err.message : "Could not save the category change.");
      }
    },
    [doc, localOnlyMode, saveLocalSample, txns]
  );

  const persistLocalGoals = (next: GoalRecord[]) => {
    try {
      window.localStorage.setItem(LOCAL_GOALS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
  };

  const addGoal = useCallback(
    async (name: string, targetPaise: number, savedPaise: number, targetDate: string | null) => {
      setError(null);
      const cleanName = name.trim().slice(0, 80);
      if (!cleanName || targetPaise <= 0) return;
      const sb = supabase();
      if (!sb || health?.database === false) {
        const next: GoalRecord[] = [
          ...goals,
          { id: `local-${Date.now()}`, name: cleanName, target_paise: targetPaise, saved_paise: Math.max(0, savedPaise), target_date: targetDate || null },
        ];
        setGoals(next);
        persistLocalGoals(next);
        return;
      }
      await accessToken();
      const { error: iErr } = await sb.from("goals").insert({
        name: cleanName,
        target_paise: targetPaise,
        saved_paise: Math.max(0, savedPaise),
        target_date: targetDate || null,
      });
      if (iErr) {
        setError("Could not save the goal.");
        return;
      }
      await loadGoalsFromDb();
    },
    [goals, health?.database, loadGoalsFromDb]
  );

  const updateGoalSaved = useCallback(
    async (id: string, savedPaise: number) => {
      setError(null);
      const nextVal = Math.max(0, savedPaise);
      const sb = supabase();
      if (!sb || id.startsWith("local-")) {
        const next = goals.map((g) => (g.id === id ? { ...g, saved_paise: nextVal } : g));
        setGoals(next);
        persistLocalGoals(next);
        return;
      }
      await accessToken();
      const { error: uErr } = await sb.from("goals").update({ saved_paise: nextVal }).eq("id", id);
      if (uErr) {
        setError("Could not update the goal.");
        return;
      }
      setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, saved_paise: nextVal } : g)));
    },
    [goals]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      setError(null);
      const sb = supabase();
      if (!sb || id.startsWith("local-")) {
        const next = goals.filter((g) => g.id !== id);
        setGoals(next);
        persistLocalGoals(next);
        return;
      }
      await accessToken();
      const { error: dErr } = await sb.from("goals").delete().eq("id", id);
      if (dErr) {
        setError("Could not delete the goal.");
        return;
      }
      setGoals((prev) => prev.filter((g) => g.id !== id));
    },
    [goals]
  );

  const clearAllData = useCallback(async () => {
    stopPolling();
    setPollTimedOut(false);
    setError(null);
    const sb = supabase();
    if (sb && health?.database !== false) {
      await accessToken();
      const { error: docErr } = await sb.from("documents").delete().not("id", "is", null);
      if (docErr) throw new Error("Could not delete your documents.");
      const { error: goalErr } = await sb.from("goals").delete().not("id", "is", null);
      if (goalErr) throw new Error("Could not delete your goals.");
    }
    try {
      window.localStorage.removeItem(LOCAL_SAMPLE_KEY);
      window.localStorage.removeItem(LOCAL_GOALS_KEY);
      window.localStorage.removeItem(BUDGETS_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    setDoc(null);
    setTxns([]);
    setGoals([]);
    setLocalOnlyMode(false);
  }, [health?.database, stopPolling]);

  return (
    <StatementContext.Provider
      value={{
        health,
        doc,
        txns,
        goals,
        loading,
        polling,
        pollTimedOut,
        error,
        clearError: () => setError(null),
        scanVersion,
        loadSample,
        uploadCsvFile,
        uploadDocumentFile,
        retryPoll,
        updateTxnCategory,
        addGoal,
        updateGoalSaved,
        deleteGoal,
        clearAllData,
        localOnlyMode,
      }}
    >
      {children}
    </StatementContext.Provider>
  );
}

export function useStatement() {
  const ctx = useContext(StatementContext);
  if (!ctx) throw new Error("useStatement must be used inside StatementProvider");
  return ctx;
}
