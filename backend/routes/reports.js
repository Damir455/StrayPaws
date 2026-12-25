const express = require("express");
const reportsController = require("../controllers/reportsController");
const { requireAuth, requireRole } = require("../middleware/auth");
const { upload } = require("../middleware/upload");
const { STAFF_ROLES } = require("../constants");

const router = express.Router();

// Public list (sanitised for non-staff). Staff receive reporter details.
router.get("/", reportsController.listReports);

// Citizen's own reports
router.get("/mine", requireAuth, reportsController.listMyReports);

// Submit a new report (any authenticated user). The HTML form sends the
// optional image as multipart field "photo"; JSON clients send a photo URL.
router.post("/", requireAuth, upload.single("photo"), reportsController.createReport);

router.get("/:id", requireAuth, reportsController.getReport);

// Status transitions: Volunteers and Shelter administrators only
router.patch("/:id/status", requireRole(...STAFF_ROLES), reportsController.updateReportStatus);

module.exports = router;
