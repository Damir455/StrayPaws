const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^[0-9+()\-.\s]{5,30}$/;
const UPLOAD_REF_PATTERN = /^\/uploads\/[A-Za-z0-9][A-Za-z0-9._-]*$/;
// Static starter photos bundled with the frontend (frontend/public/animals).
const ANIMAL_PHOTO_PATTERN = /^\/animals\/[A-Za-z0-9][A-Za-z0-9._-]*$/;

class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.errors = errors;
  }
}

function isAllowedImageReference(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (UPLOAD_REF_PATTERN.test(trimmed) || ANIMAL_PHOTO_PATTERN.test(trimmed)) {
    return !trimmed.includes("..");
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }
  return false;
}

// Removes control characters (except tab/newline) and trims whitespace.
function cleanText(value) {
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

/**
 * Small explicit validator. Each method records an error under the field name
 * and returns the cleaned value (or undefined when invalid/missing).
 */
function createValidator(body) {
  const source =
    body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const errors = {};

  function addError(field, message) {
    if (!errors[field]) errors[field] = message;
  }

  function isMissing(raw) {
    return raw === undefined || raw === null;
  }

  const api = {
    errors,
    has(field) {
      return Object.prototype.hasOwnProperty.call(source, field) && source[field] !== undefined;
    },
    addError,
    string(field, { required = false, min = 0, max = 255, label = field } = {}) {
      const raw = source[field];
      if (isMissing(raw) || (typeof raw === "string" && raw.trim() === "")) {
        if (required) addError(field, `${label} is required.`);
        return undefined;
      }
      if (typeof raw !== "string") {
        addError(field, `${label} must be text.`);
        return undefined;
      }
      const value = cleanText(raw);
      if (!value) {
        if (required) addError(field, `${label} is required.`);
        return undefined;
      }
      if (value.length < min) {
        addError(field, `${label} must be at least ${min} characters.`);
        return undefined;
      }
      if (value.length > max) {
        addError(field, `${label} must be at most ${max} characters.`);
        return undefined;
      }
      return value;
    },
    optionalString(field, opts = {}) {
      // Optional text that may be sent as an empty string to clear a value.
      const raw = source[field];
      if (isMissing(raw)) return undefined;
      if (typeof raw !== "string") {
        addError(field, `${opts.label || field} must be text.`);
        return undefined;
      }
      const value = cleanText(raw);
      if (!value) return "";
      return api.string(field, { ...opts, required: true });
    },
    password(field, { required = true, min = 8, max = 72, label = "Password" } = {}) {
      const raw = source[field];
      if (isMissing(raw) || raw === "") {
        if (required) addError(field, `${label} is required.`);
        return undefined;
      }
      if (typeof raw !== "string") {
        addError(field, `${label} must be text.`);
        return undefined;
      }
      if (raw.length < min) {
        addError(field, `${label} must have at least ${min} characters.`);
        return undefined;
      }
      if (raw.length > max) {
        addError(field, `${label} must be at most ${max} characters.`);
        return undefined;
      }
      return raw;
    },
    email(field, { required = false, label = "Email" } = {}) {
      const raw = source[field];
      if (isMissing(raw) || (typeof raw === "string" && raw.trim() === "")) {
        if (required) addError(field, `${label} is required.`);
        return undefined;
      }
      if (typeof raw !== "string") {
        addError(field, `${label} must be text.`);
        return undefined;
      }
      const value = raw.trim().toLowerCase();
      if (value.length > 254 || !EMAIL_PATTERN.test(value)) {
        addError(field, "Please enter a valid email address.");
        return undefined;
      }
      return value;
    },
    phone(field, { required = false, label = "Phone number" } = {}) {
      const raw = source[field];
      if (isMissing(raw) || (typeof raw === "string" && raw.trim() === "")) {
        if (required) addError(field, `${label} is required.`);
        return undefined;
      }
      if (typeof raw !== "string") {
        addError(field, `${label} must be text.`);
        return undefined;
      }
      const value = cleanText(raw);
      if (!PHONE_PATTERN.test(value)) {
        addError(field, "Please enter a valid phone number (digits, spaces, +, -, ( ) only).");
        return undefined;
      }
      return value;
    },
    number(field, { required = false, min = -Infinity, max = Infinity, label = field } = {}) {
      const raw = source[field];
      if (isMissing(raw) || (typeof raw === "string" && raw.trim() === "")) {
        if (required) addError(field, `${label} is required.`);
        return undefined;
      }
      let value;
      if (typeof raw === "number") {
        value = raw;
      } else if (typeof raw === "string" && /^-?\d+(\.\d+)?$/.test(raw.trim())) {
        value = Number(raw.trim());
      } else {
        addError(field, `${label} must be a number.`);
        return undefined;
      }
      if (!Number.isFinite(value) || value < min || value > max) {
        addError(field, `${label} must be between ${min} and ${max}.`);
        return undefined;
      }
      return value;
    },
    enum(field, allowed, { required = false, label = field } = {}) {
      const raw = source[field];
      if (isMissing(raw) || (typeof raw === "string" && raw.trim() === "")) {
        if (required) addError(field, `${label} is required.`);
        return undefined;
      }
      if (typeof raw !== "string" || !allowed.includes(raw)) {
        addError(field, `${label} must be one of: ${allowed.join(", ")}.`);
        return undefined;
      }
      return raw;
    },
    boolean(field, { required = false, label = field } = {}) {
      const raw = source[field];
      if (isMissing(raw)) {
        if (required) addError(field, `${label} is required.`);
        return undefined;
      }
      if (typeof raw === "boolean") return raw;
      if (raw === "true") return true;
      if (raw === "false") return false;
      addError(field, `${label} must be true or false.`);
      return undefined;
    },
    imageReference(field, { required = false, label = "Image" } = {}) {
      const raw = source[field];
      if (isMissing(raw) || (typeof raw === "string" && raw.trim() === "")) {
        if (required) addError(field, `${label} is required.`);
        return "";
      }
      if (!isAllowedImageReference(raw)) {
        addError(
          field,
          `${label} must be an uploaded image path (/uploads/...), a starter photo (/animals/...) or a valid http(s) URL.`
        );
        return undefined;
      }
      return raw.trim();
    },
    throwIfInvalid(message = "Please correct the highlighted fields.") {
      if (Object.keys(errors).length > 0) {
        throw new HttpError(400, message, errors);
      }
    },
  };

  return api;
}

module.exports = { HttpError, createValidator, isAllowedImageReference, cleanText };
