import { chmod, mkdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { PERMANENT_DIR, QUARANTINE_DIR, TMP_DIR } from "./paths.js";

export async function ensureStorageDirs(): Promise<void> {
  for (const dir of [TMP_DIR, QUARANTINE_DIR, PERMANENT_DIR]) {
    await mkdir(dir, { recursive: true, mode: 0o750 });
  }
}

// tmp/ and quarantine/ live on the same volume, so this rename is atomic
export async function moveIntoQuarantine(from: string, to: string): Promise<void> {
  await mkdir(path.dirname(to), { recursive: true, mode: 0o750 });
  await rename(from, to);
  await chmod(to, 0o640);
}

export async function removeFile(filePath: string): Promise<void> {
  await rm(filePath, { force: true });
}