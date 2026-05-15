import { GITHUB_SEARCH_QUERIES } from "../config.js";
import { fetchJson } from "../http.js";

const githubHeaders = () => {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "breakout-oss/0.0.1",
  };

  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
};

const daysAgo = (isoDate, now = new Date()) => {
  if (!isoDate) {
    return undefined;
  }
  return Math.max(0, Math.round((now.getTime() - new Date(isoDate).getTime()) / 86400000));
};

const normalizeSearchItem = (item, label, now = new Date()) => ({
  repo: item.full_name,
  htmlUrl: item.html_url,
  description: item.description,
  stars: item.stargazers_count,
  forks: item.forks_count,
  language: item.language,
  public: item.private === false,
  isFork: item.fork,
  isArchived: item.archived,
  isTemplate: item.is_template,
  createdAt: item.created_at,
  pushedAt: item.pushed_at,
  updatedAt: item.updated_at,
  createdDaysAgo: daysAgo(item.created_at, now),
  pushedDaysAgo: daysAgo(item.pushed_at, now),
  surfaceCount: 1,
  surfaces: ["github-search"],
  githubQueryLabels: [label],
  githubSearchHits: 1,
  hnMentions: 0,
  hnPoints: 0,
  category: label,
});

export const collectGithub = async () => {
  const now = new Date();
  const recentDate = new Date(now.getTime() - 21 * 86400000).toISOString().slice(0, 10);
  const createdCutoff = new Date(now.getTime() - 365 * 86400000).toISOString().slice(0, 10);
  const createdFloor = new Date(now.getTime() - 14 * 86400000).toISOString().slice(0, 10);
  const repos = [];
  const queries = [];

  for (const item of GITHUB_SEARCH_QUERIES) {
    const q = `${item.query} pushed:>=${recentDate} created:${createdCutoff}..${createdFloor}`;
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=updated&order=desc&per_page=12`;
    const result = await fetchJson(url, { headers: githubHeaders() });
    const normalized = result.json.items.map((repo) => normalizeSearchItem(repo, item.label, now));
    repos.push(...normalized);
    queries.push({
      label: item.label,
      totalCount: result.json.total_count,
      returned: normalized.length,
    });
  }

  return {
    collector: "github",
    status: "ok",
    repos,
    meta: {
      queries,
      auth: process.env.GITHUB_TOKEN || process.env.GH_TOKEN ? "token" : "public",
    },
  };
};

export const enrichGithubRepo = async (repo) => {
  const headers = githubHeaders();
  const base = `https://api.github.com/repos/${repo.repo}`;
  const now = new Date();
  const since30d = new Date(now.getTime() - 30 * 86400000).toISOString();
  const since90d = new Date(now.getTime() - 90 * 86400000).toISOString();

  const [repoResult, contributorsResult, pullsResult, releasesResult, commitsResult] = await Promise.all([
    fetchJson(base, { headers }),
    fetchJson(`${base}/contributors?per_page=100&anon=1`, { headers }),
    fetchJson(`${base}/pulls?state=closed&sort=updated&direction=desc&per_page=40`, { headers }),
    fetchJson(`${base}/releases?per_page=20`, { headers }),
    fetchJson(`${base}/commits?since=${encodeURIComponent(since30d)}&per_page=100`, { headers }),
  ]);

  const mergedPrs30d = pullsResult.json.filter(
    (pull) => pull.merged_at && new Date(pull.merged_at).getTime() >= new Date(since30d).getTime(),
  ).length;
  const releases90d = releasesResult.json.filter(
    (release) =>
      release.published_at && new Date(release.published_at).getTime() >= new Date(since90d).getTime(),
  ).length;

  return {
    ...repo,
    stars: repoResult.json.stargazers_count,
    forks: repoResult.json.forks_count,
    contributors30d: contributorsResult.json.length,
    mergedPrs30d,
    releases90d,
    commits30d: commitsResult.json.length,
    openIssuesCount: repoResult.json.open_issues_count,
    language: repoResult.json.language ?? repo.language,
  };
};

export const hydrateGithubRepo = async (repo) => {
  const headers = githubHeaders();
  const base = `https://api.github.com/repos/${repo.repo}`;
  const repoResult = await fetchJson(base, { headers });
  const now = new Date();

  return {
    ...repo,
    stars: repoResult.json.stargazers_count,
    forks: repoResult.json.forks_count,
    language: repoResult.json.language ?? repo.language,
    public: repoResult.json.private === false,
    isFork: repoResult.json.fork,
    isArchived: repoResult.json.archived,
    isTemplate: repoResult.json.is_template,
    createdAt: repoResult.json.created_at,
    pushedAt: repoResult.json.pushed_at,
    createdDaysAgo: daysAgo(repoResult.json.created_at, now),
    pushedDaysAgo: daysAgo(repoResult.json.pushed_at, now),
  };
};
