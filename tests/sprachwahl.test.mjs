import { test } from "node:test";
import assert from "node:assert/strict";
import { bevorzugt, sprachziel, eingang } from "../web/rand/sprachwahl.mjs";

const BROWSER = { "Sec-Fetch-Mode": "navigate", "Sec-Fetch-Dest": "document", "Sec-Fetch-Site": "none" };
const req = (pfad, kopf = {}, method = "GET") => new Request("https://beispiel.test" + pfad, { method, headers: kopf });

test("bevorzugt: Deutsch nur, wenn es vor Englisch steht", () => {
  assert.equal(bevorzugt("de-DE,de;q=0.9,en;q=0.8"), "de");
  assert.equal(bevorzugt("de-AT"), "de");
  assert.equal(bevorzugt("en-US,en;q=0.9,de;q=0.8"), "en");
  assert.equal(bevorzugt("fr-FR,fr;q=0.9,de;q=0.7,en;q=0.5"), "de");
  assert.equal(bevorzugt("fr-FR"), "en");
  assert.equal(bevorzugt("en;q=0.5,de;q=0.9"), "de");
  assert.equal(bevorzugt("de;q=0,en"), "en");
  assert.equal(bevorzugt(""), "en");
  assert.equal(bevorzugt(null), "en");
  assert.equal(bevorzugt("*"), "en");
});

for (const [name, pfade, wer, erwartet] of [
  ["DE unter /, deutscher Browser", { de: "/", en: "/en/" }, "de-DE,de", null],
  ["DE unter /, englischer Browser", { de: "/", en: "/en/" }, "en-US,en", "/en/"],
  ["EN unter /, deutscher Browser", { en: "/", de: "/de" }, "de-DE,de;q=0.9,en;q=0.8", "/de"],
  ["EN unter /, englischer Browser", { en: "/", de: "/de" }, "en-GB", null],
]) {
  test("sprachziel: " + name, () => {
    assert.equal(sprachziel(req("/", { ...BROWSER, "Accept-Language": wer }), pfade), erwartet);
  });
}

test("sprachziel: von außen (Suche, Link) ja, innerhalb der Seite nie", () => {
  const p = { de: "/", en: "/en/" };
  const en = { ...BROWSER, "Accept-Language": "en-US" };
  assert.equal(sprachziel(req("/", { ...en, "Sec-Fetch-Site": "cross-site" }), p), "/en/");
  assert.equal(sprachziel(req("/", { ...en, "Sec-Fetch-Site": "same-site" }), p), "/en/");
  assert.equal(sprachziel(req("/", { ...en, "Sec-Fetch-Site": "same-origin" }), p), null);
});

test("sprachziel: Suchmaschinen, Skripte, Unterseiten, ?lang und POST bleiben unberührt", () => {
  const p = { de: "/", en: "/en/" };
  assert.equal(sprachziel(req("/", { "Accept-Language": "en-US" }), p), null);
  assert.equal(sprachziel(req("/", { ...BROWSER, "Accept-Language": "en", "Sec-Fetch-Mode": "cors" }), p), null);
  assert.equal(sprachziel(req("/", { ...BROWSER, "Accept-Language": "en", "Sec-Fetch-Dest": "iframe" }), p), null);
  assert.equal(sprachziel(req("/regeln.html", { ...BROWSER, "Accept-Language": "en" }), p), null);
  assert.equal(sprachziel(req("/?lang=de", { ...BROWSER, "Accept-Language": "en" }), p), null);
  assert.equal(sprachziel(req("/", { ...BROWSER, "Accept-Language": "en" }, "POST"), p), null);
});

test("sprachziel: Abfrage bleibt erhalten", () => {
  assert.equal(sprachziel(req("/?utm_source=x", { ...BROWSER, "Accept-Language": "en" }), { de: "/", en: "/en/" }), "/en/?utm_source=x");
});

test("eingang: 302 ohne Cookie, mit Vary; sonst die Datei mit Vary", async () => {
  const p = { de: "/", en: "/en/" };
  const datei = async () => new Response("<h1>Start</h1>", { headers: { "Content-Security-Policy": "default-src 'self'" } });
  const um = await eingang(req("/", { ...BROWSER, "Accept-Language": "en" }), datei, p);
  assert.equal(um.status, 302);
  assert.equal(um.headers.get("Location"), "/en/");
  assert.match(um.headers.get("Vary"), /Accept-Language/);
  assert.equal(um.headers.get("Set-Cookie"), null);
  const bleibt = await eingang(req("/", { ...BROWSER, "Accept-Language": "de" }), datei, p);
  assert.equal(bleibt.status, 200);
  assert.equal(bleibt.headers.get("Content-Security-Policy"), "default-src 'self'");
  assert.match(bleibt.headers.get("Vary"), /Accept-Language/);
  assert.equal(await bleibt.text(), "<h1>Start</h1>");
});
