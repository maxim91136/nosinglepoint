import { test } from "node:test";
import assert from "node:assert/strict";
import { murmurhash3_32 } from "../src/pipeline/hash.ts";

// Reference values of MurmurHash3 x86 32-bit.
test("murmur3: known reference vectors", () => {
  assert.equal(murmurhash3_32("", 0), 0);
  assert.equal(murmurhash3_32("", 1), 0x514e28b7);
  assert.equal(murmurhash3_32("test", 0), 0xba6bd213);
  assert.equal(murmurhash3_32("Hello, world!", 0x9747b28c), 0x24884cba);
  assert.equal(
    murmurhash3_32("The quick brown fox jumps over the lazy dog", 0x9747b28c),
    0x2fa826cd,
  );
});

test("murmur3: all tail lengths (0-3 trailing bytes) are deterministic and in range", () => {
  for (const key of ["a", "ab", "abc", "abcd", "abcde", "AS13335"]) {
    const h = murmurhash3_32(key, 123);
    assert.equal(h, murmurhash3_32(key, 123));
    assert.ok(Number.isInteger(h) && h >= 0 && h <= 0xffffffff);
  }
});

test("murmur3: seed changes the result", () => {
  assert.notEqual(murmurhash3_32("AS24940", 1), murmurhash3_32("AS24940", 2));
});
