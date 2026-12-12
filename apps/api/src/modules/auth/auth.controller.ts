
import type { Request, Response, NextFunction } from "express";
import { config } from "../../config.js";

import {
  createUser,
  verifyUser,
  createSession,
  deleteSession,
  SESSION_COOKIE,
  SESSION_DAYS,
} from "./auth.service.js";

import type { AuthCredentials } from "./auth.types.js";

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: config.COOKIE_SECURE,
  maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  path: "/",
};

export async function signup(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password } = req.body as AuthCredentials;

    const user = await createUser(email, password);

    if (!user) {
      res.status(409).json({
        error: "Email already registered",
      });
      return;
    }

    const token = await createSession(user.id);

    res.cookie(SESSION_COOKIE, token, cookieOptions);

    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password } = req.body as AuthCredentials;

    const user = await verifyUser(email, password);

    if (!user) {
      res.status(401).json({
        error: "Invalid email or password",
      });
      return;
    }

    const token = await createSession(user.id);

    res.cookie(SESSION_COOKIE, token, cookieOptions);

    res.json({ user });
  } catch (error) {
    next(error);
  }
}

export async function logout(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.[SESSION_COOKIE];

    if (token) {
      await deleteSession(token);
    }

    res.clearCookie(SESSION_COOKIE, { path: "/" });

    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export function me(req: Request, res: Response): void {
  res.json({ user: req.user });
}
