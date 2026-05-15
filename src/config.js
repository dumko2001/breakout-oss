export const DEFAULT_RANGE = {
  minStars: 20,
  maxStars: 15000,
  maxPushedDaysAgo: 21,
  minCreatedDaysAgo: 14,
  maxCreatedDaysAgo: 365 * 5,
  crowdSoftCapStars: 10000,
};

export const DEFAULT_WEIGHTS = {
  size: 0.2,
  freshness: 0.24,
  surface: 0.28,
  growth: 0.18,
  health: 0.1,
};

export const DEFAULT_OUTPUT_LIMITS = {
  actNow: 3,
  watch: 4,
};

export const SNAPSHOT_DIR = "data/snapshots";

export const GITHUB_SEARCH_QUERIES = [
  {
    label: "agents",
    query:
      "agent in:name,description,readme stars:20..15000 archived:false fork:false",
  },
  {
    label: "mcp",
    query:
      "mcp in:name,description,readme stars:20..15000 archived:false fork:false",
  },
  {
    label: "llm",
    query:
      "llm in:name,description,readme stars:20..15000 archived:false fork:false",
  },
  {
    label: "browser",
    query:
      "\"browser automation\" in:description,readme stars:20..15000 archived:false fork:false",
  },
];

export const WINDOWS = ["today", "week", "month"];

export const COLLECTOR_STATUS = {
  github: {
    mode: "live-public-api",
    notes: "Uses GitHub REST API. Public requests work without auth, but are rate-limited.",
  },
  hn: {
    mode: "live-public-api",
    notes: "Uses the official Hacker News Firebase API.",
  },
  reddit: {
    mode: "disabled-needs-oauth",
    notes: "Reddit Data API requires OAuth and descriptive User-Agent.",
  },
  producthunt: {
    mode: "disabled-needs-token",
    notes: "Product Hunt GraphQL API requires an access token or developer token.",
  },
  x: {
    mode: "disabled-needs-api-access",
    notes: "X API requires authenticated developer access. robots.txt blocks generic bots.",
  },
};
