import { test } from "node:test";
import assert from "node:assert/strict";
import { buildReports, monthLabel, MIN_DAYS } from "../web/scripts/reports.mjs";

const side = (o = {}) => ({ count: 100, nn: 3, ni: 10, hhi: 200, dist: { AS1: 60, AS2: 40 }, ...o });
const day = (date, b = {}, t = {}) => ({ date, bitcoin: side(b), tor: side(t) });
const month = (m, n, b = {}, t = {}) =>
  Array.from({ length: n }, (_, i) => day(`${m}-${String(i + 1).padStart(2, "0")}`, typeof b === "function" ? b(i) : b, t));
const name = (asn) => `Host ${asn}`;

test("reports: month label", () => {
  assert.equal(monthLabel("2026-11"), "November 2026");
});

test("reports: running month and short months get no report", () => {
  const days = [...month("2026-09", MIN_DAYS - 1), ...month("2026-10", 31), ...month("2026-11", 5)];
  const r = buildReports(days, name, [], "2026-11-05");
  assert.deepEqual(r.map((x) => x.month), ["2026-10"]);
  assert.equal(r[0].previous, null);
  assert.equal(r[0].bitcoin.metrics.ni.prevAvg, null);
});

test("reports: averages, ranges, comparison with previous month", () => {
  const days = [...month("2026-09", 30, { ni: 10 }), ...month("2026-10", 31, (i) => ({ ni: i < 15 ? 12 : 14 }))];
  const [oct, sep] = buildReports(days, name, [], "2026-11-01");
  assert.equal(sep.month, "2026-09");
  const ni = oct.bitcoin.metrics.ni;
  assert.equal(ni.min, 12);
  assert.equal(ni.max, 14);
  assert.equal(ni.avg, 13.0);
  assert.equal(ni.prevAvg, 10);
  assert.match(oct.summary[0], /up from 10 in September 2026/);
});

test("reports: stale Bitcoin days are left out of hosting numbers but counted", () => {
  const days = month("2026-10", 10, (i) => (i < 5 ? { ni: 20 } : { ni: 99, stale: true }));
  const [r] = buildReports(days, name, [], "2026-11-01");
  assert.equal(r.staleDays, 5);
  assert.equal(r.bitcoin.metrics.ni.avg, 20);
  assert.equal(r.bitcoin.series.ni.length, 5);
  assert.equal(r.bitcoin.series.nn.length, 10);
});

test("reports: top hosts with share change, events filtered to the month", () => {
  const days = [day("2026-10-01", { dist: { A: 50, B: 50 } }), ...month("2026-10", 9).slice(1), day("2026-10-31", { dist: { A: 75, B: 25 } })];
  const events = [{ date: "2026-10-03" }, { date: "2026-11-02" }];
  const [r] = buildReports(days, name, events, "2026-11-02");
  assert.deepEqual(r.bitcoin.topHosts[0], { asn: "A", name: "Host A", shareEnd: 75, shareStart: 50 });
  assert.equal(r.events.length, 1);
  assert.match(r.summary.at(-1), /Host A for Bitcoin \(75%\)/);
});
