// Parser for the mempool.space Lightning ISP ranking. Runs without network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseIspRanking } from "../src/pipeline/sources/lightning.js";

const sample = {
  clearnetCapacity: 900,
  torCapacity: 80,
  unknownCapacity: 20,
  ispRanking: [
    ["24940,212317", "Hetzner Online", 300, 10, 60] as [string, string, number, number, number],
    ["14618,16509", "Amazon.com", 500, 10, 30] as [string, string, number, number, number],
    ["16276", "OVH SAS", 100, 5, 10] as [string, string, number, number, number],
    ["", "broken row", 1, 1, 99] as [string, string, number, number, number],
  ],
};

test("lightning: rows keyed by first ASN, broken rows skipped", () => {
  const s = parseIspRanking(sample);
  assert.deepEqual(s.asn_distribution, { AS24940: 60, AS14618: 30, AS16276: 10 });
  assert.equal(s.asn_names.AS14618, "Amazon.com");
  assert.equal(s.node_count, 100);
  assert.deepEqual(s.asn_groups, { AS24940: ["AS24940", "AS212317"], AS14618: ["AS14618", "AS16509"] });
});

test("lightning: Nakamoto by nodes and by capacity, Tor capacity share", () => {
  const s = parseIspRanking(sample);
  assert.equal(s.nakamoto_infra, 1); // 60 of 100 nodes at one provider
  assert.equal(s.nakamoto_capacity, 1); // 500 of 900 capacity is already more than half
  assert.equal(s.tor_capacity_share, 8);
  assert.equal(s.hhi_infra, 4600);
  assert.equal(s.nakamoto_network, null);
});
