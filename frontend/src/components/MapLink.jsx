import { mapSearchUrl } from "../utils/format";

function MapLink({ location, lat, lng, className = "" }) {
  const href = mapSearchUrl(location, lat, lng);
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1 text-sm font-semibold text-green-700 hover:text-green-900 hover:underline ${className}`}
    >
      <span aria-hidden="true">📍</span>
      Open in Google Maps
    </a>
  );
}

export default MapLink;
