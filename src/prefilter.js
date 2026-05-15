import { DEFAULT_RANGE } from "./config.js";

export const prefilterRepo = (repo, range = DEFAULT_RANGE) => {
  const reasons = [];

  if (repo.public === false) {
    reasons.push("not public");
  }
  if (repo.isFork) {
    reasons.push("is fork");
  }
  if (repo.isArchived) {
    reasons.push("is archived");
  }
  if (repo.isTemplate) {
    reasons.push("is template");
  }

  if (typeof repo.stars === "number") {
    if (repo.stars < range.minStars) {
      reasons.push(`stars below floor (${range.minStars})`);
    }
    if (repo.stars > range.maxStars) {
      reasons.push(`stars above cap (${range.maxStars})`);
    }
  } else {
    reasons.push("missing star count");
  }

  if (typeof repo.pushedDaysAgo === "number" && repo.pushedDaysAgo > range.maxPushedDaysAgo) {
    reasons.push(`stale push window (${repo.pushedDaysAgo}d > ${range.maxPushedDaysAgo}d)`);
  }

  if (typeof repo.createdDaysAgo === "number") {
    if (repo.createdDaysAgo < range.minCreatedDaysAgo) {
      reasons.push(`too new (${repo.createdDaysAgo}d < ${range.minCreatedDaysAgo}d)`);
    }
    if (repo.createdDaysAgo > range.maxCreatedDaysAgo) {
      reasons.push(`too old (${repo.createdDaysAgo}d > ${range.maxCreatedDaysAgo}d)`);
    }
  }

  if (repo.docsOnly) {
    reasons.push("docs-only repo");
  }

  return {
    keep: reasons.length === 0,
    reasons,
  };
};

export const prefilterBatch = (repos, range = DEFAULT_RANGE) => {
  const kept = [];
  const dropped = [];

  for (const repo of repos) {
    const result = prefilterRepo(repo, range);
    if (result.keep) {
      kept.push(repo);
    } else {
      dropped.push({
        repo: repo.repo,
        reasons: result.reasons,
      });
    }
  }

  return { kept, dropped };
};
