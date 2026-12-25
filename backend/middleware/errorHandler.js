const { HttpError } = require("../utils/validation");
const { isFormSubmission, formReturnPath, redirectAfterForm } = require("../utils/forms");

function notFound(req, res) {
  res.status(404).json({ message: "The requested resource was not found." });
}

function firstErrorMessage(error) {
  if (error.errors) {
    const first = Object.values(error.errors).find(Boolean);
    if (first) return first;
  }
  return error.message || "Request failed.";
}

// Classic form flow: redirect back to the form page with an ?error= message.
// API clients (JSON) keep receiving JSON error responses.
function redirectFormError(req, res, status, message) {
  const target = status === 401 ? "/login" : formReturnPath(req, "/");
  return redirectAfterForm(res, target, { error: message });
}

// Centralised error handler. Keeps API error responses consistent:
//   { message: string, errors?: { [field]: string } }
// Unexpected errors are logged server-side and never leak stack traces.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const form = isFormSubmission(req);

  if (err instanceof HttpError) {
    if (form) return redirectFormError(req, res, err.status, firstErrorMessage(err));
    return res.status(err.status).json({
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON in request body." });
  }
  if (err && err.type === "entity.too.large") {
    if (form) return redirectFormError(req, res, 413, "Request body is too large.");
    return res.status(413).json({ message: "Request body is too large." });
  }

  if (err && err.name === "MulterError") {
    let message = "Image upload failed.";
    if (err.code === "LIMIT_FILE_SIZE") {
      message = "Image is too large. The maximum size is 5 MB.";
    } else if (err.code === "LIMIT_UNEXPECTED_FILE" || err.code === "LIMIT_FILE_COUNT") {
      message = "Only one photo can be uploaded.";
    }
    if (form) return redirectFormError(req, res, 400, message);
    return res.status(400).json({ message });
  }

  // Errors raised by middleware that carry a safe HTTP status (401, 403, 429...).
  if (err && Number.isInteger(err.status) && err.status >= 400 && err.status < 500) {
    const message = err.message || "Request failed.";
    if (form) return redirectFormError(req, res, err.status, message);
    return res.status(err.status).json({ message });
  }

  console.error("[error]", err);
  if (form) {
    return redirectFormError(
      req,
      res,
      500,
      "Something went wrong on the server. Please try again later."
    );
  }
  return res
    .status(500)
    .json({ message: "Something went wrong on the server. Please try again later." });
}

module.exports = { notFound, errorHandler };
