import { DEFAULT_RANGE, DEFAULT_WEIGHTS } from "./config.js";
import { bucket, clamp, inverseScale, ratio, round, triangular, weightedAverage } from "./utils.js";

const scoreSize = (stars, range = DEFAULT_RANGE) => {
  return triangular(stars, range.minStars, 1200, range.maxStars);
};

const scoreFreshness = (pushedDaysAgo, range = DEFAULT_RANGE) => {
  return inverseScale(pushedDaysAgo, range.maxPushedDaysAgo);
};

const scoreSurface = (surfaceCount) => {
  return clamp(surfaceCount * 35);
};

const scoreGrowth = (repo, window = "today") => {
  if (window === "today") {
    return weightedAverage([
      [ratio(repo.hnPoints, 150), 2],
      [ratio(repo.hnMentions, 2), 2],
      [ratio(repo.surfaceCount ?? repo.surfaces?.length ?? 0, 3), 1],
    ]);
  }

  if (window === "week") {
    return weightedAverage([
      [ratio(repo.starDelta7d, 250), 3],
      [ratio(repo.starAcceleration, 2.5), 1],
      [ratio(repo.hnMentions, 2), 1],
    ]);
  }

  return weightedAverage([
    [ratio(repo.starDelta30d, 900), 3],
    [ratio(repo.starDelta7d, 250), 1],
    [ratio(repo.starAcceleration, 2.5), 1],
  ]);
};

const scoreHealth = (repo) => {
  return weightedAverage([
    [ratio(repo.contributors30d, 12), 2],
    [ratio(repo.commits30d, 60), 2],
    [ratio(repo.mergedPrs30d, 30), 1],
    [ratio(repo.releases90d, 4), 1],
  ]);
};

const penaltyFor = (repo, range = DEFAULT_RANGE) => {
  let penalty = 0;

  if (repo.stars > range.crowdSoftCapStars) {
    penalty += 10;
  }
  if (repo.singleCommitSpike) {
    penalty += 18;
  }
  if (repo.hypeOnlyRisk) {
    penalty += 14;
  }
  if (repo.ownerOutperformance !== undefined && repo.ownerOutperformance < 0) {
    penalty += 8;
  }

  return penalty;
};

export const scoreRepo = (repo, weights = DEFAULT_WEIGHTS, window = "today") => {
  const componentScores = {
    size: scoreSize(repo.stars),
    freshness: scoreFreshness(repo.pushedDaysAgo),
    surface: scoreSurface(repo.surfaceCount ?? repo.surfaces?.length ?? 0),
    growth: scoreGrowth(repo, window),
    health: scoreHealth(repo),
  };

  const raw =
    componentScores.size * weights.size +
    componentScores.freshness * weights.freshness +
    componentScores.surface * weights.surface +
    componentScores.growth * weights.growth +
    componentScores.health * weights.health;

  const penalty = penaltyFor(repo);
  const finalScore = round(clamp(raw - penalty));
  const reasons = [];

  if (componentScores.size >= 65) {
    reasons.push("still in a useful size band");
  } else if (repo.stars > DEFAULT_RANGE.maxStars) {
    reasons.push("already too crowded for this first-pass range");
  }

  if (componentScores.freshness >= 75) {
    reasons.push("repo is active right now");
  }
  if (componentScores.surface >= 70) {
    reasons.push("showing up on multiple surfaces");
  }
  if (componentScores.growth >= 60) {
    reasons.push("recent growth signal is strong");
  }
  if (componentScores.health >= 55) {
    reasons.push("repo activity looks real, not just stars");
  }
  if (penalty > 0) {
    reasons.push(`penalty applied (${penalty})`);
  }
  if (reasons.length === 0) {
    reasons.push("limited data, scored mostly on size and freshness");
  }

  return {
    repo: repo.repo,
    score: finalScore,
    bucket: bucket(finalScore),
    componentScores: Object.fromEntries(
      Object.entries(componentScores).map(([key, value]) => [key, round(value)]),
    ),
    penalty,
    reasons,
  };
};

export const scoreBatch = (repos, window = "today") =>
  repos
    .map((repo) => ({
      ...scoreRepo(repo, DEFAULT_WEIGHTS, window),
      data: repo,
    }))
    .sort((left, right) => right.score - left.score);
