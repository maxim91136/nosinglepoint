// Startseite "/": Sprache nach dem Browser wählen (Standard aller zweisprachigen Projekte).
// Deutsch bleibt auf "/", alle anderen Browser kommen nach "/en". Nur beim Aufruf von außen,
// nie bei Klicks innerhalb der Seite, nie für Suchmaschinen; kein Cookie. Siehe rand/sprachwahl.mjs.
import { eingang } from "../rand/sprachwahl.mjs";

export const PFADE = { de: "/", en: "/en" };

export function onRequest(context) {
  return eingang(context.request, () => context.next(), PFADE);
}
