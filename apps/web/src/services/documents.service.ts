import axiosInstance from "@/lib/axios";
import type { DocumentItem, DocumentsResponse, UploadResponse } from "@/types/document";

export async function listDocuments(): Promise<DocumentItem[]> {
  const { data } = await axiosInstance.get<DocumentsResponse>("/documents");
  return data.documents;
}

export async function uploadDocument(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadResponse> {
  const form = new FormData();
  form.append("file", file);

  const { data } = await axiosInstance.post<UploadResponse>("/documents", form, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (e) => {
      if (e.total) onProgress?.(Math.round((e.loaded * 100) / e.total));
    },
  });
  return data;
}