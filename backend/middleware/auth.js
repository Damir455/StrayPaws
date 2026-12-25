const usersService = require("../services/users");
const { STAFF_ROLES } = require("../constants");
const { HttpError } = require("../utils/validation");

/**
 * Loads the current user from the data store on every request based on the
 * session's userId. Roles and profile data are therefore always fresh (a role
 * change applies immediately), and nothing sensitive is trusted from the client.
 */
function attachUser(req, res, next) {
  const userId = req.session && req.session.userId;
  if (!userId) {
    req.user = null;
    return next();
  }
  req.user = usersService.findById(userId) || null;
  return next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return next(new HttpError(401, "You must be logged in to perform this action."));
  }
  return next();
}

/** Usage: requireRole(ROLES.VOLUNTEER, ROLES.SHELTER) */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new HttpError(401, "You must be logged in to perform this action."));
    }
    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, "You do not have permission to perform this action."));
    }
    return next();
  };
}

/** True for Volunteers and Shelter administrators. */
function isStaff(user) {
  return Boolean(user && STAFF_ROLES.includes(user.role));
}

module.exports = { attachUser, requireAuth, requireRole, isStaff };
