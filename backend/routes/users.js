const express = require("express");
const usersController = require("../controllers/usersController");
const { requireAuth, requireRole } = require("../middleware/auth");
const { ROLES } = require("../constants");

const router = express.Router();

// Profile (any authenticated user). PATCH is used by the JSON API; POST is
// used by the HTML forms (browsers can only submit GET or POST).
router.get("/me", requireAuth, usersController.getMe);
router.post("/me", requireAuth, usersController.updateMe);
router.patch("/me", requireAuth, usersController.updateMe);
router.post("/me/password", requireAuth, usersController.changePassword);
router.patch("/me/password", requireAuth, usersController.changePassword);

// User administration (Shelter only)
router.get("/", requireRole(ROLES.SHELTER), usersController.listUsers);
router.patch("/:id/role", requireRole(ROLES.SHELTER), usersController.updateUserRole);

module.exports = router;
