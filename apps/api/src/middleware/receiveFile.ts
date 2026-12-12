import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { LIMITS } from "@docchat/shared";
import { badRequest, payloadTooLarge } from "../lib/errors.js";
import { TMP_DIR } from "../storage/paths.js";

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, TMP_DIR),
    filename: (_req, _file, cb) => cb(null, crypto.randomUUID()),
  }),
  limits: { fileSize: LIMITS.maxUploadBytes, files: 1, fields: 2 },
});

export function receiveFile(req: Request, res: Response, next: NextFunction) {
  upload.single("file")(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(
          payloadTooLarge(`File is too large. Maximum size is ${LIMITS.maxUploadBytes / (1024 * 1024)} MB.`)
        );
      }
      return next(badRequest("Invalid upload. Send one file in the 'file' field."));
    }
    next(err);
  });
}