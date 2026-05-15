import test from "node:test";
import assert from "node:assert/strict";

import { summarizeOutcomes } from "../src/feedback.js";

test("feedback summary focuses on repo outcomes, not our contribution attempts", () => {
  const summary = summarizeOutcomes([
    {
      repo: "a/one",
      keptCompounding: true,
      hypeOnly: false,
      maintainerActive: true,
      mergedPrsRecently: true,
      overcrowded: false,
      stale: false,
    },
    {
      repo: "a/two",
      keptCompounding: false,
      hypeOnly: true,
      maintainerActive: false,
      mergedPrsRecently: false,
      overcrowded: true,
      stale: true,
    },
  ]);

  assert.equal(summary.total, 2);
  assert.equal(summary.keptCompounding, 1);
  assert.equal(summary.hypeOnly, 1);
  assert.equal(summary.overcrowded, 1);
  assert.equal(summary.stale, 1);
  assert.ok(summary.lessons.length >= 2);
});
