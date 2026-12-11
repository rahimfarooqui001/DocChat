import { app } from "./app.js";
import { config } from "./config.js";
import { migrate } from "./db/migrate.js";
import { FAILURE_CODES } from "@docchat/shared";
console.log(`shared contracts loaded: ${Object.keys(FAILURE_CODES).length} failure codes`);

await migrate();
app.listen(config.PORT, () => console.log(`API listening on ${config.PORT}`));