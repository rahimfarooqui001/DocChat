import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),

  // Storage (the upload size limit itself comes from @docchat/shared)
  UPLOAD_DIR: z.string().default("./uploads"),

  // Admission control
  GLOBAL_MAX_CONCURRENT_UPLOADS: z.coerce.number().int().min(1).default(20),
  USER_MAX_CONCURRENT_UPLOADS: z.coerce.number().int().min(1).default(2),
  USER_MAX_LIVE_RUNS: z.coerce.number().int().min(1).default(10),
  USER_MAX_DOCUMENTS: z.coerce.number().int().min(1).default(50),
  USER_QUOTA_MB: z.coerce.number().int().min(1).default(500),
  STORAGE_BUDGET_MB: z.coerce.number().int().min(1).default(5000),
  MIN_FREE_DISK_MB: z.coerce.number().int().min(0).default(500),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}
export const config = parsed.data;