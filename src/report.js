import { DEFAULT_OUTPUT_LIMITS } from "./config.js";

export const groupByBucket = (scored) => {
  const grouped = {
    "act-now": [],
    watch: [],
    "not-now": [],
  };

  for (const item of scored) {
    grouped[item.bucket].push(item);
  }

  return grouped;
};

export const renderPrefilter = ({ kept, dropped }) => {
  const lines = [];
  lines.push(`kept: ${kept.length}`);
  lines.push(`dropped: ${dropped.length}`);

  if (dropped.length > 0) {
    lines.push("");
    lines.push("dropped repos:");
    for (const item of dropped) {
      lines.push(`- ${item.repo}: ${item.reasons.join(", ")}`);
    }
  }

  return lines.join("\n");
};

const renderBucket = (title, items, limit) => {
  const lines = [title];
  for (const item of items.slice(0, limit)) {
    lines.push(
      `- ${item.repo} | score ${item.score} | stars ${item.data.stars} | ${item.reasons.join("; ")}`,
    );
  }
  if (items.length === 0) {
    lines.push("- none");
  }
  return lines.join("\n");
};

export const renderRanked = (scored, metadata = {}) => {
  const grouped = groupByBucket(scored);
  const header = [];
  if (metadata.window) {
    header.push(`window: ${metadata.window}`);
  }
  if (metadata.snapshotDate) {
    header.push(`snapshot: ${metadata.snapshotDate}`);
  }
  if (metadata.sources) {
    header.push(`sources: ${metadata.sources.join(", ")}`);
  }

  return [
    ...(header.length > 0 ? [header.join(" | "), ""] : []),
    renderBucket("act now", grouped["act-now"], DEFAULT_OUTPUT_LIMITS.actNow),
    "",
    renderBucket("watch", grouped.watch, DEFAULT_OUTPUT_LIMITS.watch),
    "",
    renderBucket("not now", grouped["not-now"], grouped["not-now"].length),
  ].join("\n");
};

export const renderFirstAnswer = (scored, dropped, metadata = {}) => {
  const lines = [];
  lines.push(`first answer${metadata.window ? ` (${metadata.window})` : ""}`);
  if (metadata.snapshotDate) {
    lines.push(`as of ${metadata.snapshotDate}`);
  }
  lines.push("");
  lines.push(renderRanked(scored, metadata));
  lines.push("");
  lines.push(`dropped early: ${dropped.length}`);
  return lines.join("\n");
};
