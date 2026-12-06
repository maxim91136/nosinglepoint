// Relay list parsing for the Nostr source. Runs without network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { relayHosts } from "../src/pipeline/sources/nostr.js";
import { buildNostrSnapshot } from "../src/pipeline/snapshot.js";

const ev = (d: string, n?: string, kind = 30166) => ({ kind, tags: [["d", d], ...(n ? [["n", n]] : [])] });

test("nostr: clearnet wss hosts, deduplicated and lowercased", () => {
  const hosts = relayHosts([
    ev("wss://Relay.Example.com/", "clearnet"),
    ev("wss://relay.example.com/inbox", "clearnet"),
    ev("wss://nos.lol"),
    ev("ws://plain.example.org"),
  ]);
  assert.deepEqual(hosts, ["nos.lol", "plain.example.org", "relay.example.com"]);
});

test("nostr: tor, i2p, private, broken and other kinds are left out", () => {
  const hosts = relayHosts([
    ev("wss://abc.onion", "tor"),
    ev("wss://xyz.onion"),
    ev("wss://foo.i2p"),
    ev("wss://192.168.1.5"),
    ev("wss://localhost:7777"),
    ev("not a url"),
    ev("https://web.example.com"),
    ev("wss://other.kind", undefined, 1),
    ev("wss://8.8.8.8"),
  ]);
  assert.deepEqual(hosts, ["8.8.8.8"]);
});

test("nostr: snapshot counts resolved relays per ASN", () => {
  const asnByIp = new Map([
    ["1.1.1.1", { asn: "AS13335", asName: "CLOUDFLARENET", cc: "US", resolvedAt: "" }],
    ["2.2.2.2", { asn: "AS13335", asName: "CLOUDFLARENET", cc: "US", resolvedAt: "" }],
    ["3.3.3.3", { asn: "AS24940", asName: "HETZNER", cc: "DE", resolvedAt: "" }],
  ]);
  const s = buildNostrSnapshot({ listed: 5, ips: ["1.1.1.1", "2.2.2.2", "3.3.3.3", "9.9.9.9"], monitors: 2 }, asnByIp);
  assert.deepEqual(s.asn_distribution, { AS13335: 2, AS24940: 1 });
  assert.equal(s.relay_count, 3);
  assert.equal(s.relays_listed, 5);
  assert.equal(s.nakamoto_infra, 1);
  assert.equal(s.metric_source, "NIP-66 monitors (2)");
});
