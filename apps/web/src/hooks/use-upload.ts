"use client";

import { useCallback, useState } from "react";
import { ACCEPTED_EXTENSIONS, MAX_UPLOAD_MB } from "@/lib/constants";
import { uploadDocument } from "@/services/documents.service";

// Quick feedback only. The API repeats every check, since the browser can't be trusted.
function checkFile(file: File): string | null {
  if (file.size === 0) return "The file is empty.";
  const lower = file.name.toLowerCase();
  if (!ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return `Supported files: ${ACCEPTED_EXTENSIONS.join(", ")}`;
  }
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    return `File is too large. Maximum size is ${MAX_UPLOAD_MB} MB.`;
  }
  return null;
}

export function useUpload(onUploaded: () => void) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const upload = useCallback(
    async (file: File) => {
      setError(null);
      setNotice(null);
      const problem = checkFile(file);
      if (problem) {
        setError(problem);
        return;
      }

      setProgress(0);
      try {
        const result = await uploadDocument(file, setProgress);
        if (result.duplicate) setNotice("This file is identical to the latest version, so nothing changed.");
        onUploaded();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setProgress(null);
      }
    },
    [onUploaded]
  );

  return { upload, progress, uploading: progress !== null, error, notice };
}