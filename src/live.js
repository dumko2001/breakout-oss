import { COLLECTOR_STATUS } from "./config.js";
import { collectGithub, enrichGithubRepo, hydrateGithubRepo } from "./collectors/github.js";
import { collectHn } from "./collectors/hn.js";
import { disabledCollector } from "./collectors/disabled.js";
import { prefilterBatch } from "./prefilter.js";
import { renderFirstAnswer, renderRanked } from "./report.js";
import { scoreBatch } from "./scoring.js";
import { enrichWithHistory, mergeCollectedRepos, writeSnapshot } from "./snapshots.js";

const disabledCollectors = [
  disabledCollector("reddit", COLLECTOR_STATUS.reddit.notes),
  disabledCollector("producthunt", COLLECTOR_STATUS.producthunt.notes),
  disabledCollector("x", COLLECTOR_STATUS.x.notes),
];

export const collectLive = async () => {
  const results = [];
  const failures = [];

  for (const fn of [collectGithub, collectHn, ...disabledCollectors]) {
    try {
      results.push(await fn());
    } catch (error) {
      failures.push({
        collector: fn.name || "unknown",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const merged = mergeCollectedRepos(results.filter((result) => result.status === "ok"));
  const hydrated = [];

  for (const repo of merged) {
    if (repo.stars === undefined || repo.createdDaysAgo === undefined || repo.pushedDaysAgo === undefined) {
      try {
        hydrated.push(await hydrateGithubRepo(repo));
      } catch {
        hydrated.push(repo);
      }
    } else {
      hydrated.push(repo);
    }
  }

  const deepBudget = hydrated
    .filter((repo) => (repo.hnMentions ?? 0) > 0)
    .concat(hydrated.sort((left, right) => (right.stars ?? 0) - (left.stars ?? 0)).slice(0, 6));
  const deepTargets = [...new Set(deepBudget.map((repo) => repo.repo))];
  const enriched = [];

  for (const repo of hydrated) {
    if (deepTargets.includes(repo.repo)) {
      try {
        enriched.push(await enrichGithubRepo(repo));
      } catch {
        enriched.push(repo);
      }
    } else {
      enriched.push(repo);
    }
  }

  const snapshotDate = new Date().toISOString().slice(0, 10);
  const repos = await enrichWithHistory(enriched, snapshotDate);
  const payload = {
    snapshotDate,
    collectorResults: results,
    failures,
    repos,
  };

  const fileName = await writeSnapshot(payload);
  return {
    fileName,
    payload,
  };
};

export const rankSnapshot = (snapshot, window = "today") => {
  const { kept, dropped } = prefilterBatch(snapshot.repos);
  const scored = scoreBatch(kept, window);
  const metadata = {
    window,
    snapshotDate: snapshot.snapshotDate,
    sources: snapshot.collectorResults
      .filter((result) => result.status === "ok")
      .map((result) => result.collector),
  };

  return {
    kept,
    dropped,
    scored,
    metadata,
    text: renderRanked(scored, metadata),
    firstAnswerText: renderFirstAnswer(scored, dropped, metadata),
  };
};
