import type { NextFunction, Request, Response } from "express";
import { LIMITS } from "@docchat/shared";
import { payloadTooLarge } from "../lib/errors.js";
import { releaseReservation, reserveUpload } from "../ingestion/reservation.js";

declare global {
  namespace Express {
    interface Request {
      uploadReservationId?: string;
    }
  }
}

const MULTIPART_OVERHEAD = 1024 * 1024;

// Runs BEFORE the body is read, so a rejected upload costs almost nothing.
export async function reserveUploadSlot(req: Request, res: Response, next: NextFunction) {
  try {
    const declared = Number(req.headers["content-length"]);
    if (Number.isFinite(declared) && declared > LIMITS.maxUploadBytes + MULTIPART_OVERHEAD) {
      throw payloadTooLarge(`File is too large. Maximum size is ${LIMITS.maxUploadBytes / (1024 * 1024)} MB.`);
    }
    const bytes =
      Number.isFinite(declared) && declared > 0 ? Math.min(declared, LIMITS.maxUploadBytes) : LIMITS.maxUploadBytes;

    const id = await reserveUpload(req.user!.id, bytes);
    req.uploadReservationId = id;

    // Success deletes it inside the intake transaction; this covers every failure and abort
    res.on("close", () => void releaseReservation(id));
    next();
  } catch (err) {
    next(err);
  }
}