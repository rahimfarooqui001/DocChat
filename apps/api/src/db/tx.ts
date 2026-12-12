import type pg from "pg";
import { pool } from "./pool.js";

export const PG = {
  UNIQUE_VIOLATION: "23505",
  FOREIGN_KEY_VIOLATION: "23503",
  CHECK_VIOLATION: "23514",
  SERIALIZATION_FAILURE: "40001",
  DEADLOCK: "40P01",
  LOCK_NOT_AVAILABLE: "55P03",
  QUERY_CANCELED: "57014",
} as const;

export function pgCode(err: unknown): string | undefined {
  if (typeof err === "object" && err !== null && "code" in err) {
    const code = (err as { code: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

/** Timeouts, deadlocks and connection problems: safe to retry later. */
export function isTransientDbError(err: unknown): boolean {
  const code = pgCode(err);
  if (!code) return false;
  return (
    code === PG.LOCK_NOT_AVAILABLE ||
    code === PG.QUERY_CANCELED ||
    code === PG.DEADLOCK ||
    code === PG.SERIALIZATION_FAILURE ||
    code.startsWith("08") || // connection exceptions
    code === "ECONNRESET" ||
    code === "ECONNREFUSED" ||
    code === "ETIMEDOUT"
  );
}

export interface TxOptions {
  lockTimeoutMs?: number;
  statementTimeoutMs?: number;
  idleInTxTimeoutMs?: number;
}

/**
 * Runs fn inside one transaction with strict timeouts, so a stuck transaction can
 * never hold a lock indefinitely. Never make network calls inside fn.
 */
export async function withTx<T>(
  fn: (client: pg.PoolClient) => Promise<T>,
  opts: TxOptions = {}
): Promise<T> {
  const client = await pool.connect();
  let destroy = false;
  try {
    await client.query("BEGIN");
    await client.query(
      `SELECT set_config('lock_timeout', $1, true),
              set_config('statement_timeout', $2, true),
              set_config('idle_in_transaction_session_timeout', $3, true)`,
      [
        `${opts.lockTimeoutMs ?? 3_000}ms`,
        `${opts.statementTimeoutMs ?? 15_000}ms`,
        `${opts.idleInTxTimeoutMs ?? 15_000}ms`,
      ]
    );
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      destroy = true; // connection is broken, do not return it to the pool
    }
    throw err;
  } finally {
    client.release(destroy);
  }
}