import { COLLECTOR_STATUS, WINDOWS } from "./config.js";
import { summarizeOutcomes } from "./feedback.js";
import { loadJson, loadLatestSnapshot } from "./io.js";
import { collectLive, rankSnapshot } from "./live.js";
import { prefilterBatch } from "./prefilter.js";
import { renderPrefilter, renderRanked } from "./report.js";
import { scoreBatch } from "./scoring.js";
import { TODO_TEXT } from "./todo.js";

const usage = `usage
  node src/cli.js prefilter <json>
  node src/cli.js rank <json>
  node src/cli.js collect <today|week|month>
  node src/cli.js rank-latest <today|week|month>
  node src/cli.js calibrate <json>
  node src/cli.js first-answer <today|week|month>
  node src/cli.js sources
  node src/cli.js todo
`;

const command = process.argv[2];
const inputPath = process.argv[3];

const windowArg = WINDOWS.includes(inputPath) ? inputPath : "today";

if (!command) {
  console.error(usage);
  process.exit(1);
}

if (command === "todo") {
  console.log(TODO_TEXT);
  process.exit(0);
}

if (command === "sources") {
  console.log(JSON.stringify(COLLECTOR_STATUS, null, 2));
  process.exit(0);
}

if (command === "collect") {
  const result = await collectLive();
  console.log(
    JSON.stringify(
      {
        snapshot: result.fileName,
        snapshotDate: result.payload.snapshotDate,
        repos: result.payload.repos.length,
        failures: result.payload.failures,
      },
      null,
      2,
    ),
  );
  process.exit(0);
}

if (command === "first-answer") {
  const result = await collectLive();
  const ranked = rankSnapshot(result.payload, windowArg);
  console.log(ranked.firstAnswerText);
  process.exit(0);
}

if (command === "rank-latest") {
  const snapshot = await loadLatestSnapshot();
  if (!snapshot) {
    console.error("no snapshot found; run collect first");
    process.exit(1);
  }
  console.log(rankSnapshot(snapshot, windowArg).text);
  process.exit(0);
}

if (!inputPath) {
  console.error(usage);
  process.exit(1);
}

if (command === "prefilter") {
  const repos = await loadJson(inputPath);
  console.log(renderPrefilter(prefilterBatch(repos)));
  process.exit(0);
}

if (command === "rank") {
  const repos = await loadJson(inputPath);
  const { kept } = prefilterBatch(repos);
  console.log(renderRanked(scoreBatch(kept, "today")));
  process.exit(0);
}

if (command === "calibrate") {
  const outcomes = await loadJson(inputPath);
  console.log(JSON.stringify(summarizeOutcomes(outcomes), null, 2));
  process.exit(0);
}

console.error(usage);
process.exit(1);
