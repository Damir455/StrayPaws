const express = require("express");
const config = require("../config");
const authController = require("../controllers/authController");
const { createRateLimiter } = require("../middleware/rateLimit");

const router = express.Router();

const loginLimiter = createRateLimiter({
  name: "login",
  ...config.rateLimits.login,
  message: "Too many login attempts. Please wait a few minutes and try again.",
  keyGenerator: (req) =>
    `login:${req.ip || "unknown"}:${String((req.body && req.body.email) || "").trim().toLowerCase()}`,
});

const registerLimiter = createRateLimiter({
  name: "register",
  ...config.rateLimits.register,
  message: "Too many registration attempts. Please try again later.",
  keyGenerator: (req) => `register:${req.ip || "unknown"}`,
});

router.post("/register", registerLimiter, authController.register);
router.post("/login", loginLimiter, authController.login);
router.get("/me", authController.me);
router.post("/logout", authController.logout);

module.exports = router;
