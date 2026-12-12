"use client";

import { useCallback, useEffect, useState } from "react";
import { listDocuments } from "@/services/documents.service";
import type { DocumentItem } from "@/types/document";

export function useDocuments() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Callers (upload, polling) just ask for a reload; the effect below does the fetching
  const refresh = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;

    listDocuments()
      .then((docs) => {
        if (cancelled) return;
        setDocuments(docs);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Could not load documents");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    // A newer reload (or unmount) makes any older response irrelevant
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Poll only while something is being processed
  const busy = documents.some((d) => d.status === "processing" || d.updating);
  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(refresh, 3000);
    return () => clearInterval(timer);
  }, [busy, refresh]);

  return { documents, loading, error, refresh };
}