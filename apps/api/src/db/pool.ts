import pg from "pg";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

export const pool = new pg.Pool({
  connectionString: config.DATABASE_URL,
  max: config.DB_POOL_MAX,
  connectionTimeoutMillis: 5_000,
  idleTimeoutMillis: 30_000,
  statement_timeout: 30_000,
  idle_in_transaction_session_timeout: 30_000,
  application_name: "docchat-api",
});

// An error on an idle client would otherwise crash the process
pool.on("error", (err) => logger.error({ err }, "idle database client error"));