import { z } from "zod";
import { FAILURE_CODE_LIST } from "./failure-codes.js";

export const FILE_TYPES = ["pdf", "txt", "md", "csv", "docx", "xlsx"] as const;
export const FileTypeSchema = z.enum(FILE_TYPES);
export type FileType = z.infer<typeof FileTypeSchema>;

export const LocatorSchema = z
  .object({
    page: z.number().int().positive().optional(),
    pageEnd: z.number().int().positive().optional(),
    sheet: z.string().max(255).optional(),
    rowStart: z.number().int().nonnegative().optional(),
    rowEnd: z.number().int().nonnegative().optional(),
    lineStart: z.number().int().nonnegative().optional(),
    lineEnd: z.number().int().nonnegative().optional(),
  })
  .strict();
export type Locator = z.infer<typeof LocatorSchema>;

export const BlockSchema = z
  .object({
    index: z.number().int().nonnegative(),
    type: z.enum(["heading", "paragraph", "list_item", "table", "code"]),
    text: z.string().max(500_000),
    level: z.number().int().min(1).max(10).optional(),
    headingPath: z.array(z.string().max(500)).max(10),
    locator: LocatorSchema,
    table: z
      .object({
        header: z.array(z.string().max(2_000)).max(500),
        rows: z.array(z.array(z.string().max(5_000)).max(500)).max(10_000),
        continuation: z.boolean().optional(),
      })
      .strict()
      .optional(),
    quality: z
      .object({
        confidence: z.number().min(0).max(1),
        flags: z.array(z.string().max(64)).max(20),
      })
      .strict(),
    source: z
      .object({
        parser: z.string().max(64),
        parserVersion: z.string().max(32),
      })
      .strict(),
  })
  .strict();
export type Block = z.infer<typeof BlockSchema>;

// What the parser sandbox returns. The API treats it as untrusted and validates it.
export const ParseSuccessSchema = z
  .object({
    ok: z.literal(true),
    blocks: z.array(BlockSchema).max(100_000),
    stats: z
      .object({
        pages: z.number().int().nonnegative().optional(),
        sheets: z.number().int().nonnegative().optional(),
        characters: z.number().int().nonnegative(),
        blocks: z.number().int().nonnegative(),
      })
      .strict(),
    warnings: z.array(z.string().max(200)).max(50),
  })
  .strict();

export const ParseFailureSchema = z
  .object({
    ok: z.literal(false),
    code: z.enum(FAILURE_CODE_LIST),
    message: z.string().max(500),
  })
  .strict();

export const ParserResponseSchema = z.discriminatedUnion("ok", [
  ParseSuccessSchema,
  ParseFailureSchema,
]);
export type ParserResponse = z.infer<typeof ParserResponseSchema>;