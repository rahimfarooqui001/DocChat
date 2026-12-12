import type { NextFunction, Request, Response } from "express";
import { Router } from "express";
import { z } from "zod";
import { badRequest, notFound } from "../../lib/errors.js";
import { receiveFile } from "../../middleware/receiveFile.js";
import { requireAuth } from "../../middleware/requireAuth.js";
import { reserveUploadSlot } from "../../middleware/reserveUpload.js";
import { removeFile } from "../../storage/localDisk.js";
import { documentExistsForUser } from "./documents.repository.js";
import { listDocuments, uploadDocument } from "./documents.service.js";
import { uploadLimiter } from "../../middleware/rateLimit.js";

export const documentsRouter = Router();

// Authentication runs first, so anonymous requests never reach the upload parser
documentsRouter.use(requireAuth);

const idParam = z.object({ id: z.string().uuid() });

documentsRouter.get("/", async (req, res) => {
  res.json({ documents: await listDocuments(req.user!.id) });
});

async function handleUpload(
  req: Request,
  res: Response,
  target: { kind: "new" } | { kind: "version"; documentId: string }
) {
  const file = req.file;
  if (!file) throw badRequest("No file received. Upload one file in the 'file' field.");
  try {
    const result = await uploadDocument({
      userId: req.user!.id,
      reservationId: req.uploadReservationId!,
      file,
      target,
    });
    res.status(result.duplicate ? 200 : 201).json(result);
  } finally {
    await removeFile(file.path); // no-op when the file was already moved to quarantine
  }
}

documentsRouter.post("/", uploadLimiter, reserveUploadSlot, receiveFile, async (req, res) => {
  await handleUpload(req, res, { kind: "new" });
});

// Rejects unknown or foreign documents BEFORE the file is streamed (404, never 403)
async function ownedDocument(req: Request, _res: Response, next: NextFunction) {
  try {
    const { id } = idParam.parse(req.params);
    if (!(await documentExistsForUser(req.user!.id, id))) throw notFound();
    next();
  } catch (err) {
    next(err);
  }
}

documentsRouter.post(
  "/:id/versions",
  uploadLimiter,
  ownedDocument,
  reserveUploadSlot,
  receiveFile,
  async (req, res) => {
    const { id } = idParam.parse(req.params);
    await handleUpload(req, res, { kind: "version", documentId: id });
  }
);