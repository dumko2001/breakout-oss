import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { SNAPSHOT_DIR } from "./config.js";

export const loadJson = async (path) => {
  const absolute = resolve(process.cwd(), path);
  const text = await readFile(absolute, "utf8");
  return JSON.parse(text);
};

export const writeJson = async (path, value) => {
  const absolute = resolve(process.cwd(), path);
  await mkdir(resolve(absolute, ".."), { recursive: true });
  await writeFile(absolute, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  return absolute;
};

export const ensureSnapshotDir = async () => {
  const absolute = resolve(process.cwd(), SNAPSHOT_DIR);
  await mkdir(absolute, { recursive: true });
  return absolute;
};

export const listSnapshotFiles = async () => {
  const dir = await ensureSnapshotDir();
  const names = await readdir(dir);
  return names.filter((name) => name.endsWith(".json")).sort();
};

export const loadLatestSnapshot = async () => {
  const names = await listSnapshotFiles();
  const latest = names.at(-1);
  if (!latest) {
    return null;
  }
  return loadJson(resolve(SNAPSHOT_DIR, latest));
};
