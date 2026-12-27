// Helpers for classic HTML form handling (urlencoded / multipart POST + redirect).

function isFormSubmission(req) {
  return Boolean(
    req.is("application/x-www-form-urlencoded") || req.is("multipart/form-data")
  );
}

// Only allow local paths ("/profile", "/animal/123") as redirect targets.
function isSafeReturnPath(value) {
  return (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\") &&
    !/[\r\n]/.test(value)
  );
}

function formReturnPath(req, fallback = "/") {
  const value = req.body && req.body.returnTo;
  return isSafeReturnPath(value) ? value : fallback;
}

function withMessage(path, key, message) {
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${new URLSearchParams({ [key]: message }).toString()}`;
}

// Post/Redirect/Get: after a form POST, send the browser to a normal page.
function redirectAfterForm(res, path, { success, error } = {}) {
  let target = path;
  if (success) target = withMessage(target, "success", success);
  if (error) target = withMessage(target, "error", error);
  return res.redirect(303, target);
}

module.exports = { isFormSubmission, isSafeReturnPath, formReturnPath, redirectAfterForm };
