"use client";

import { useEffect } from "react";
import { CURRENCY_EVENT, CURRENCY_STORAGE_KEY, SAR_PER_USD } from "@/lib/currency";

// Prices are written in USD everywhere in the site (pages, FAQs, chat answers).
// When the visitor picks SAR this rewrites "$2,500" to "SAR 9,375" in the visible
// text, and puts the USD text back when they switch back. It watches the page, so
// text that appears later (route changes, chat replies) is converted too.
const PRICE = /\$(\d[\d,]*(?:\.\d+)?)/g;
const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "SELECT", "OPTION", "CODE", "PRE"]);

export default function CurrencyConverter() {
  useEffect(() => {
    const original = new WeakMap<Text, string>();
    const converted = new WeakMap<Text, string>();
    let mode: "USD" | "SAR" = "USD";
    let queued = false;

    const toSar = (text: string) =>
      text.replace(PRICE, (_m, n: string) => {
        const usd = Number(n.replace(/,/g, ""));
        return `SAR ${Math.round(usd * SAR_PER_USD).toLocaleString("en-US")}`;
      });

    function walk(root: Node, fn: (t: Text) => void) {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(n) {
          const el = n.parentElement;
          if (!el || SKIP.has(el.tagName) || el.closest("[data-no-currency]")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      let n: Node | null;
      while ((n = w.nextNode())) fn(n as Text);
    }

    function apply() {
      queued = false;
      walk(document.body, (t) => {
        const cur = t.data;
        if (mode === "SAR") {
          if (converted.get(t) === cur) return; // already converted, untouched since
          if (!cur.includes("$")) return;
          const next = toSar(cur);
          if (next === cur) return;
          original.set(t, cur);
          converted.set(t, next);
          t.data = next;
        } else {
          const orig = original.get(t);
          if (orig !== undefined && converted.get(t) === cur) {
            t.data = orig;
            original.delete(t);
            converted.delete(t);
          }
        }
      });
    }

    function schedule() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(apply);
    }

    function sync() {
      try {
        mode = localStorage.getItem(CURRENCY_STORAGE_KEY) === "SAR" ? "SAR" : "USD";
      } catch {
        mode = "USD";
      }
      schedule();
    }

    sync();
    window.addEventListener(CURRENCY_EVENT, sync);
    const mo = new MutationObserver(() => {
      if (mode === "SAR") schedule();
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => {
      window.removeEventListener(CURRENCY_EVENT, sync);
      mo.disconnect();
    };
  }, []);

  return null;
}
