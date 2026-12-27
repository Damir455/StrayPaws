// Paw-print placeholder shown when an animal has no photo or the image fails to load.
export const PLACEHOLDER_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#dcfce7"/><text x="50%" y="57%" font-size="96" text-anchor="middle" dominant-baseline="middle">🐾</text></svg>'
  );

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function initials(name) {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function handleImageError(event) {
  const image = event.currentTarget;
  if (image.dataset.fallbackApplied) return;
  image.dataset.fallbackApplied = "true";
  image.src = PLACEHOLDER_IMAGE;
}

// Simple "open in Google Maps" link for a report's location text.
// Uses Google's public search URL so no API key or map library is needed.
export function mapSearchUrl(location, lat, lng) {
  const hasPin =
    typeof lat === "number" &&
    Number.isFinite(lat) &&
    typeof lng === "number" &&
    Number.isFinite(lng);
  const query = hasPin ? `${lat},${lng}` : String(location || "").trim();
  if (!query) return "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

// Display label for a report's animal type. When "Other" was picked, the
// citizen's short text is shown too, e.g. "Other (Ferret)".
export function reportTypeLabel(report) {
  if (!report) return "";
  const type = report.type || "";
  if (type === "Other" && report.otherType) return `${type} (${report.otherType})`;
  return type;
}

export function classNames(...values) {
  return values.filter(Boolean).join(" ");
}
