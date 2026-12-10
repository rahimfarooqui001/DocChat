import { Redis } from "ioredis";
import { config } from "./config.js";

// maxRetriesPerRequest: null is required by BullMQ later


// maxRetriesPerRequest: null is required by BullMQ later
export const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });