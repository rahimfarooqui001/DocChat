import { statfs } from "node:fs/promises";
import { config } from "../config.js";
import { pool } from "../db/pool.js";
import { isTransientDbError, withTx } from "../db/tx.js";
import { AppError, forbidden, serviceUnavailable, tooManyRequests } from "../lib/errors.js";
import { logger } from "../lib/logger.js";
import { STORAGE_ROOT } from "../storage/paths.js";

const ADMISSION_LOCK = 7001; // one short global lock for all reservations
const RESERVATION_TTL_SECONDS = 300;
const MB = 1024 * 1024;

// Secondary guard only. It cannot be atomic, so the logical budget below is the real limit.
async function assertDiskHeadroom(bytes: number): Promise<void> {
  try {
    const s = await statfs(STORAGE_ROOT);
    const free = Number(s.bavail) * Number(s.bsize);
    if (free - bytes < config.MIN_FREE_DISK_MB * MB) {
      throw serviceUnavailable("Storage is temporarily full. Please try again later.");
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.warn({ err }, "statfs unavailable, relying on the logical storage budget");
  }
}

export async function reserveUpload(userId: string, bytes: number): Promise<string> {
  await assertDiskHeadroom(bytes);

  try {
    return await withTx(async (c) => {
      await c.query("SELECT pg_advisory_xact_lock($1)", [ADMISSION_LOCK]);
      await c.query("DELETE FROM upload_reservations WHERE expires_at < now()");

      const { rows } = await c.query(
        `SELECT
           (SELECT count(*) FROM upload_reservations)::int                                   AS global_count,
           (SELECT count(*) FROM upload_reservations WHERE user_id = $1)::int                AS user_count,
           (SELECT COALESCE(sum(bytes), 0) FROM upload_reservations)::bigint                 AS reserved,
           (SELECT COALESCE(sum(bytes), 0) FROM upload_reservations WHERE user_id = $1)::bigint AS user_reserved,
           (SELECT COALESCE(sum(size_bytes), 0) FROM document_versions
              WHERE storage_state <> 'removed')::bigint                                      AS committed,
           (SELECT COALESCE(sum(size_bytes), 0) FROM document_versions
              WHERE user_id = $1 AND storage_state <> 'removed')::bigint                     AS user_committed,
           (SELECT count(*) FROM ingestion_runs
              WHERE user_id = $1 AND status IN ('queued', 'running', 'retrying'))::int       AS live_runs`,
        [userId]
      );
      const r = rows[0];

      if (r.global_count >= config.GLOBAL_MAX_CONCURRENT_UPLOADS) {
        throw tooManyRequests("The server is busy. Please try again in a moment.");
      }
      if (r.user_count >= config.USER_MAX_CONCURRENT_UPLOADS) {
        throw tooManyRequests("You already have uploads in progress. Wait for them to finish.");
      }
      if (r.live_runs >= config.USER_MAX_LIVE_RUNS) {
        throw tooManyRequests("Too many of your documents are still processing. Please wait a moment.");
      }
      if (Number(r.committed) + Number(r.reserved) + bytes > config.STORAGE_BUDGET_MB * MB) {
        throw serviceUnavailable("Storage is full. Please try again later.");
      }
      if (Number(r.user_committed) + Number(r.user_reserved) + bytes > config.USER_QUOTA_MB * MB) {
        throw forbidden("Storage quota reached. Delete documents to free space.", "QUOTA_EXCEEDED");
      }

      const inserted = await c.query(
        `INSERT INTO upload_reservations (user_id, bytes, expires_at)
         VALUES ($1, $2, now() + make_interval(secs => $3))
         RETURNING id`,
        [userId, bytes, RESERVATION_TTL_SECONDS]
      );
      return inserted.rows[0].id as string;
    });
  } catch (err) {
    if (isTransientDbError(err)) throw serviceUnavailable("The server is busy. Please try again in a moment.");
    throw err;
  }
}

export async function releaseReservation(id: string): Promise<void> {
  try {
    await pool.query("DELETE FROM upload_reservations WHERE id = $1", [id]);
  } catch (err) {
    logger.warn({ err, reservationId: id }, "could not release reservation (it will expire on its own)");
  }
}