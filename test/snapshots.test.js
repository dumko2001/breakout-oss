import test from "node:test";
import assert from "node:assert/strict";

import { enrichWithHistory, mergeCollectedRepos } from "../src/snapshots.js";
import { writeJson } from "../src/io.js";

test("mergeCollectedRepos dedupes repos across sources", () => {
  const merged = mergeCollectedRepos([
    {
      collector: "github",
      status: "ok",
      repos: [{ repo: "a/one", stars: 30, surfaces: ["github-search"], surfaceCount: 1 }],
    },
    {
      collector: "hn",
      status: "ok",
      repos: [{ repo: "a/one", hnMentions: 1, hnPoints: 50, surfaces: ["hn-topstories"], surfaceCount: 1 }],
    },
  ]);

  assert.equal(merged.length, 1);
  assert.equal(merged[0].surfaceCount, 2);
  assert.deepEqual(merged[0].surfaces.sort(), ["github-search", "hn-topstories"]);
});

test("history enrichment computes star deltas from older snapshots", async () => {
  await writeJson("data/snapshots/2026-05-08.json", {
    snapshotDate: "2026-05-08",
    repos: [{ repo: "a/one", stars: 10 }],
  });
  await writeJson("data/snapshots/2026-04-15.json", {
    snapshotDate: "2026-04-15",
    repos: [{ repo: "a/one", stars: 4 }],
  });

  const enriched = await enrichWithHistory([{ repo: "a/one", stars: 18 }], "2026-05-15");
  assert.equal(enriched[0].starDelta7d, 8);
  assert.equal(enriched[0].starDelta30d, 14);
});
