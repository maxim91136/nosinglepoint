import { test } from "node:test";
import assert from "node:assert/strict";
import { byCountry, countrySummary, hhi, nakamoto } from "../web/scripts/countries.mjs";

const cc = { A: "DE", B: "DE", C: "US", D: "FR", E: "??" };
const countryOf = (asn) => cc[asn];

test("countries: providers summed per country, unknown left out", () => {
  assert.deepEqual(byCountry({ A: 10, B: 5, C: 20, E: 99, Z: 3 }, countryOf), { DE: 15, US: 20 });
});

test("countries: Nakamoto and HHI", () => {
  assert.equal(nakamoto({}), 0);
  assert.equal(nakamoto({ DE: 60, US: 40 }), 1);
  assert.equal(nakamoto({ DE: 50, US: 50 }), 2);
  assert.equal(hhi({}), 0);
  assert.equal(hhi({ DE: 1 }), 10000);
  assert.equal(hhi({ DE: 50, US: 50 }), 5000);
});

test("countries: summary with top list and shares", () => {
  const s = countrySummary({ A: 30, B: 10, C: 40, D: 20 }, countryOf, 2);
  assert.equal(s.countries, 3);
  assert.equal(s.nakamoto, 2);
  assert.deepEqual(s.top, [
    { cc: "DE", count: 40, share: 40 },
    { cc: "US", count: 40, share: 40 },
  ]);
});
