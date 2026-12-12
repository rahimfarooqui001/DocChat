import path from "node:path";
import { config } from "../config.js";

export const STORAGE_ROOT = path.resolve(config.UPLOAD_DIR);
export const TMP_DIR = path.join(STORAGE_ROOT, "tmp");
export const QUARANTINE_DIR = path.join(STORAGE_ROOT, "quarantine");
export const PERMANENT_DIR = path.join(STORAGE_ROOT, "permanent");

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EXT_RE = /^(pdf|txt|md|csv|docx|xlsx)$/;

function uuid(value: string): string {
  if (!UUID_RE.test(value)) throw new Error("Invalid id in storage path");
  return value.toLowerCase();
}

function ext(value: string): string {
  if (!EXT_RE.test(value)) throw new Error("Invalid extension in storage path");
  return value;
}

// Paths are built only from validated UUIDs and a fixed extension list,
// and are verified to stay inside the storage root.
function inside(p: string): string {
  const resolved = path.resolve(p);
  if (!resolved.startsWith(STORAGE_ROOT + path.sep)) throw new Error("Storage path escapes root");
  return resolved;
}

export function quarantinePath(userId: string, versionId: string, fileExt: string): string {
  return inside(path.join(QUARANTINE_DIR, uuid(userId), `${uuid(versionId)}.${ext(fileExt)}`));
}

export function permanentPath(userId: string, documentId: string, versionId: string, fileExt: string): string {
  return inside(
    path.join(PERMANENT_DIR, uuid(userId), uuid(documentId), `${uuid(versionId)}.${ext(fileExt)}`)
  );
}