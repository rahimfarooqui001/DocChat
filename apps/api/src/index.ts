import { app } from "./app.js";
import { config } from "./config.js";
import { migrate } from "./db/migrate.js";

await migrate();
app.listen(config.PORT, () => console.log(`API listening on ${config.PORT}`));