import test from "node:test";
import assert from "node:assert/strict";

import { scoreBatch } from "../src/scoring.js";

test("scoring prefers early active repos over giant crowded ones", () => {
  const scored = scoreBatch([
    {
      repo: "good/early",
      stars: 1200,
      pushedDaysAgo: 0,
      surfaceCount: 2,
      contributors30d: 8,
      commits30d: 32,
      mergedPrs30d: 14,
      releases90d: 2,
    },
    {
      repo: "huge/crowded",
      stars: 90000,
      pushedDaysAgo: 0,
      surfaceCount: 2,
      contributors30d: 50,
      commits30d: 120,
      mergedPrs30d: 40,
      releases90d: 4,
    },
  ]);

  assert.equal(scored[0].repo, "good/early");
  assert.equal(scored[0].bucket, "act-now");
  assert.equal(scored[1].bucket, "watch");
});
