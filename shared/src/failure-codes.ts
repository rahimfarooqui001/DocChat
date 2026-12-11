// Single source of truth for failure codes. The database table `failure_codes`
// is seeded from this list, and a test keeps the two in sync.
export const FAILURE_CODES = {
  // Permanent: retrying the same file cannot help
  UNSUPPORTED_TYPE: { retryable: false, message: "This file type is not supported." },
  CORRUPT_FILE: { retryable: false, message: "The file is damaged and could not be read." },
  ENCRYPTED: {
    retryable: false,
    message: "The file is password-protected. Remove the password and upload it again.",
  },
  NO_TEXT: {
    retryable: false,
    message: "No readable text was found. Scanned documents and images are not supported.",
  },
  LIMIT_EXCEEDED: {
    retryable: false,
    message: "The file exceeds a processing limit (pages, size or content).",
  },
  ARCHIVE_REJECTED: {
    retryable: false,
    message: "The file's internal structure was rejected for safety reasons.",
  },
  CHECKSUM_MISMATCH: { retryable: false, message: "The stored file failed an integrity check. Please upload it again." },
  STORAGE_MISSING: { retryable: false, message: "The stored file could not be found. Please upload it again." },
  PARSE_TIMEOUT: { retryable: false, message: "The file took too long to process." },
  OUT_OF_MEMORY: { retryable: false, message: "The file is too complex to process." },
  PROVIDER_QUOTA_EXCEEDED: {
    retryable: false,
    message: "Processing is temporarily unavailable. Please try again later.",
  },

  // Transient: retried automatically with backoff
  EMBEDDING_PROVIDER_ERROR: { retryable: true, message: "A processing service had a temporary problem." },
  DB_TIMEOUT: { retryable: true, message: "A temporary database problem occurred." },
  WORKER_LOST: { retryable: true, message: "Processing was interrupted and will be retried." },
  SANDBOX_UNAVAILABLE: { retryable: true, message: "The file processor is temporarily unavailable." },

  // Terminal: never retried
  CANCELLED_DELETED: { retryable: false, message: "The document was deleted." },
  SUPERSEDED: { retryable: false, message: "A newer version replaced this one." },
} as const satisfies Record<string, { retryable: boolean; message: string }>;

export type FailureCode = keyof typeof FAILURE_CODES;

export const FAILURE_CODE_LIST = Object.keys(FAILURE_CODES) as [FailureCode, ...FailureCode[]];

export function isRetryable(code: FailureCode): boolean {
  return FAILURE_CODES[code].retryable;
}