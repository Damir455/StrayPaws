const express = require("express");
const { getPublicStats } = require("../controllers/statsController");

const router = express.Router();

// Aggregate counts only - safe for anonymous visitors.
router.get("/", getPublicStats);

module.exports = router;
