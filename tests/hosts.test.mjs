import { test } from "node:test";
import assert from "node:assert/strict";
import { buildHosts } from "../web/scripts/hosts.mjs";

const info = (asn) => ({ name: `Host ${asn}`, country: "DE", category: "Cloud" });
const day = (date, b, t, stale = false) => ({ date, bitcoin: { dist: b, stale }, tor: { dist: t } });

test("hosts: ranked by combined share, with shares, ranks and outage effect", () => {
  const days = [day("2026-10-01", { A: 50, B: 30, C: 20 }, { A: 10, B: 60, C: 30 })];
  const [first, second] = buildHosts(days, info);
  assert.equal(first.asn, "B"); // 30% + 60%
  assert.equal(first.slug, "b");
  assert.equal(first.bitcoin.share, 30);
  assert.equal(first.bitcoin.rank, 2);
  assert.equal(first.tor.rank, 1);
  assert.equal(first.tor.before, 1); // 60% alone is more than half
  // Without B (60 of 100 relays gone) Tor is already past half.
  assert.equal(first.tor.moreToHalf, 0);
  // Without B, Bitcoin needs A (50) to pass 50 of 100 together with the 30 lost.
  assert.equal(first.bitcoin.moreToHalf, 1);
  assert.equal(second.asn, "A");
});

test("hosts: stale Bitcoin days give null shares and the last fresh day counts as today", () => {
  const days = [day("2026-10-01", { A: 1, B: 3 }, { A: 1 }), day("2026-10-02", { A: 9, B: 1 }, { A: 1 }, true)];
  const hosts = buildHosts(days, info);
  const a = hosts.find((h) => h.asn === "A");
  assert.equal(a.bitcoin.share, 25);
  assert.equal(a.bitcoin.asOf, "2026-10-01");
  assert.equal(a.series[1].bitcoin, null);
  assert.equal(a.series[1].tor, 100);
});

test("hosts: provider absent from one network has no rank there", () => {
  const days = [day("2026-10-01", { A: 5 }, { B: 5 })];
  const b = buildHosts(days, info).find((h) => h.asn === "B");
  assert.equal(b.bitcoin.rank, null);
  assert.equal(b.bitcoin.count, 0);
  assert.equal(buildHosts([], info).length, 0);
  assert.equal(buildHosts(days, info, 1).length, 1);
});
