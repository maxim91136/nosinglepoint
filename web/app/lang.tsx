"use client";

// Page language (English or German). The home page owns the state and hands it
// down through this context, so every section changes with the toggle in the
// header. Nothing is stored in the visitor's browser.

import { createContext, useContext } from "react";

export type Lang = "en" | "de";

export const LangContext = createContext<Lang>("en");

export const useLang = (): Lang => useContext(LangContext);

/** Number and date formats follow the language. */
export const locale = (lang: Lang): string => (lang === "de" ? "de-DE" : "en-US");

export function fmtInt(n: number, lang: Lang): string {
  return n.toLocaleString(locale(lang), { maximumFractionDigits: 0 });
}

/** Decimal number with at most `max` digits after the separator. */
export function fmtDec(n: number, lang: Lang, max = 1, min = 0): string {
  return n.toLocaleString(locale(lang), { minimumFractionDigits: min, maximumFractionDigits: max });
}

export function fmtLongDate(iso: string, lang: Lang): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString(lang === "de" ? "de-DE" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function fmtShortDate(iso: string, lang: Lang, withYear = false): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString(locale(lang), {
    month: "short",
    day: "numeric",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
}
