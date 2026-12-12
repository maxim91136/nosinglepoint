// Sprachwahl am Eingang (einheitlich in allen zweisprachigen Projekten).
// Nur für die Startseite "/" und nur, wenn ein Mensch sie von außen aufruft (getippt, Lesezeichen,
// Suchtreffer, Link von einer anderen Seite). Der Browser nennt seine Sprachen (Accept-Language):
// Steht Deutsch vor Englisch, gibt es die deutsche Fassung, sonst die englische.
// Unberührt bleiben: Klicks innerhalb der Seite (Sec-Fetch-Site: same-origin, z. B. der Sprachschalter),
// direkte Links auf Unterseiten, Aufrufe mit ?lang=… und Suchmaschinen (sie senden kein Sec-Fetch-*).
// Kein Cookie, kein Speicher im Browser: die Sprache steckt in der Adresse.

/** "de" oder "en" aus einem Accept-Language-Kopf. Ohne Deutsch oder Englisch: "en". */
export function bevorzugt(kopf) {
  const liste = String(kopf || "").split(",").map((teil, i) => {
    const [tag, ...rest] = teil.trim().split(";");
    let q = 1;
    for (const p of rest) {
      const m = /^\s*q\s*=\s*([0-9.]+)\s*$/i.exec(p);
      if (m) q = Number(m[1]);
    }
    return { s: tag.trim().toLowerCase().split("-")[0], q: Number.isFinite(q) ? q : 0, i };
  }).filter((e) => e.q > 0 && (e.s === "de" || e.s === "en"));
  liste.sort((a, b) => b.q - a.q || a.i - b.i);
  return liste.length && liste[0].s === "de" ? "de" : "en";
}

/** Ziel der Umleitung oder null. pfade: { de: "/", en: "/en/" } – die Sprache unter "/" hat "/". */
export function sprachziel(request, pfade) {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);
  if (url.pathname !== "/" || url.searchParams.has("lang")) return null;
  const h = request.headers;
  if (h.get("Sec-Fetch-Mode") !== "navigate" || h.get("Sec-Fetch-Dest") === "iframe") return null;
  const site = h.get("Sec-Fetch-Site");
  if (site !== "none" && site !== "cross-site" && site !== "same-site") return null;
  const ziel = pfade[bevorzugt(h.get("Accept-Language"))];
  return ziel && ziel !== "/" ? ziel + url.search : null;
}

/** Antwort für "/": Umleitung (302) oder die Datei, beide mit Vary. holen(request) liefert die Datei. */
export async function eingang(request, holen, pfade) {
  const ziel = sprachziel(request, pfade);
  const vary = "Accept-Language, Sec-Fetch-Site";
  if (ziel) {
    return new Response(null, { status: 302, headers: { Location: ziel, Vary: vary, "Cache-Control": "no-store" } });
  }
  const res = await holen(request);
  if (new URL(request.url).pathname !== "/") return res;
  const neu = new Response(res.body, res);
  neu.headers.append("Vary", vary);
  return neu;
}
