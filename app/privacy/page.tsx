"use client";

import { ShieldCheck } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { t } from "@/lib/i18n";

export default function PrivacyPage() {
  const { lang } = useLang();
  return (
    <section className="rounded-2xl border border-edge bg-film p-6 sm:p-8">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-edge bg-ink text-scan">
        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
      </div>
      <h1 className="font-display text-[24px] font-semibold tracking-tight text-paper sm:text-[40px]">
        {t(lang, "privacyTitle")}
      </h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-6 text-muted">
        {t(lang, "privacySubtitle")}
      </p>
      <p className="mt-4 max-w-2xl text-[13px] leading-5 text-muted">
        {t(lang, "disclosure")}
      </p>
    </section>
  );
}
