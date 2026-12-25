/**
 * Small dependency-free in-memory rate limiter with fixed windows.
 * Suitable for a single-process deployment and for this project's JSON storage
 * architecture. (For multi-instance production deployments use a shared store.)
 */
const { HttpError } = require("../utils/validation");

function createRateLimiter({ windowMs, max, message, keyGenerator, name = "default" }) {
  const hits = new Map();
  let lastSweep = Date.now();

  function sweep(now) {
    if (now - lastSweep < Math.max(windowMs, 60 * 1000)) return;
    lastSweep = now;
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }

  function rateLimit(req, res, next) {
    const now = Date.now();
    sweep(now);

    const rawKey = keyGenerator ? keyGenerator(req) : `${name}:${req.ip || "unknown"}`;
    let entry = hits.get(rawKey);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(rawKey, entry);
    }
    entry.count += 1;

    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Remaining", String(Math.max(0, max - entry.count)));
    res.setHeader("RateLimit-Reset", String(Math.ceil(entry.resetAt / 1000)));

    if (entry.count > max) {
      res.setHeader("Retry-After", String(Math.max(1, Math.ceil((entry.resetAt - now) / 1000))));
      // Handled centrally: JSON 429 for API clients, redirect for form posts.
      return next(new HttpError(429, message));
    }
    return next();
  }

  return rateLimit;
}

module.exports = { createRateLimiter };
