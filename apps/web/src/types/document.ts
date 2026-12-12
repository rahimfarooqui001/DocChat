export type DocumentStatus = "processing" | "ready" | "failed";

export interface DocumentItem {
  id: string;
  title: string;
  status: DocumentStatus;
  updating: boolean;
  activeVersion: number | null;
  latestVersion: number;
  sizeBytes: number;
  fileType: string;
  error: string | null;
  canRetry: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentsResponse {
  documents: DocumentItem[];
}

export interface UploadResponse {
  document: DocumentItem;
  duplicate: boolean;
}