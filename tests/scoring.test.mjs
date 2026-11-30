import { test } from "node:test";
import assert from "node:assert/strict";
import { nakamotoCoefficient, herfindahlIndex } from "../src/pipeline/scoring.ts";

test("nakamoto: empty or zero input gives 0", () => {
  assert.equal(nakamotoCoefficient([]), 0);
  assert.equal(nakamotoCoefficient([0, 0]), 0);
});

test("nakamoto: a single provider holding everything is 1", () => {
  assert.equal(nakamotoCoefficient([100]), 1);
});

test("nakamoto: needs the largest providers first, order of input is irrelevant", () => {
  assert.equal(nakamotoCoefficient([10, 40, 30, 20]), 2); // 40+30 > 50
  assert.equal(nakamotoCoefficient([40, 30, 20, 10]), 2);
});

test("nakamoto: exactly 50% is not enough, it must exceed half", () => {
  assert.equal(nakamotoCoefficient([50, 50]), 2);
  assert.equal(nakamotoCoefficient([25, 25, 25, 25]), 3);
});

test("nakamoto: does not modify its input", () => {
  const shares = [1, 5, 3];
  nakamotoCoefficient(shares);
  assert.deepEqual(shares, [1, 5, 3]);
});

test("nakamoto: works on absolute counts, not only percentages", () => {
  assert.equal(nakamotoCoefficient([600, 300, 100]), 1);
});

test("hhi: empty or zero input gives 0", () => {
  assert.equal(herfindahlIndex([]), 0);
  assert.equal(herfindahlIndex([0]), 0);
});

test("hhi: single provider is 10000", () => {
  assert.equal(herfindahlIndex([42]), 10000);
});

test("hhi: equal split among n providers is 10000 / n", () => {
  assert.equal(herfindahlIndex([1, 1, 1, 1]), 2500);
  assert.ok(Math.abs(herfindahlIndex([5, 5, 5, 5, 5]) - 2000) < 1e-9);
});

test("hhi: unequal split", () => {
  assert.ok(Math.abs(herfindahlIndex([80, 20]) - 6800) < 1e-9);
});
