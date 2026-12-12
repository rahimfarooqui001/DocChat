import { formatBytes, formatDate } from "@/lib/format";
import type { DocumentItem, DocumentStatus } from "@/types/document";

const STATUS: Record<DocumentStatus, { label: string; className: string }> = {
  processing: { label: "Processing...", className: "bg-yellow-100 text-yellow-800" },
  ready: { label: "Ready", className: "bg-green-100 text-green-800" },
  failed: { label: "Failed", className: "bg-red-100 text-red-800" },
};

export default function DocumentList({
  documents,
  loading,
  error,
}: {
  documents: DocumentItem[];
  loading: boolean;
  error: string | null;
}) {
  if (loading) return <p className="text-sm text-gray-500">Loading documents...</p>;
  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (documents.length === 0) {
    return (
      <p className="rounded-lg border border-dashed bg-white p-10 text-center text-gray-500">
        No documents yet. Upload your first file above.
      </p>
    );
  }

  return (
    <ul className="divide-y rounded-xl border bg-white">
      {documents.map((doc) => (
        <li key={doc.id} className="flex items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{doc.title}</p>
            <p className="text-xs text-gray-500">
              v{doc.latestVersion} · {doc.fileType.toUpperCase()} · {formatBytes(doc.sizeBytes)} ·{" "}
              {formatDate(doc.createdAt)}
            </p>
            {doc.error && <p className="mt-1 text-xs text-red-600">{doc.error}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {doc.updating && (
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                Updating
              </span>
            )}
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS[doc.status].className}`}>
              {STATUS[doc.status].label}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}