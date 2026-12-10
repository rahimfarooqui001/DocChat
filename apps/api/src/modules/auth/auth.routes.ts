import { Router } from "express";
import { z } from "zod";
import { config } from "../../config.js";
import { requireAuth } from "../../middleware/requireAuth.js";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  createSession,
  createUser,
  deleteSession,
  verifyUser,
} from "./auth.service.js";
import { loginLimiter, signupLimiter } from "../../middleware/rateLimit.js";

export const authRouter = Router();

const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: config.COOKIE_SECURE,
  maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  path: "/",
};

authRouter.post("/signup", signupLimiter,async (req, res) => {
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const user = await createUser(parsed.data.email, parsed.data.password);
  if (!user) {
    res.status(409).json({ error: "Email already registered" });
    return;
  }
  const token = await createSession(user.id);
  res.cookie(SESSION_COOKIE, token, cookieOptions);
  res.status(201).json({ user });
});

authRouter.post("/login", loginLimiter,async (req, res) => {
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid email or password" });
    return;
  }
  const user = await verifyUser(parsed.data.email, parsed.data.password);
  if (!user) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }
  const token = await createSession(user.id);
  res.cookie(SESSION_COOKIE, token, cookieOptions);
  res.json({ user });
});

authRouter.post("/logout", async (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE];
  if (token) await deleteSession(token);
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  res.json({ ok: true });
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});