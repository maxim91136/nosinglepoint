import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { categorizeAsn, providerName } from "../src/pipeline/providers.ts";

test("providers: unknown ASN falls back to Unknown / null", () => {
  assert.equal(categorizeAsn("AS0-does-not-exist"), "Unknown");
  assert.equal(providerName("AS0-does-not-exist"), null);
});

test("providers: curated ASN returns name and category", () => {
  const data = JSON.parse(
    readFileSync(new URL("../data/providers.json", import.meta.url), "utf-8"),
  );
  const [asn, entry] = Object.entries(data)[0];
  assert.equal(providerName(asn), entry.name);
  assert.equal(categorizeAsn(asn), entry.category);
});
