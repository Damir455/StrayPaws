import { Link, useSearchParams } from "react-router-dom";
import Alert from "../components/Alert";
import {
  REPORT_CONDITIONS,
  REPORT_TYPES,
  REPORT_URGENCIES,
} from "../constants";

function ReportAnimal() {
  const [searchParams] = useSearchParams();
  const error = searchParams.get("error");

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
            <select id="report-type" name="type" defaultValue="" className="input" required>
              <option value="">Select animal type</option>
              {REPORT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-location" className="label">
              Location
            </label>
            <input
              id="report-location"
              name="location"
              type="text"
              placeholder="Street, park, landmark or area where you saw the animal"
              className="input"
              minLength={3}
              maxLength={160}
              required
            />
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
              minLength={5}
              maxLength={2000}
              required
            />
          </div>

          <div>
            <label htmlFor="report-photo" className="label">
              Photo (optional)
            </label>
            <input
              id="report-photo"
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="input"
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
