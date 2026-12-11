import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Search Console: Dataset needs a creator, and isPartOf must not point at a WebSite.
const src = readFileSync(new URL("../web/app/RootShell.tsx", import.meta.url), "utf8");
const dataset = src.slice(src.indexOf('"@type": "Dataset"'), src.indexOf("distribution:"));

test("Dataset has a creator and no isPartOf", () => {
  assert.match(dataset, /creator: STEVE/);
  assert.doesNotMatch(dataset, /isPartOf/);
});

test("creator is a Person, not an Organization", () => {
  assert.match(src, /const STEVE = \{ "@type": "Person"/);
  assert.doesNotMatch(src, /"Organization"/);
});
