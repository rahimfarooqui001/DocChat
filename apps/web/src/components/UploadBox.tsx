"use client";

import { useRef, useState } from "react";
import { ACCEPTED_EXTENSIONS, MAX_UPLOAD_MB } from "@/lib/constants";
import { useUpload } from "@/hooks/use-upload";

export default function UploadBox({ onUploaded }: { onUploaded: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { upload, progress, uploading, error, notice } = useUpload(onUploaded);

  function pick(files: FileList | null) {
    const file = files?.[0];
    if (file) void upload(file);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div>
      <div
        onClick={() => !uploading && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!uploading) pick(e.dataTransfer.files);
        }}
        className={`cursor-pointer rounded-xl border-2 border-dashed bg-white p-8 text-center transition ${
          dragging ? "border-black bg-gray-50" : "border-gray-300"
        } ${uploading ? "cursor-wait opacity-70" : ""}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_EXTENSIONS.join(",")}
          className="hidden"
          onChange={(e) => pick(e.target.files)}
        />
        {uploading ? (
          <div>
            <p className="text-sm font-medium">Uploading... {progress}%</p>
            <div className="mx-auto mt-3 h-2 w-64 overflow-hidden rounded bg-gray-200">
              <div className="h-full bg-black transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : (
          <div>
            <p className="text-sm font-medium">Drop a file here, or click to choose one</p>
            <p className="mt-1 text-xs text-gray-500">PDF, TXT, MD or CSV, up to {MAX_UPLOAD_MB} MB</p>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </div>
      )}
      {notice && (
        <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-700">
          {notice}
        </div>
      )}
    </div>
  );
}