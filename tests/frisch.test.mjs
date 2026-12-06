import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const f = createRequire(import.meta.url)("../web/public/frisch.js");

test("Standalone-Erkennung", () => {
  assert.equal(f.istApp({ navigator: { standalone: true } }), true);
  assert.equal(f.istApp({ navigator: {}, matchMedia: () => ({ matches: true }) }), true);
  assert.equal(f.istApp({ navigator: {}, matchMedia: () => ({ matches: false }) }), false);
  assert.equal(f.istApp({ navigator: {} }), false);
});
test("Schwelle beim Ziehen", () => {
  assert.equal(f.bereit(f.gezogen(100)), false);
  assert.equal(f.bereit(f.gezogen(150)), true);
  assert.equal(f.bereit(f.SCHWELLE), true);
});
