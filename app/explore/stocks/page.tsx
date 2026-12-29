"use client";

import { ExternalLink, FileText, Info } from "lucide-react";
import { ExploreTabs } from "@/components/ExploreTabs";
import { SafeTradingView } from "@/components/SafeTradingView";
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

const stocks = (research.stocks ?? []) as ResearchItem[];

const TV_SYMBOL: Record<string, string> = {
  tcs: "BSE:TCS",
  infosys: "BSE:INFY",
  reliance: "BSE:RELIANCE",
  hdfc: "BSE:HDFCBANK",
  hdfcbank: "BSE:HDFCBANK",
  wipro: "BSE:WIPRO",
  hcl: "BSE:HCLTECH",
  hcltech: "BSE:HCLTECH",
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export default function StocksPage() {
  return (
    <div className="space-y-6">
      <ExploreTabs />

      <div>
        <h1 className="font-display text-[28px] font-semibold tracking-tight text-paper sm:text-[40px]">
          Stocks
        </h1>
        <p className="mt-1 max-w-2xl text-[15px] leading-6 text-muted">
          Market mini-charts alongside stored quarterly results summaries with PDF page references. No buy/sell recommendations.
        </p>
      </div>

      {stocks.length === 0 ? (
        <div className="rounded-2xl border border-edge bg-film p-8 text-center text-[14px] text-muted">
          No company summaries are loaded right now.
        </div>
      ) : (
        <div className="space-y-6">
          {stocks.map((stock) => {
            const symbol = TV_SYMBOL[stock.id];
            return (
              <article
                key={stock.id}
                className="rounded-2xl border border-edge bg-film p-5 sm:p-6"
              >
                <div className="flex flex-col gap-3 border-b border-edge pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-edge bg-ink font-display text-[15px] font-semibold text-scan">
                      {initials(stock.name)}
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-[22px] font-semibold leading-tight text-paper">
                        {stock.name}
                      </h2>
                      <p className="mt-1 text-[13px] text-muted">
                        {symbol ? `${symbol} · ` : ""}Processed {stock.processedOn}
                      </p>
                    </div>
                  </div>

                  <a
                    href={stock.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-xl border border-edge bg-ink px-3 text-[13px] font-medium text-paper hover:border-scan/60"
                  >
                    <FileText className="h-3.5 w-3.5 text-scan" aria-hidden="true" />
                    <span>Source PDF</span>
                    <ExternalLink className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  </a>
                </div>

                <div className="mt-4 grid gap-5 lg:grid-cols-12">
                  {symbol && (
                    <div className="lg:col-span-5">
                      <SafeTradingView symbol={symbol} />
                    </div>
                  )}

                  <div className={symbol ? "lg:col-span-7" : "lg:col-span-12"}>
                    <p className="text-[15px] leading-6 text-paper">
                      {stock.overview}
                    </p>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {stock.points.map((pt, idx) => {
                        const isRisk = pt.heading.toLowerCase().includes("risk");
                        return (
                          <div
                            key={`${stock.id}-${idx}`}
                            className={`rounded-xl border p-3.5 ${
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
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <aside className="flex items-start gap-2.5 text-[13px] text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-scan" aria-hidden="true" />
        <span>
          Educational summary only, not financial advice. Verify figures against the official press release linked above.
        </span>
      </aside>
    </div>
  );
}
