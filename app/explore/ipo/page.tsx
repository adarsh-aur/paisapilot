"use client";

import { ExternalLink, FileText, Info } from "lucide-react";
import { ExploreTabs } from "@/components/ExploreTabs";
import research from "@/data/research.json";

type ResearchPoint = {
  heading: string;
  detail: string;
  page: number;
};

type ResearchItem = {
  id: string;
  name: string;
  sourceUrl: string;
  processedOn: string;
  overview: string;
  points: ResearchPoint[];
};

const ipos = (research.ipos ?? []) as ResearchItem[];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export default function IpoPage() {
  return (
    <div className="space-y-6">
      <ExploreTabs />

      <div>
        <h1 className="font-display text-[28px] font-semibold tracking-tight text-paper sm:text-[40px]">
          IPO Research
        </h1>
        <p className="mt-1 max-w-2xl text-[15px] leading-6 text-muted">
          Pre-computed summaries from official Red Herring Prospectuses (RHPs) with PDF page references. No apply/avoid ratings.
        </p>
      </div>

      {ipos.length === 0 ? (
        <div className="rounded-2xl border border-edge bg-film p-8 text-center text-[14px] text-muted">
          No verified IPO summaries are loaded right now.
        </div>
      ) : (
        <div className="space-y-6">
          {ipos.map((ipo) => {
            const isTransline = ipo.id === "transline";
            return (
              <article
                key={ipo.id}
                className="rounded-2xl border border-edge bg-film p-5 sm:p-6"
              >
                <div className="flex flex-col gap-4 border-b border-edge pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-edge bg-ink font-display text-[15px] font-semibold text-scan">
                      {initials(ipo.name)}
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-[22px] font-semibold leading-tight text-paper">
                        {ipo.name}
                      </h2>
                      <p className="mt-1 text-[13px] text-muted">
                        Processed {ipo.processedOn}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isTransline && (
                      <a
                        href="https://dhan.co/blog/ipo/transline-technologies-ipo-in-focus/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-scan/50 bg-ink px-3 text-[13px] font-medium text-scan hover:border-scan"
                      >
                        <span>Open 28 to 30 Dec 2026</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                    <a
                      href={ipo.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-edge bg-ink px-3 text-[13px] font-medium text-paper hover:border-scan/60"
                    >
                      <FileText className="h-3.5 w-3.5 text-scan" aria-hidden="true" />
                      <span>Source PDF</span>
                      <ExternalLink className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                {isTransline && (
                  <p className="mt-3 text-[12px] text-muted">
                    Issue window source:{" "}
                    <a
                      href="https://dhan.co/blog/ipo/transline-technologies-ipo-in-focus/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-scan underline hover:opacity-90"
                    >
                      dhan.co/blog/ipo/transline-technologies-ipo-in-focus/
                    </a>
                  </p>
                )}

                <p className="mt-4 max-w-3xl text-[15px] leading-6 text-paper">
                  {ipo.overview}
                </p>

                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  {ipo.points.map((pt, idx) => {
                    const isRisk = pt.heading.toLowerCase().includes("risk");
                    return (
                      <div
                        key={`${ipo.id}-${idx}`}
                        className={`rounded-xl border p-4 ${
                          isRisk ? "border-leak/40 bg-ink" : "border-edge bg-ink"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            className={`text-[14px] font-semibold ${
                              isRisk ? "text-leak" : "text-paper"
                            }`}
                          >
                            {pt.heading}
                          </h3>
                          <span className="shrink-0 rounded-md border border-edge bg-film px-2 py-0.5 font-mono text-[12px] text-muted tabular-nums">
                            p. {pt.page}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[13px] leading-5 text-muted">
                          {pt.detail}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <aside className="flex items-start gap-2.5 text-[13px] text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-scan" aria-hidden="true" />
        <span>
          Educational summary only, not financial advice. Always verify numbers directly against the official RHP linked above.
        </span>
      </aside>
    </div>
  );
}
