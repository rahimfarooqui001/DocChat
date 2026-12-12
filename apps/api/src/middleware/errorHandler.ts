import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../lib/errors.js";
import { logger } from "../lib/logger.js";

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({ error: err.issues[0]?.message ?? "Invalid input", code: "BAD_REQUEST" });
    return;
  }

  const status = (err as { status?: unknown }).status;
  if ((err as { expose?: unknown }).expose === true && typeof status === "number" && status >= 400 && status < 500) {
    res.status(status).json({ error: (err as Error).message });
    return;
  }

  logger.error({ err, method: req.method, path: req.path }, "unhandled error");
  res.status(500).json({ error: "Internal server error" });
};