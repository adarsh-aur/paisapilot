"use client";
import { useEffect, useRef } from "react";

/** symbol example: "BSE:TCS". Keep the attribution link visible. */
export default function TradingViewMini({ symbol }: { symbol: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    el.innerHTML = '<div class="tradingview-widget-container__widget"></div>';
    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-mini-symbol-overview.js";
    script.async = true;
    script.innerHTML = JSON.stringify({ symbol, width: "100%", height: 220, locale: "en", dateRange: "12M", colorTheme: "dark", isTransparent: true });
    el.appendChild(script);
    return () => { el.innerHTML = ""; };
  }, [symbol]);
  return (
    <div>
      <div ref={host} className="tradingview-widget-container" />
      <a href="https://www.tradingview.com/" target="_blank" rel="noopener nofollow" className="text-xs opacity-60">Chart by TradingView</a>
    </div>
  );
}
