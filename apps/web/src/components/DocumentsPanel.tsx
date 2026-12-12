"use client";

import { useDocuments } from "@/hooks/use-documents";
import DocumentList from "./DocumentList";
import UploadBox from "./UploadBox";

export default function DocumentsPanel() {
  const { documents, loading, error, refresh } = useDocuments();

  return (
    <div className="space-y-6">
      <UploadBox onUploaded={refresh} />
      <DocumentList documents={documents} loading={loading} error={error} />
    </div>
  );
}