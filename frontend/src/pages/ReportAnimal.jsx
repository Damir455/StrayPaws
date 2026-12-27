import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Alert from "../components/Alert";
import LocationPicker from "../components/LocationPicker";
import {
  REPORT_CONDITIONS,
  REPORT_TYPES,
  REPORT_URGENCIES,
} from "../constants";

function ReportAnimal() {
  const [searchParams] = useSearchParams();
  const error = searchParams.get("error");
  // Coordinates chosen on the map; they end up in hidden inputs of the same form.
  const [pin, setPin] = useState({ lat: null, lng: null });
  // Show the "what kind of animal?" text box only when "Other" is selected.
  const [animalType, setAnimalType] = useState("");
  // With a photo attached the description is optional (server checks the same rule).
  const [hasPhoto, setHasPhoto] = useState(false);

  return (
    <div className="page-shell">
      <div className="container-page max-w-2xl">
        <header className="text-center">
          <h1 className="page-title">Report an Animal</h1>
          <p className="mt-3 text-gray-600">Help us locate and rescue animals in need.</p>
        </header>

        {error && (
          <Alert type="error" className="mt-6">
            {error}
          </Alert>
        )}

        <form
          method="post"
          action="/api/reports"
          encType="multipart/form-data"
          className="card card-body mt-6 space-y-5"
        >
          <input type="hidden" name="returnTo" value="/report" />

          <div>
            <label htmlFor="report-type" className="label">
              Animal Type
            </label>
            <select
              id="report-type"
              name="type"
              value={animalType}
              onChange={(event) => setAnimalType(event.target.value)}
              className="input"
              required
            >
              <option value="">Select animal type</option>
              {REPORT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          {animalType === "Other" && (
            <div>
              <label htmlFor="report-other-type" className="label">
                What type of animal is it?
              </label>
              <input
                id="report-other-type"
                name="otherType"
                type="text"
                placeholder="e.g. Ferret, Turtle, Goat"
                className="input"
                minLength={2}
                maxLength={60}
                required
              />
              <p className="mt-1 text-xs text-gray-500">
                Tell us which kind of animal you saw, since “Other” covers many species.
              </p>
            </div>
          )}

          <div>
            <label htmlFor="report-location" className="label">
              Location or area
            </label>
            <input
              id="report-location"
              name="location"
              type="text"
              placeholder="Street, park, landmark or area where you saw the animal"
              className="input"
              minLength={3}
              maxLength={160}
            />
            <p className="mt-1 text-xs text-gray-500">
              No street name? Describe the area, pin the spot on the map below, or do both.
            </p>
          </div>

          <div>
            <LocationPicker value={pin} onChange={setPin} />
            <input type="hidden" name="lat" value={pin.lat ?? ""} />
            <input type="hidden" name="lng" value={pin.lng ?? ""} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="report-condition" className="label">
                Animal Condition
              </label>
              <select
                id="report-condition"
                name="condition"
                defaultValue=""
                className="input"
                required
              >
                <option value="">Select condition</option>
                {REPORT_CONDITIONS.map((condition) => (
                  <option key={condition} value={condition}>
                    {condition}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="report-urgency" className="label">
                Urgency
              </label>
              <select
                id="report-urgency"
                name="urgency"
                defaultValue="Normal"
                className="input"
                aria-describedby="urgency-hint"
              >
                {REPORT_URGENCIES.map((urgency) => (
                  <option key={urgency} value={urgency}>
                    {urgency}
                  </option>
                ))}
              </select>
              <p id="urgency-hint" className="mt-1 text-xs text-gray-500">
                Emergency reports are handled first.
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="report-description" className="label">
              Description
            </label>
            <textarea
              id="report-description"
              name="description"
              placeholder="Describe the animal, its condition and the situation..."
              className="input"
              rows={5}
              minLength={hasPhoto ? undefined : 5}
              maxLength={2000}
              required={!hasPhoto}
              aria-describedby="report-description-hint"
            />
            <p id="report-description-hint" className="mt-1 text-xs text-gray-500">
              {hasPhoto
                ? "Optional — you already attached a photo."
                : "Add a description (at least 5 characters) or attach a photo below — one of them is enough."}
            </p>
          </div>

          <div>
            <label htmlFor="report-photo" className="label">
              Photo {hasPhoto ? "" : "(optional if you write a description)"}
            </label>
            <input
              id="report-photo"
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="input"
              onChange={(event) => setHasPhoto(Boolean(event.target.files && event.target.files.length))}
            />
            <p className="mt-1 text-xs text-gray-500">JPEG, PNG or WebP — up to 5 MB.</p>
          </div>

          <div className="flex flex-col gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-gray-500">
              Reports are reviewed by StrayPaws volunteers. After submitting, you can follow their
              progress under My Reports on your profile.
            </p>
            <button type="submit" className="btn btn-primary shrink-0">
              Submit Report
            </button>
          </div>
        </form>

        <p className="mt-5 text-center text-sm text-gray-600">
          <Link to="/reports" className="link">
            View active reports →
          </Link>
        </p>
      </div>
    </div>
  );
}

export default ReportAnimal;
