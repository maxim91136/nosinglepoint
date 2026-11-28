// Unit-Tests für die Score-Berechnung (Nakamoto-Koeffizient, HHI).
// Erwartungswerte sind von Hand nachgerechnet, siehe Kommentare.
// Läuft ohne Netz: `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { nakamotoCoefficient, herfindahlIndex } from "../src/pipeline/scoring.js";

const close = (a: number, b: number, eps = 1e-9) =>
  assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

// ---- Nakamoto-Koeffizient (gilt für Netz und Infra, gleiche Funktion) ----

test("Nakamoto: leere Liste ergibt 0", () => {
  assert.equal(nakamotoCoefficient([]), 0);
});

test("Nakamoto: nur Nullen ergibt 0", () => {
  assert.equal(nakamotoCoefficient([0, 0, 0]), 0);
});

test("Nakamoto: ein einziger Anbieter ergibt 1", () => {
  assert.equal(nakamotoCoefficient([42]), 1);
});

test("Nakamoto: ein Anbieter über 50 % ergibt 1", () => {
  // 60 von 100 > 50
  assert.equal(nakamotoCoefficient([60, 25, 15]), 1);
});

test("Nakamoto: genau 50 % reicht nicht (Grenze ist echt größer)", () => {
  // 50 von 100 ist nicht > 50, erst 50+30 = 80
  assert.equal(nakamotoCoefficient([50, 30, 20]), 2);
  // Gleichstand: 50/50 braucht beide
  assert.equal(nakamotoCoefficient([50, 50]), 2);
});

test("Nakamoto: knapp über der Grenze", () => {
  // 51 von 101 > 50,5
  assert.equal(nakamotoCoefficient([51, 50]), 1);
});

test("Nakamoto: Gleichverteilung", () => {
  // 4 × 25: 25, 50, 75 → 3
  assert.equal(nakamotoCoefficient([25, 25, 25, 25]), 3);
  // 10 × 1: Schwelle 5, erst 6 > 5 → 6
  assert.equal(nakamotoCoefficient(Array(10).fill(1)), 6);
  // 3 × 1: Schwelle 1,5 → 2
  assert.equal(nakamotoCoefficient([1, 1, 1]), 2);
});

test("Nakamoto: Reihenfolge der Eingabe egal, Eingabe bleibt unverändert", () => {
  const input = [5, 40, 10, 30, 15];
  const copy = [...input];
  // sortiert 40, 30 → 70 > 50 → 2
  assert.equal(nakamotoCoefficient(input), 2);
  assert.deepEqual(input, copy);
});

test("Nakamoto: absolute Zählwerte statt Prozent", () => {
  // Blöcke je Pool: Summe 144, Schwelle 72; 40+30 = 70, +20 = 90 → 3
  assert.equal(nakamotoCoefficient([40, 30, 20, 20, 14, 10, 10]), 3);
});

// ---- HHI (Skala 0–10000) ----

test("HHI: leere Liste ergibt 0", () => {
  assert.equal(herfindahlIndex([]), 0);
});

test("HHI: nur Nullen ergibt 0", () => {
  assert.equal(herfindahlIndex([0, 0]), 0);
});

test("HHI: ein einziger Anbieter ergibt 10000", () => {
  close(herfindahlIndex([7]), 10000);
});

test("HHI: Gleichverteilung ergibt 10000 / n", () => {
  close(herfindahlIndex([25, 25, 25, 25]), 2500);
  close(herfindahlIndex([1, 1, 1]), 10000 / 3);
  close(herfindahlIndex(Array(100).fill(3)), 100);
});

test("HHI: Gleichstand 50/50 ergibt 5000", () => {
  close(herfindahlIndex([50, 50]), 5000);
});

test("HHI: gemischtes Beispiel", () => {
  // 50² + 30² + 20² = 2500 + 900 + 400
  close(herfindahlIndex([50, 30, 20]), 3800);
  // Absolute Werte 6/3/1 → 60², 30², 10² = 3600 + 900 + 100
  close(herfindahlIndex([6, 3, 1]), 4600);
});

test("HHI: Nullanteile ändern nichts", () => {
  close(herfindahlIndex([50, 30, 20, 0, 0]), 3800);
});

test("HHI: gerundet wie im Snapshot", () => {
  // 3333,33… → 3333
  assert.equal(Math.round(herfindahlIndex([1, 1, 1])), 3333);
});
