import test from "node:test";
import assert from "node:assert/strict";

import { prefilterBatch, prefilterRepo } from "../src/prefilter.js";

test("prefilter drops repos that are already too crowded", () => {
  const result = prefilterRepo({
    repo: "big/repo",
    stars: 90000,
    pushedDaysAgo: 0,
    public: true,
  });

  assert.equal(result.keep, false);
  assert.match(result.reasons.join(" "), /above cap/);
});

test("prefilter keeps active repos inside the target range", () => {
  const batch = prefilterBatch([
    {
      repo: "small/live",
      stars: 800,
      pushedDaysAgo: 1,
      public: true,
    },
    {
      repo: "big/crowded",
      stars: 40000,
      pushedDaysAgo: 0,
      public: true,
    },
  ]);

  assert.equal(batch.kept.length, 1);
  assert.equal(batch.kept[0].repo, "small/live");
  assert.equal(batch.dropped.length, 1);
});
