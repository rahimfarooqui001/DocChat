import type { NextFunction, Request, Response } from "express";
import { SESSION_COOKIE, getUserBySession } from "../modules/auth/auth.service.js";

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string };
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.[SESSION_COOKIE];
  const user = token ? await getUserBySession(token) : null;
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  req.user = user;
  next();
}