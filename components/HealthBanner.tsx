"use client";

import { useEffect, useState } from "react";
import { Info } from "lucide-react";
import { useLang } from "./LanguageProvider";
import { t } from "@/lib/i18n";

type HealthState = { sarvam: boolean; database: boolean } | null;

export function HealthBanner() {
  const { lang } = useLang();
  const [health, setHealth] = useState<HealthState>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.sarvam === "boolean" && typeof data.database === "boolean") {
          setHealth(data);
        }
      })
      .catch(() => {
        // Keep silent if health probe cannot run.
      });
    return () => {
      active = false;
    };
  }, []);

  if (!health || (health.sarvam && health.database)) return null;

  const message =
    !health.sarvam && !health.database
      ? t(lang, "healthMissingBoth")
      : !health.sarvam
        ? t(lang, "healthMissingSarvam")
        : t(lang, "healthMissingDb");

  return (
    <div
      role="status"
      className="flex items-start gap-2.5 border-b border-edge bg-film px-4 py-2.5 text-[13px] leading-5 text-muted lg:px-8"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-scan" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
