import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { writeJson } from "../src/io.js";

const execFileAsync = promisify(execFile);

test("rank-latest uses the newest snapshot", async () => {
  await writeJson("data/snapshots/2026-05-14.json", {
    snapshotDate: "2026-05-14",
    collectorResults: [{ collector: "github", status: "ok" }],
    failures: [],
    repos: [
      {
        repo: "a/older",
        stars: 500,
        pushedDaysAgo: 1,
        public: true,
        surfaceCount: 1,
        surfaces: ["github-search"],
      },
    ],
  });
  await writeJson("data/snapshots/2026-05-15.json", {
    snapshotDate: "2026-05-15",
    collectorResults: [{ collector: "github", status: "ok" }],
    failures: [],
    repos: [
      {
        repo: "a/newer",
        stars: 700,
        pushedDaysAgo: 0,
        public: true,
        surfaceCount: 1,
        surfaces: ["github-search"],
      },
    ],
  });

  const { stdout } = await execFileAsync(process.execPath, ["src/cli.js", "rank-latest", "today"], {
    cwd: process.cwd(),
  });

  assert.match(stdout, /a\/newer/);
});
