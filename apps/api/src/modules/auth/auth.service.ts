
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

import * as authRepository from "./auth.repository.js";
import type { User } from "./auth.types.js";

export const SESSION_COOKIE = "sid";
export const SESSION_DAYS = 7;

const sha256 = (value: string) =>
  crypto.createHash("sha256").update(value).digest("hex");

// Makes unknown-email login attempts perform a password comparison too.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

export async function createUser(
  email: string,
  password: string
): Promise<User | null> {
  const passwordHash = await bcrypt.hash(password, 12);

  return authRepository.insertUser(email, passwordHash);
}

export async function verifyUser(
  email: string,
  password: string
): Promise<User | null> {
  const user = await authRepository.findUserByEmail(email);

  const valid = await bcrypt.compare(
    password,
    user?.password_hash ?? DUMMY_HASH
  );

  if (!user || !valid) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
  };
}

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");

  await authRepository.insertSession(
    sha256(token),
    userId,
    SESSION_DAYS
  );

  return token;
}

export async function getUserBySession(
  token: string
): Promise<User | null> {
  return authRepository.findUserBySession(sha256(token));
}

export async function deleteSession(token: string): Promise<void> {
  await authRepository.removeSession(sha256(token));
}
