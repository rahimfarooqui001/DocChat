
import { z } from "zod";
import type { RequestHandler } from "express";

export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .max(72),
});

export const validateBody: RequestHandler = (req, res, next) => {
  const parsed = credentialsSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    });
    return;
  }

  req.body = parsed.data;
  next();
};
