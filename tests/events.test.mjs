import { test } from "node:test";
import assert from "node:assert/strict";
import { detectEvents } from "../web/scripts/events.mjs";

const day = (date, b = {}, t = {}) => ({
  date,
  bitcoin: { count: 20000, nn: 3, ni: 35, hhi: 160, top: "Hetzner", topShare: 9.5, ...b },
  tor: { count: 9900, nn: 70, ni: 13, hhi: 330, top: "AS1", topShare: 12, ...t },
});

test("events: quiet days produce nothing", () => {
  assert.deepEqual(detectEvents([day("2026-01-01"), day("2026-01-02")]), []);
});

test("events: mining pool Nakamoto drop is reported as worse", () => {
  const [e] = detectEvents([day("2026-01-01"), day("2026-01-02", { nn: 2 })]);
  assert.equal(e.kind, "nakamoto-network");
  assert.equal(e.tone, "worse");
  assert.match(e.title, /only 2 pools/);
});

test("events: hosting Nakamoto wobble of 1 is ignored, jump of 2 is reported", () => {
  assert.equal(detectEvents([day("2026-01-01"), day("2026-01-02", { ni: 36 })]).length, 0);
  const [e] = detectEvents([day("2026-01-01"), day("2026-01-02", { ni: 37 })]);
  assert.equal(e.kind, "nakamoto-infra");
  assert.equal(e.tone, "better");
});

test("events: stale day gives one note and compares the next fresh day with the last fresh one", () => {
  const ev = detectEvents([
    day("2026-01-01"),
    day("2026-01-02", { stale: true, ni: 10 }),
    day("2026-01-03", { stale: true, ni: 10 }),
    day("2026-01-04", { ni: 35 }),
  ]);
  assert.equal(ev.filter((e) => e.kind === "stale").length, 1);
  assert.equal(ev.filter((e) => e.kind === "nakamoto-infra").length, 0);
});

test("events: big count change and new top host are notes, newest first", () => {
  const ev = detectEvents([
    day("2026-01-01"),
    day("2026-01-02", { count: 17000 }),
    day("2026-01-03", { count: 17000, top: "Linode" }),
  ]);
  assert.deepEqual(ev.map((e) => e.kind), ["top-host", "count"]);
  assert.match(ev[1].title, /down 15%/);
});

test("events: Tor relay families only reported at a new 30-day extreme", () => {
  const days = Array.from({ length: 31 }, (_, i) => day(`2026-01-${String(i + 1).padStart(2, "0")}`, {}, { nn: 70 + (i % 3) }));
  days.push(day("2026-02-01", {}, { nn: 60 }));
  const ev = detectEvents(days);
  assert.equal(ev.length, 1);
  assert.equal(ev[0].tone, "worse");
});

test("events: country Nakamoto change is reported", () => {
  const ev = detectEvents([day("2026-01-01", { nc: 3 }), day("2026-01-02", { nc: 2 })]);
  assert.equal(ev.length, 1);
  assert.equal(ev[0].kind, "nakamoto-country");
  assert.equal(ev[0].tone, "worse");
  assert.match(ev[0].title, /2 countries now host/);
});

test("events: every event carries a German title", () => {
  const events = detectEvents([
    day("2026-01-01"),
    day("2026-01-02", { nn: 2, ni: 40, count: 30000, top: "OVH" }),
    day("2026-01-03", { stale: true }),
  ]);
  assert.ok(events.length >= 3);
  for (const e of events) assert.ok(e.titleDe && e.titleDe !== e.title, e.kind);
  assert.match(events.find((e) => e.kind === "nakamoto-network" && e.tone === "worse").titleDe, /Nur noch 2 Pools/);
});
