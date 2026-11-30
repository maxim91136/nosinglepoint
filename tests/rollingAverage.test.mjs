import { test } from "node:test";
import assert from "node:assert/strict";
import { computeRollingAverages } from "../src/pipeline/rollingAverage.ts";

test("rolling average: built from the committed snapshots", () => {
  const scores = computeRollingAverages();
  assert.ok(scores.window_days >= 1 && scores.window_days <= 7);
  for (const key of ["bitcoin", "tor"]) {
    const n = scores[key];
    assert.equal(n.days_averaged, scores.window_days);
    assert.ok(n.avg_nakamoto_network >= 0);
    assert.ok(n.avg_nakamoto_infra >= 1);
    assert.ok(n.avg_hhi_infra > 0 && n.avg_hhi_infra <= 10000);
  }
  assert.ok(!Number.isNaN(Date.parse(scores.as_of)));
});
