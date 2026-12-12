import { FAILURE_CODES, type FailureCode } from "@docchat/shared";
import type { DocumentRow } from "./documents.repository.js";

export type DocumentStatus = "processing" | "ready" | "failed";

export interface DocumentDto {
  id: string;
  title: string;
  status: DocumentStatus;
  updating: boolean;            // ready, but a newer version is processing
  activeVersion: number | null;
  latestVersion: number;
  sizeBytes: number;
  fileType: string;
  error: string | null;         // safe message, never internal detail
  canRetry: boolean;
  createdAt: string;
  updatedAt: string;
}

const LIVE = new Set(["queued", "running", "retrying"]);
const FAILED = new Set(["failed", "dead"]);

export function toDocumentDto(row: DocumentRow): DocumentDto {
  const runStatus = row.latest_run_status;
  const live = runStatus !== null && LIVE.has(runStatus);
  const failed = runStatus !== null && FAILED.has(runStatus);
  const hasActive = row.active_version_number !== null;
  const latestVersion = row.latest_version_number ?? 1;
  const latestIsNewer = hasActive && latestVersion > (row.active_version_number ?? 0);

  let status: DocumentStatus;
  if (hasActive) status = "ready";
  else if (live) status = "processing";
  else status = "failed";

  const code = row.latest_failure_code as FailureCode | null;
  const showError = failed && (!hasActive || latestIsNewer);
  const error = showError ? (code ? FAILURE_CODES[code].message : "Processing failed.") : null;

  return {
    id: row.id,
    title: row.title,
    status,
    updating: hasActive && latestIsNewer && live,
    activeVersion: row.active_version_number,
    latestVersion,
    sizeBytes: row.latest_size_bytes ?? 0,
    fileType: row.latest_file_type ?? "",
    error,
    canRetry: showError && code !== null && FAILURE_CODES[code].retryable,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}