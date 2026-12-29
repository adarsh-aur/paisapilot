"use client";

import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import TradingViewMini from "./TradingViewMini";

class WidgetErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function SafeTradingView({ symbol }: { symbol: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    setHidden(false);
    const el = wrapRef.current;
    if (!el) return;

    const handleScriptError = () => setHidden(true);
    const timer = setTimeout(() => {
      // If TradingView failed to inject an iframe (e.g. blocked/offline), hide the empty widget box.
      const iframe = el.querySelector("iframe");
      if (!iframe) setHidden(true);
    }, 8000);

    el.addEventListener("error", handleScriptError, true);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("error", handleScriptError, true);
    };
  }, [symbol]);

  if (hidden) return null;

  return (
    <div
      ref={wrapRef}
      className="overflow-hidden rounded-xl border border-edge bg-ink p-2"
    >
      <WidgetErrorBoundary onError={() => setHidden(true)}>
        <TradingViewMini symbol={symbol} />
      </WidgetErrorBoundary>
    </div>
  );
}
