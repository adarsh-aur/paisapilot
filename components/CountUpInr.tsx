"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { inr } from "@/lib/money";

export function CountUpInr({ paise, delayMs = 0 }: { paise: number; delayMs?: number }) {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(reduced ? paise : 0);

  useEffect(() => {
    if (reduced) {
      setValue(paise);
      return;
    }
    let raf = 0;
    const timer = setTimeout(() => {
      const start = performance.now();
      const duration = 700;
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(Math.round(paise * eased));
        if (progress < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, delayMs);

    return () => {
      clearTimeout(timer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [paise, delayMs, reduced]);

  return <span className="font-mono tabular-nums">{inr(value)}</span>;
}
