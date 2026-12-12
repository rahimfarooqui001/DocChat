import { app } from "./app.js";
import { config } from "./config.js";
import { migrate } from "./db/migrate.js";
import { logger } from "./lib/logger.js";
import { ensureStorageDirs } from "./storage/localDisk.js";

await migrate();
await ensureStorageDirs();
app.listen(config.PORT, () => logger.info({ port: config.PORT }, "API listening"));