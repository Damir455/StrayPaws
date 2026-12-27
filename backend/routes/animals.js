const express = require("express");
const animalsController = require("../controllers/animalsController");
const { requireRole } = require("../middleware/auth");
const { upload } = require("../middleware/upload");
const { ROLES } = require("../constants");

const router = express.Router();

// Public browsing (archived animals are only visible to staff)
router.get("/", animalsController.listAnimals);
router.get("/:id", animalsController.getAnimal);

// Listing management (Shelter administrators only).
// POST / and POST /:id are used by the HTML forms; the photo file input is
// parsed by multer ("photo"). PATCH /:id is the JSON API equivalent.
router.post("/", requireRole(ROLES.SHELTER), upload.single("photo"), animalsController.createAnimal);
router.post("/:id", requireRole(ROLES.SHELTER), upload.single("photo"), animalsController.updateAnimal);
router.patch("/:id", requireRole(ROLES.SHELTER), animalsController.updateAnimal);
router.delete("/:id", requireRole(ROLES.SHELTER), animalsController.archiveAnimal);
router.post("/:id/restore", requireRole(ROLES.SHELTER), animalsController.restoreAnimal);

module.exports = router;
