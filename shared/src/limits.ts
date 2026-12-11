// Limits shared by the API (intake) and the parser (enforcement).
export const LIMITS = {
  maxUploadBytes: 20 * 1024 * 1024,
  maxPdfPages: 500,
  maxExtractedChars: 2_000_000,
  maxChunksPerDocument: 3_000,

  maxZipEntries: 1_000,
  maxZipUncompressedBytes: 100 * 1024 * 1024,
  maxZipEntryBytes: 50 * 1024 * 1024,
  maxZipCompressionRatio: 100,

  maxSheetRows: 200_000,
  parseTimeoutMs: 60_000,
  maxParserOutputBytes: 25 * 1024 * 1024,
} as const;