import { resolve } from "node:path";

import { SNAPSHOT_DIR } from "./config.js";
import { listSnapshotFiles, loadJson, writeJson } from "./io.js";

const snapshotNameFor = (date = new Date()) => `${date.toISOString().slice(0, 10)}.json`;

const byRepo = (repos) => new Map(repos.map((repo) => [repo.repo, repo]));

const safeDelta = (latest, previous) => {
  if (!previous || typeof latest !== "number" || typeof previous !== "number") {
    return 0;
  }
  return Math.max(0, latest - previous);
};

export const mergeCollectedRepos = (results) => {
  const merged = new Map();

  for (const result of results) {
    for (const repo of result.repos) {
      const existing = merged.get(repo.repo) ?? {
        repo: repo.repo,
        surfaces: [],
        surfaceCount: 0,
        githubQueryLabels: [],
        githubSearchHits: 0,
        hnMentions: 0,
        hnPoints: 0,
      };

      const next = {
        ...existing,
        ...repo,
        description: repo.description ?? existing.description,
        htmlUrl: repo.htmlUrl ?? existing.htmlUrl,
        stars: repo.stars ?? existing.stars,
        forks: repo.forks ?? existing.forks,
        language: repo.language ?? existing.language,
        public: repo.public ?? existing.public,
        isFork: repo.isFork ?? existing.isFork,
        isArchived: repo.isArchived ?? existing.isArchived,
        isTemplate: repo.isTemplate ?? existing.isTemplate,
        createdAt: repo.createdAt ?? existing.createdAt,
        pushedAt: repo.pushedAt ?? existing.pushedAt,
        createdDaysAgo: repo.createdDaysAgo ?? existing.createdDaysAgo,
        pushedDaysAgo: repo.pushedDaysAgo ?? existing.pushedDaysAgo,
        hnMentions: (existing.hnMentions ?? 0) + (repo.hnMentions ?? 0),
        hnPoints: Math.max(existing.hnPoints ?? 0, repo.hnPoints ?? 0),
        githubSearchHits: (existing.githubSearchHits ?? 0) + (repo.githubSearchHits ?? 0),
        githubQueryLabels: [...new Set([...(existing.githubQueryLabels ?? []), ...(repo.githubQueryLabels ?? [])])],
        surfaces: [...new Set([...(existing.surfaces ?? []), ...(repo.surfaces ?? [])])],
      };

      next.surfaceCount = next.surfaces.length;
      merged.set(repo.repo, next);
    }
  }

  return [...merged.values()];
};

export const writeSnapshot = async (payload, date = new Date()) => {
  const name = snapshotNameFor(date);
  await writeJson(resolve(SNAPSHOT_DIR, name), payload);
  return name;
};

export const loadSnapshotHistory = async () => {
  const files = await listSnapshotFiles();
  const snapshots = [];
  for (const file of files) {
    snapshots.push(await loadJson(resolve(SNAPSHOT_DIR, file)));
  }
  return snapshots;
};

const findSnapshotBefore = (snapshots, currentDate, minDays) => {
  const current = new Date(currentDate).getTime();
  const target = current - minDays * 86400000;
  const prior = snapshots
    .filter((snapshot) => snapshot.snapshotDate && new Date(snapshot.snapshotDate).getTime() <= target)
    .sort((a, b) => new Date(a.snapshotDate).getTime() - new Date(b.snapshotDate).getTime());
  return prior.at(-1) ?? null;
};

export const enrichWithHistory = async (repos, snapshotDate) => {
  const snapshots = await loadSnapshotHistory();
  const previous7d = findSnapshotBefore(snapshots, snapshotDate, 7);
  const previous30d = findSnapshotBefore(snapshots, snapshotDate, 30);
  const previous1d = findSnapshotBefore(snapshots, snapshotDate, 1);

  const map7d = byRepo(previous7d?.repos ?? []);
  const map30d = byRepo(previous30d?.repos ?? []);
  const map1d = byRepo(previous1d?.repos ?? []);

  return repos.map((repo) => {
    const prev7d = map7d.get(repo.repo);
    const prev30d = map30d.get(repo.repo);
    const prev1d = map1d.get(repo.repo);
    const starDelta7d = safeDelta(repo.stars, prev7d?.stars);
    const starDelta30d = safeDelta(repo.stars, prev30d?.stars);
    const starDelta1d = safeDelta(repo.stars, prev1d?.stars);
    const prior7d = prev30d ? safeDelta(prev7d?.stars, prev30d?.stars) : 0;

    return {
      ...repo,
      starDelta1d,
      starDelta7d,
      starDelta30d,
      starAcceleration: prior7d > 0 ? starDelta7d / prior7d : 0,
    };
  });
};
