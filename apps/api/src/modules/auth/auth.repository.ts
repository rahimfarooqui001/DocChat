
import { pool } from "../../db/pool.js";
import type {
  User,
  UserWithPassword,
} from "./auth.types.js";

export async function insertUser(
  email: string,
  passwordHash: string
): Promise<User | null> {
  const { rows } = await pool.query<User>(
    `INSERT INTO users (email, password_hash)
     VALUES ($1, $2)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, email`,
    [email, passwordHash]
  );

  return rows[0] ?? null;
}

export async function findUserByEmail(
  email: string
): Promise<UserWithPassword | null> {
  const { rows } = await pool.query<UserWithPassword>(
    `SELECT id, email, password_hash
     FROM users
     WHERE email = $1`,
    [email]
  );

  return rows[0] ?? null;
}

export async function findUserBySession(
  tokenHash: string
): Promise<User | null> {
  const { rows } = await pool.query<User>(
    `SELECT u.id, u.email
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1
       AND s.expires_at > now()`,
    [tokenHash]
  );

  return rows[0] ?? null;
}

export async function insertSession(
  tokenHash: string,
  userId: string,
  days: number
): Promise<void> {
  await pool.query(
    `INSERT INTO sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2, now() + make_interval(days => $3))`,
    [tokenHash, userId, days]
  );
}

export async function removeSession(
  tokenHash: string
): Promise<void> {
  await pool.query(
    "DELETE FROM sessions WHERE token_hash = $1",
    [tokenHash]
  );
}
