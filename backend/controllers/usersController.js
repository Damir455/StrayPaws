const usersService = require("../services/users");
const { getStore } = require("../services/db");
const { ROLES, ROLE_VALUES } = require("../constants");
const { HttpError, createValidator } = require("../utils/validation");
const { regenerateSession, saveSession } = require("../utils/session");
const { isFormSubmission, redirectAfterForm } = require("../utils/forms");

function getMe(req, res) {
  res.json({ user: usersService.sanitizeUser(req.user) });
}

function updateMe(req, res) {
  const validator = createValidator(req.body);
  const patch = {};

  if (validator.has("name")) {
    patch.name = validator.string("name", { required: true, min: 2, max: 80, label: "Full name" });
  }
  if (validator.has("email")) {
    patch.email = validator.email("email", { required: true });
  }
  if (validator.has("phone")) {
    const raw = req.body.phone;
    if (raw === null || (typeof raw === "string" && raw.trim() === "")) {
      patch.phone = "";
    } else {
      const phone = validator.phone("phone", { required: true });
      if (phone !== undefined) patch.phone = phone;
    }
  }

  validator.throwIfInvalid();
  if (Object.keys(patch).length === 0) {
    throw new HttpError(400, "No profile changes were provided.");
  }

  const updated = usersService.updateUser(req.user.id, patch);

  const message = "Profile updated successfully.";
  if (isFormSubmission(req)) {
    return redirectAfterForm(res, "/profile", { success: message });
  }

  res.json({
    message,
    user: usersService.sanitizeUser(updated),
  });
}

async function changePassword(req, res) {
  const validator = createValidator(req.body);
  const currentPassword = validator.password("currentPassword", {
    required: true,
    min: 1,
    max: 200,
    label: "Current password",
  });
  const newPassword = validator.password("newPassword", {
    required: true,
    min: 8,
    max: 72,
    label: "New password",
  });
  validator.throwIfInvalid();

  // The HTML form asks for the new password twice; JSON clients may omit it.
  if (validator.has("confirmPassword") && req.body.confirmPassword !== newPassword) {
    throw new HttpError(400, "Passwords do not match.", {
      confirmPassword: "Passwords do not match.",
    });
  }

  if (currentPassword === newPassword) {
    throw new HttpError(400, "New password must be different from the current password.", {
      newPassword: "New password must be different from the current password.",
    });
  }

  const passwordOk = await usersService.verifyPassword(req.user, currentPassword);
  if (!passwordOk) {
    throw new HttpError(400, "Current password is incorrect.", {
      currentPassword: "Current password is incorrect.",
    });
  }

  const passwordHash = await usersService.hashPassword(newPassword);
  usersService.updateUser(req.user.id, { password: passwordHash });

  // Rotate the session id after a credential change.
  await regenerateSession(req);
  req.session.userId = req.user.id;
  await saveSession(req);

  if (isFormSubmission(req)) {
    return redirectAfterForm(res, "/profile", { success: "Password updated successfully." });
  }

  res.json({ message: "Password updated successfully." });
}

function listUsers(req, res) {
  const reports = getStore("reports").read();
  const applications = getStore("applications").read();

  const users = usersService.listUsers().map((user) => ({
    ...usersService.sanitizeUser(user),
    reportsCount: reports.filter((report) => report.userId === user.id).length,
    applicationsCount: applications.filter((application) => application.userId === user.id).length,
  }));

  res.json({ users });
}

function updateUserRole(req, res) {
  const validator = createValidator(req.body);
  const role = validator.enum("role", ROLE_VALUES, { required: true, label: "Role" });
  validator.throwIfInvalid();

  const target = usersService.findById(req.params.id);
  if (!target) throw new HttpError(404, "User not found.");

  if (target.id === req.user.id) {
    throw new HttpError(400, "You cannot change your own role.");
  }
  if (target.role === role) {
    throw new HttpError(400, `User already has the ${role} role.`);
  }
  if (
    target.role === ROLES.SHELTER &&
    role !== ROLES.SHELTER &&
    usersService.countUsersByRole(ROLES.SHELTER) <= 1
  ) {
    throw new HttpError(400, "At least one Shelter administrator must remain.");
  }

  const updated = usersService.updateUser(target.id, { role });

  res.json({
    message: `${target.name} is now a ${role}.`,
    user: usersService.sanitizeUser(updated),
  });
}

module.exports = { getMe, updateMe, changePassword, listUsers, updateUserRole };
