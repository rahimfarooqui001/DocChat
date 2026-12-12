import { intakeFile, type IntakeTarget } from "../../ingestion/intake.js";
import { notFound } from "../../lib/errors.js";
import { getDocumentRow, listDocumentRows } from "./documents.repository.js";
import { toDocumentDto, type DocumentDto } from "./documents.status.js";

export async function listDocuments(userId: string): Promise<DocumentDto[]> {
  return (await listDocumentRows(userId)).map(toDocumentDto);
}

export async function uploadDocument(params: {
  userId: string;
  reservationId: string;
  file: Express.Multer.File;
  target: IntakeTarget;
}): Promise<{ document: DocumentDto; duplicate: boolean }> {
  const { userId, reservationId, file, target } = params;

  const result = await intakeFile({
    userId,
    reservationId,
    tmpPath: file.path,
    originalName: file.originalname,
    claimedMime: file.mimetype,
    target,
  });

  const row = await getDocumentRow(userId, result.documentId);
  if (!row) throw notFound();
  return { document: toDocumentDto(row), duplicate: result.duplicate };
}