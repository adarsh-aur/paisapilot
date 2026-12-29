"use client";

import { MessageSquareText } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { t } from "@/lib/i18n";

export default function AskPage() {
  const { lang } = useLang();
  return (
    <section className="rounded-2xl border border-edge bg-film p-6 sm:p-8">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-edge bg-ink text-scan">
        <MessageSquareText className="h-5 w-5" aria-hidden="true" />
      </div>
      <h1 className="font-display text-[24px] font-semibold tracking-tight text-paper sm:text-[40px]">
        {t(lang, "askTitle")}
      </h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-6 text-muted">
        {t(lang, "askSubtitle")}
      </p>
      <p className="mt-4 text-[13px] text-muted">{t(lang, "phaseNote")}</p>
    </section>
  );
}
