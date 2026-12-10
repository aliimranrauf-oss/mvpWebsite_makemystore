"use client";

import { useEffect, useState } from "react";
import { CURRENCY_EVENT, CURRENCY_STORAGE_KEY, type CurrencyCode } from "@/lib/currency";

function read(): CurrencyCode {
  try {
    return localStorage.getItem(CURRENCY_STORAGE_KEY) === "SAR" ? "SAR" : "USD";
  } catch {
    return "USD";
  }
}

/** USD / SAR pill. USD is the default; the choice is remembered in the browser. */
export default function CurrencySwitcher({ className = "" }: { className?: string }) {
  const [cur, setCur] = useState<CurrencyCode>("USD");

  useEffect(() => {
    setCur(read());
    const on = () => setCur(read());
    window.addEventListener(CURRENCY_EVENT, on);
    return () => window.removeEventListener(CURRENCY_EVENT, on);
  }, []);

  function choose(c: CurrencyCode) {
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, c);
    } catch {
      /* private mode: still switch for this visit */
    }
    setCur(c);
    window.dispatchEvent(new Event(CURRENCY_EVENT));
  }

  return (
    <div
      role="group"
      aria-label="Currency"
      data-no-currency
      className={`inline-flex rounded-full border border-border bg-surface p-0.5 text-xs font-semibold ${className}`}
    >
      {(["USD", "SAR"] as const).map((c) => (
        <button
          key={c}
          type="button"
          aria-pressed={cur === c}
          onClick={() => choose(c)}
          className={`rounded-full px-3 py-1.5 transition-colors ${
            cur === c ? "bg-mint text-white" : "text-muted hover:text-ink"
          }`}
        >
          {c}
        </button>
      ))}
    </div>
  );
}
