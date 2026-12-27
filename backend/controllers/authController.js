const config = require("../config");
const usersService = require("../services/users");
const { ROLES } = require("../constants");
const { HttpError, createValidator } = require("../utils/validation");
const { regenerateSession, saveSession, destroySession } = require("../utils/session");
const { isFormSubmission, redirectAfterForm } = require("../utils/forms");

async function register(req, res) {
  const validator = createValidator(req.body);
  const name = validator.string("name", { required: true, min: 2, max: 80, label: "Full name" });
  const email = validator.email("email", { required: true });
  const password = validator.password("password", { required: true, min: 8, max: 72 });
  validator.throwIfInvalid("Please fix the highlighted fields and try again.");

  // The HTML form asks for the password twice; JSON clients may omit it.
  if (validator.has("confirmPassword") && req.body.confirmPassword !== password) {
    throw new HttpError(400, "Passwords do not match.", {
      confirmPassword: "Passwords do not match.",
    });
  }

  // Role is NEVER taken from the request body. Public registration always
  // creates a Citizen; elevated roles can only be granted by a Shelter admin.
  const user = await usersService.createUser({
    name,
    email,
    password,
    role: ROLES.CITIZEN,
  });

  const message = "Registration successful! You can now log in.";
  if (isFormSubmission(req)) {
    return redirectAfterForm(res, "/login", { success: message });
  }

  res.status(201).json({
    message,
    user: usersService.sanitizeUser(user),
  });
}

async function login(req, res) {
  const validator = createValidator(req.body);
  const email = validator.email("email", { required: true });
  const password = validator.password("password", { required: true, min: 1, max: 200, label: "Password" });
  if (validator.errors.email || validator.errors.password) {
    throw new HttpError(400, validator.errors.email || validator.errors.password, validator.errors);
  }

  const user = usersService.findByEmail(email);
  const passwordValid = await usersService.verifyPassword(user, password);
  if (!user || !passwordValid) {
    throw new HttpError(401, "Invalid email or password.");
  }

  // New session id on login prevents session fixation.
  await regenerateSession(req);
  req.session.userId = user.id;
  await saveSession(req);

  if (isFormSubmission(req)) {
    return redirectAfterForm(res, "/dashboard");
  }

  res.json({
    message: "Login successful!",
    user: usersService.sanitizeUser(user),
  });
}

async function me(req, res) {
  res.json({
    user: req.user ? usersService.sanitizeUser(req.user) : null,
  });
}

async function logout(req, res) {
  if (req.session) {
    await destroySession(req);
  }
  res.clearCookie(config.cookieName, { path: "/", httpOnly: true, sameSite: "lax", secure: config.isProduction });
  res.json({ message: "Logout successful!" });
}

module.exports = { register, login, me, logout };
