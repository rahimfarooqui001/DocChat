import { open } from "node:fs/promises";
import path from "node:path";
import type { FileType } from "@docchat/shared";
import { AppError } from "../lib/errors.js";

// Types the pipeline can process right now. DOCX and XLSX are added with their parsers.
export const ENABLED_TYPES: ReadonlySet<FileType> = new Set<FileType>(["pdf", "txt", "md", "csv"]);

const SIGNATURES: { name: string; bytes: number[] }[] = [
  { name: "pdf", bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  { name: "zip", bytes: [0x50, 0x4b, 0x03, 0x04] },
  { name: "zip", bytes: [0x50, 0x4b, 0x05, 0x06] },
  { name: "ole", bytes: [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1] },
  { name: "png", bytes: [0x89, 0x50, 0x4e, 0x47] },
  { name: "jpeg", bytes: [0xff, 0xd8, 0xff] },
  { name: "gif", bytes: [0x47, 0x49, 0x46, 0x38] },
  { name: "gzip", bytes: [0x1f, 0x8b] },
  { name: "rar", bytes: [0x52, 0x61, 0x72, 0x21] },
  { name: "7z", bytes: [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c] },
  { name: "elf", bytes: [0x7f, 0x45, 0x4c, 0x46] },
];

const unsupported = (message: string) => new AppError(415, message, "UNSUPPORTED_TYPE");
const mismatch = (message: string) => new AppError(415, message, "TYPE_MISMATCH");

function startsWith(buf: Buffer, sig: number[]): boolean {
  return buf.length >= sig.length && sig.every((b, i) => buf[i] === b);
}

// Text means: no NUL bytes, almost no control characters. Encoding is detected later by the parser.
function looksLikeText(buf: Buffer): boolean {
  if (buf.length === 0) return false;
  const utf16Bom = (buf[0] === 0xff && buf[1] === 0xfe) || (buf[0] === 0xfe && buf[1] === 0xff);
  if (utf16Bom) return true;
  let suspicious = 0;
  for (const byte of buf) {
    if (byte === 0) return false;
    if (byte < 0x09 || (byte > 0x0d && byte < 0x20 && byte !== 0x1b)) suspicious++;
  }
  return suspicious / buf.length < 0.01;
}

/**
 * Decides the file type from its CONTENT. The extension is only used to choose between
 * text flavours, never to override what the bytes say. The browser's MIME type is ignored.
 */
export async function detectFileType(filePath: string, originalName: string): Promise<FileType> {
  const handle = await open(filePath, "r");
  let head: Buffer;
  try {
    const buf = Buffer.alloc(64 * 1024);
    const { bytesRead } = await handle.read(buf, 0, buf.length, 0);
    head = buf.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }

  const ext = path.extname(originalName).toLowerCase().replace(".", "");
  const signature = SIGNATURES.find((s) => startsWith(head, s.bytes))?.name;

  let detected: FileType;

  if (signature === "pdf") {
    if (ext !== "pdf") {
      throw mismatch("This file is a PDF but its name does not end in .pdf. Rename it and upload again.");
    }
    detected = "pdf";
  } else if (signature === "zip" || signature === "ole") {
    if (["docx", "xlsx", "doc", "xls"].includes(ext)) {
      throw unsupported("Word and Excel files are not supported yet. Supported: PDF, TXT, MD, CSV.");
    }
    throw unsupported("Archives and Office files are not supported. Supported: PDF, TXT, MD, CSV.");
  } else if (signature) {
    throw unsupported(`${signature.toUpperCase()} files are not supported. Supported: PDF, TXT, MD, CSV.`);
  } else if (looksLikeText(head)) {
    if (ext === "txt") detected = "txt";
    else if (ext === "md" || ext === "markdown") detected = "md";
    else if (ext === "csv") detected = "csv";
    else throw unsupported("Text files must end in .txt, .md or .csv.");
  } else if (ext === "pdf") {
    throw mismatch("This file is not a valid PDF.");
  } else {
    throw unsupported("This file type is not supported. Supported: PDF, TXT, MD, CSV.");
  }

  if (!ENABLED_TYPES.has(detected)) throw unsupported("This file type is not supported yet.");
  return detected;
}