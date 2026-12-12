import crypto from "node:crypto";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { LIMITS } from "@docchat/shared";
import { config } from "../config.js";
import { withTx } from "../db/tx.js";
import { badRequest, forbidden, notFound, payloadTooLarge, serviceUnavailable } from "../lib/errors.js";
import { sanitizeFileName } from "../lib/filename.js";
import { logger } from "../lib/logger.js";
import { moveIntoQuarantine, removeFile } from "../storage/localDisk.js";
import { quarantinePath } from "../storage/paths.js";
import { detectFileType } from "./detectType.js";

const MB = 1024 * 1024;

export type IntakeTarget = { kind: "new" } | { kind: "version"; documentId: string };

export interface IntakeInput {
  userId: string;
  reservationId: string;
  tmpPath: string;
  originalName: string;
  claimedMime?: string;
  target: IntakeTarget;
}

export interface IntakeResult {
  documentId: string;
  versionId: string;
  versionNumber: number;
  runId: string | null;
  duplicate: boolean;
}

async function sha256File(filePath: string): Promise<string> {
  const hash = crypto.createHash("sha256");
  for await (const chunk of createReadStream(filePath)) hash.update(chunk as Buffer);
  return hash.digest("hex");
}

export async function intakeFile(input: IntakeInput): Promise<IntakeResult> {
  const { userId, reservationId, tmpPath, originalName, claimedMime, target } = input;

  const { size } = await stat(tmpPath);
  if (size === 0) throw badRequest("The file is empty.");
  if (size > LIMITS.maxUploadBytes) {
    throw payloadTooLarge(`File is too large. Maximum size is ${LIMITS.maxUploadBytes / MB} MB.`);
  }

  const fileType = await detectFileType(tmpPath, originalName);
  const sha256 = await sha256File(tmpPath);
  const name = sanitizeFileName(originalName);

  const newDocumentId = crypto.randomUUID();
  const versionId = crypto.randomUUID();
  const quarantineFile = quarantinePath(userId, versionId, fileType);

  await moveIntoQuarantine(tmpPath, quarantineFile);

  try {
    const result = await withTx(async (c): Promise<IntakeResult> => {
      // Lock order: user advisory lock first, then documents, versions, runs
      await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [userId]);
      await c.query("DELETE FROM upload_reservations WHERE id = $1 AND user_id = $2", [reservationId, userId]);

      const usage = await c.query(
        `SELECT COALESCE(sum(size_bytes), 0)::bigint AS bytes
           FROM document_versions WHERE user_id = $1 AND storage_state <> 'removed'`,
        [userId]
      );
      if (Number(usage.rows[0].bytes) + size > config.USER_QUOTA_MB * MB) {
        throw forbidden("Storage quota reached. Delete documents to free space.", "QUOTA_EXCEEDED");
      }

      let documentId: string;
      let versionNumber: number;

      if (target.kind === "new") {
        const count = await c.query(
          `SELECT count(*)::int AS n FROM documents WHERE user_id = $1 AND status = 'active'`,
          [userId]
        );
        if (count.rows[0].n >= config.USER_MAX_DOCUMENTS) {
          throw forbidden(
            `Document limit reached (${config.USER_MAX_DOCUMENTS}). Delete some to upload more.`,
            "DOCUMENT_LIMIT"
          );
        }
        documentId = newDocumentId;
        versionNumber = 1;
        await c.query(`INSERT INTO documents (id, user_id, title) VALUES ($1, $2, $3)`, [documentId, userId, name]);
      } else {
        documentId = target.documentId;
        // Row lock serializes concurrent version uploads, so version numbers never collide
        const doc = await c.query(`SELECT status FROM documents WHERE id = $1 AND user_id = $2 FOR UPDATE`, [
          documentId,
          userId,
        ]);
        if (doc.rowCount === 0 || doc.rows[0].status !== "active") throw notFound();

        const latest = await c.query(
          `SELECT id, version_number, sha256 FROM document_versions
            WHERE document_id = $1 ORDER BY version_number DESC LIMIT 1`,
          [documentId]
        );
        const last = latest.rows[0];
        if (last && last.sha256 === sha256) {
          return {
            documentId,
            versionId: last.id as string,
            versionNumber: last.version_number as number,
            runId: null,
            duplicate: true,
          };
        }
        versionNumber = ((last?.version_number as number | undefined) ?? 0) + 1;
        await c.query(`UPDATE documents SET updated_at = now() WHERE id = $1`, [documentId]);
      }

      // next_run_seq = 2 because the initial run below uses run_seq 1
      await c.query(
        `INSERT INTO document_versions
           (id, document_id, user_id, version_number, next_run_seq, original_filename,
            detected_type, claimed_mime, size_bytes, sha256, storage_state)
         VALUES ($1, $2, $3, $4, 2, $5, $6, $7, $8, $9, 'quarantine')`,
        [versionId, documentId, userId, versionNumber, name, fileType, claimedMime?.slice(0, 255) ?? null, size, sha256]
      );

      // The run row IS the job (outbox). The dispatcher in Step 5 delivers it to the queue.
      const run = await c.query(
        `INSERT INTO ingestion_runs
           (version_id, document_id, user_id, run_seq, kind, embedding_model_id, status)
         SELECT $1, $2, $3, 1, 'initial', id, 'queued'
           FROM embedding_models WHERE status = 'active'
         RETURNING id`,
        [versionId, documentId, userId]
      );
      if (run.rowCount === 0) throw serviceUnavailable("No embedding model is configured.");

      return { documentId, versionId, versionNumber, runId: run.rows[0].id as string, duplicate: false };
    });

    if (result.duplicate) await removeFile(quarantineFile);
    logger.info(
      { userId, documentId: result.documentId, versionId: result.versionId, fileType, size, duplicate: result.duplicate },
      "upload accepted"
    );
    return result;
  } catch (err) {
    await removeFile(quarantineFile); // no orphan file when the transaction fails
    throw err;
  }
}