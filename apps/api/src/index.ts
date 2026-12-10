import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { redis } from "./redis.js";
import { pool } from "./db/pool.js";


const app = express();
app.use(cors({ origin: config.CORS_ORIGIN, credentials: true }));
app.use(express.json());

app.get("/health", async (_req, res) => {
  try {
    await pool.query("select 1");
    await redis.ping();
    res.json({ status: "ok" });
  } catch {
    res.status(503).json({ status: "error" });
  }
});

app.listen(config.PORT, () => console.log(`API listening on ${config.PORT}`));