import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { DEFAULT_MAP_CENTER, MAP_ATTRIBUTION, MAP_TILE_URL, PIN_ICON, hasCoordinates } from "../utils/map";

const DEFAULT_ZOOM = 8;
const LOCATED_ZOOM = 16;

/**
 * Map picker used by the report form. It keeps the form a native HTML form:
 * the chosen coordinates are written into hidden lat/lng inputs.
 */
function LocationPicker({ value, onChange }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");

  const hasPin = hasCoordinates(value?.lat, value?.lng);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Create the Leaflet map once.
  useEffect(() => {
    if (!containerRef.current) return undefined;

    const map = L.map(containerRef.current, {
      center: DEFAULT_MAP_CENTER,
      zoom: DEFAULT_ZOOM,
      scrollWheelZoom: true,
    });

    L.tileLayer(MAP_TILE_URL, {
      attribution: MAP_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (event) => {
      setGeoError("");
      onChangeRef.current({
        lat: Number(event.latlng.lat.toFixed(6)),
        lng: Number(event.latlng.lng.toFixed(6)),
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Show / move / remove the pin when the selected coordinates change.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!hasPin) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    const position = [value.lat, value.lng];
    if (!markerRef.current) {
      markerRef.current = L.marker(position, { icon: PIN_ICON, draggable: true }).addTo(map);
      markerRef.current.on("dragend", () => {
        const dragged = markerRef.current.getLatLng();
        onChangeRef.current({
          lat: Number(dragged.lat.toFixed(6)),
          lng: Number(dragged.lng.toFixed(6)),
        });
      });
    } else {
      markerRef.current.setLatLng(position);
    }
  }, [value, hasPin]);

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setGeoError("Location is not available in this browser. Tap the map to drop the pin instead.");
      return;
    }

    setLocating(true);
    setGeoError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        onChangeRef.current({ lat, lng });
        mapRef.current?.setView([lat, lng], LOCATED_ZOOM);
      },
      () => {
        setLocating(false);
        setGeoError(
          "Could not read your location. Allow location access in the browser, or tap the map to drop the pin manually."
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  function handleRemovePin() {
    setGeoError("");
    onChangeRef.current({ lat: null, lng: null });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="label mb-0">Pin on map (optional)</span>
        <div className="flex items-center gap-2">
          {hasPin && (
            <button type="button" onClick={handleRemovePin} className="btn btn-ghost btn-sm">
              Remove pin
            </button>
          )}
          <button
            type="button"
            onClick={handleUseMyLocation}
            className="btn btn-secondary btn-sm"
            disabled={locating}
          >
            {locating ? "Finding you..." : "Use my location"}
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        aria-label="Map: tap to drop a pin where the animal was seen"
        className="relative z-0 mt-2 h-64 w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-100"
      />

      <p className="mt-1.5 text-xs text-gray-500" aria-live="polite">
        {hasPin
          ? `Pin set at ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}. Tap the map or drag the pin to adjust it.`
          : "Tap the map to drop a pin, or use your current location. Works even where there are no streets."}
      </p>
      {geoError && (
        <p role="alert" className="mt-1 text-xs font-medium text-red-600">
          {geoError}
        </p>
      )}
    </div>
  );
}

export default LocationPicker;
