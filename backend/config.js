const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";

const DEFAULT_DEV_SESSION_SECRET = "straypaws-dev-session-secret-change-in-env";
let sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  if (isProduction) {
    throw new Error("SESSION_SECRET must be set when NODE_ENV=production.");
  }
  sessionSecret = DEFAULT_DEV_SESSION_SECRET;
}

const clientOrigins = (
  process.env.CLIENT_ORIGINS ||
  "http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const config = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT) || 3000,

  sessionSecret,
  cookieName: process.env.SESSION_COOKIE_NAME || "straypaws.sid",
  sessionMaxAgeMs: 7 * 24 * 60 * 60 * 1000,

  dataDir: process.env.DATA_DIR || path.join(__dirname, "data"),
  uploadDir: process.env.UPLOAD_DIR || path.join(__dirname, "uploads"),

  clientOrigins,

  maxUploadBytes: 5 * 1024 * 1024,
  maxJsonBody: "100kb",

  rateLimits: {
    api: { windowMs: 15 * 60 * 1000, max: Number(process.env.API_RATE_LIMIT_MAX) || 2000 },
    login: { windowMs: 15 * 60 * 1000, max: Number(process.env.LOGIN_RATE_LIMIT_MAX) || 20 },
    register: { windowMs: 60 * 60 * 1000, max: Number(process.env.REGISTER_RATE_LIMIT_MAX) || 20 },
  },

  // Initial Shelter administrator. In production this only runs when both
  // ADMIN_EMAIL and ADMIN_PASSWORD are explicitly provided.
  seedAdmin: process.env.SEED_ADMIN !== "false",
  adminEmail: process.env.ADMIN_EMAIL || (isProduction ? null : "shelter@straypaws.local"),
  adminPassword: process.env.ADMIN_PASSWORD || (isProduction ? null : "Shelter123!"),
};

module.exports = config;
