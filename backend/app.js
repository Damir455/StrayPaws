const fs = require("fs");
const path = require("path");
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");

const config = require("./config");
const { JsonSessionStore } = require("./services/sessionStore");
const { seedInitialData, ensureSeedAdmin } = require("./services/seed");
const { attachUser } = require("./middleware/auth");
const { createRateLimiter } = require("./middleware/rateLimit");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const animalRoutes = require("./routes/animals");
const reportRoutes = require("./routes/reports");
const applicationRoutes = require("./routes/applications");
const dashboardRoutes = require("./routes/dashboard");
const statsRoutes = require("./routes/stats");

function isAllowedOrigin(origin, req) {
  if (!origin) return true;
  if (config.clientOrigins.includes(origin)) return true;
  // Same-host requests (e.g. a reverse proxy serving frontend and API together).
  try {
    return Boolean(req && req.headers.host && new URL(origin).host === req.headers.host);
  } catch {
    return false;
  }
}

async function createApp() {
  fs.mkdirSync(config.dataDir, { recursive: true });
  fs.mkdirSync(config.uploadDir, { recursive: true });

  seedInitialData();
  await ensureSeedAdmin();

  const app = express();
  app.disable("x-powered-by");

  // Security headers (CSP, nosniff, frame-ancestors, etc.)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  // CORS restricted to configured frontend origins, with cookies allowed.
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && isAllowedOrigin(origin, req)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }
    if (req.method === "OPTIONS") {
      if (origin && !isAllowedOrigin(origin, req)) {
        return res.status(403).json({ message: "Request origin is not allowed." });
      }
      return res.sendStatus(204);
    }
    return next();
  });

  app.use(express.json({ limit: config.maxJsonBody }));
  // HTML forms send application/x-www-form-urlencoded data (form handling).
  app.use(express.urlencoded({ extended: false, limit: config.maxJsonBody }));

  // Reject state-changing requests coming from unknown browser origins
  // (defence in depth against CSRF alongside SameSite=Lax cookies).
  app.use((req, res, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    const origin = req.headers.origin;
    if (origin && !isAllowedOrigin(origin, req)) {
      return res.status(403).json({ message: "Request origin is not allowed." });
    }
    return next();
  });

  app.use(
    session({
      name: config.cookieName,
      secret: config.sessionSecret,
      store: new JsonSessionStore(path.join(config.dataDir, "sessions.json")),
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: config.isProduction,
        maxAge: config.sessionMaxAgeMs,
        path: "/",
      },
    })
  );

  // Attaches req.user (fresh from the data store) when a session exists.
  app.use(attachUser);

  // Uploaded images: served read-only with nosniff. Files are stored with
  // random names and only validated raster image types ever reach this folder.
  app.use(
    "/uploads",
    express.static(config.uploadDir, {
      index: false,
      dotfiles: "ignore",
      fallthrough: true,
      maxAge: "1h",
      setHeaders(res) {
        res.setHeader("X-Content-Type-Options", "nosniff");
      },
    })
  );

  // General API rate limit (per IP).
  const apiLimiter = createRateLimiter({
    name: "api",
    ...config.rateLimits.api,
    message: "Too many requests. Please slow down and try again shortly.",
  });
  app.use("/api", apiLimiter);

  app.get("/api/test", (req, res) => {
    res.json({ message: "StrayPaws backend is working!" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/animals", animalRoutes);
  app.use("/api/reports", reportRoutes);
  app.use("/api/applications", applicationRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/stats", statsRoutes);

  app.use("/api", notFound);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
