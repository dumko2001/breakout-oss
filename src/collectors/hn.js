import { fetchJson } from "../http.js";

const GITHUB_REPO_URL = /^https:\/\/github\.com\/([^/]+\/[^/#?]+)(?:[/?#].*)?$/i;

export const collectHn = async () => {
  const topstories = await fetchJson("https://hacker-news.firebaseio.com/v0/topstories.json");
  const ids = topstories.json.slice(0, 30);
  const items = await Promise.all(
    ids.map(async (id) => {
      const result = await fetchJson(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
      return result.json;
    }),
  );

  const repos = [];
  for (const item of items) {
    const url = item?.url;
    const match = typeof url === "string" ? url.match(GITHUB_REPO_URL) : null;
    if (!match) {
      continue;
    }

    repos.push({
      repo: match[1],
      htmlUrl: `https://github.com/${match[1]}`,
      public: true,
      hnMentions: 1,
      hnPoints: item.score ?? 0,
      hnComments: item.descendants ?? 0,
      surfaceCount: 1,
      surfaces: ["hn-topstories"],
    });
  }

  return {
    collector: "hn",
    status: "ok",
    repos,
    meta: {
      scannedStories: ids.length,
      matchedRepos: repos.length,
    },
  };
};
