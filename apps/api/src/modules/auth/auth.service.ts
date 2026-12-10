import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { pool } from "../../db/pool.js";

export const SESSION_COOKIE = "sid";
export const SESSION_DAYS = 7;

const sha256 = (value: string) => crypto.createHash("sha256").update(value).digest("hex");

// Used so a wrong email takes the same time as a wrong password
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

export async function createUser(email: string, password: string) {
  const passwordHash = await bcrypt.hash(password, 12);
  const { rows } = await pool.query(
    `INSERT INTO users (email, password_hash) VALUES ($1, $2)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, email`,
    [email, passwordHash]
  );
  return rows[0] ?? null;
}

export async function verifyUser(email: string, password: string) {
  const { rows } = await pool.query(
    "SELECT id, email, password_hash FROM users WHERE email = $1",
    [email]
  );
  const user = rows[0];
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  return user && ok ? { id: user.id as string, email: user.email as string } : null;
}

export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("hex");
  await pool.query(
    `INSERT INTO sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2, now() + make_interval(days => $3))`,
    [sha256(token), userId, SESSION_DAYS]
  );
  return token;
}

export async function getUserBySession(token: string) {
  const { rows } = await pool.query(
    `SELECT u.id, u.email FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)]
  );
  return (rows[0] as { id: string; email: string } | undefined) ?? null;
}

export async function deleteSession(token: string) {
  await pool.query("DELETE FROM sessions WHERE token_hash = $1", [sha256(token)]);
}