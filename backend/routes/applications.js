const express = require("express");
const applicationsController = require("../controllers/applicationsController");
const { requireAuth, requireRole } = require("../middleware/auth");
const { STAFF_ROLES } = require("../constants");

const router = express.Router();

// Every application endpoint requires authentication.
router.use(requireAuth);

// Citizen: submit and track own applications
router.post("/", applicationsController.createApplication);
router.get("/mine", applicationsController.listMyApplications);

// Staff: review applications
router.get("/", requireRole(...STAFF_ROLES), applicationsController.listApplications);
router.get("/:id", applicationsController.getApplication);
router.patch("/:id/status", requireRole(...STAFF_ROLES), applicationsController.updateApplicationStatus);

module.exports = router;
