import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/useAuth";
import Alert from "../components/Alert";
import EmptyState from "../components/EmptyState";
import MapLink from "../components/MapLink";
import { Spinner } from "../components/Loading";
import StatusBadge from "../components/StatusBadge";
import { formatDate, formatDateTime, initials, reportTypeLabel } from "../utils/format";

function Profile() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const success = searchParams.get("success");
  const error = searchParams.get("error");

  // Reports and applications
  const [reports, setReports] = useState([]);
  const [applications, setApplications] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!user?.id) return undefined;
    let cancelled = false;

    Promise.all([api.get("/api/reports/mine"), api.get("/api/applications/mine")])
      .then(([reportsRes, appsRes]) => {
        if (cancelled) return;
        setReports(reportsRes.reports || []);
        setApplications(appsRes.applications || []);
        setDataError("");
      })
      .catch((err) => {
        if (!cancelled) setDataError(err.message || "Could not load your reports and applications.");
      })
      .finally(() => {
        if (!cancelled) setDataLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id, reloadKey]);

  function retryLoad() {
    setDataLoading(true);
    setDataError("");
    setReloadKey((key) => key + 1);
  }

  if (!user) return null;

  return (
    <div className="page-shell">
      <div className="container-page">
        <header className="card card-body flex flex-col gap-5 sm:flex-row sm:items-center">
          <span
            aria-hidden="true"
            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-green-100 text-2xl font-bold text-green-800"
          >
            {initials(user.name)}
          </span>

          <div className="min-w-0 flex-1">
            <h1 className="page-title">{user.name}</h1>
            <p className="mt-1 break-words text-gray-600">{user.email}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600">
              <StatusBadge status={user.role} />
              <span>Joined {formatDate(user.createdAt)}</span>
              {user.phone && <span>📞 {user.phone}</span>}
            </div>
          </div>
        </header>

        {success && (
          <Alert type="success" className="mt-6">
            {success}
          </Alert>
        )}
        {error && (
          <Alert type="error" className="mt-6">
            {error}
          </Alert>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {/* Edit profile */}
          <form method="post" action="/api/users/me" className="card card-body">
            <input type="hidden" name="returnTo" value="/profile" />
            <h2 className="section-title">Edit profile</h2>
            <p className="mt-1 text-sm text-gray-600">
              Update your basic contact information. Your role can only be changed by a Shelter
              administrator.
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="profile-name" className="label">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  defaultValue={user.name || ""}
                  className="input"
                  minLength={2}
                  maxLength={80}
                  required
                />
              </div>

              <div>
                <label htmlFor="profile-email" className="label">
                  Email
                </label>
                <input
                  id="profile-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  defaultValue={user.email || ""}
                  className="input"
                  required
                />
              </div>

              <div>
                <label htmlFor="profile-phone" className="label">
                  Phone Number
                </label>
                <input
                  id="profile-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+387 61 123 456"
                  defaultValue={user.phone || ""}
                  className="input"
                />
              </div>

              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>
          </form>

          {/* Change password */}
          <form method="post" action="/api/users/me/password" className="card card-body self-start">
            <input type="hidden" name="returnTo" value="/profile" />
            <h2 className="section-title">Change password</h2>
            <p className="mt-1 text-sm text-gray-600">
              Choose a strong password of at least 8 characters. You will stay logged in after
              changing it.
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="current-password" className="label">
                  Current Password
                </label>
                <input
                  id="current-password"
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  className="input"
                  required
                />
              </div>

              <div>
                <label htmlFor="new-password" className="label">
                  New Password
                </label>
                <input
                  id="new-password"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  className="input"
                  minLength={8}
                  maxLength={72}
                  required
                />
              </div>

              <div>
                <label htmlFor="confirm-new-password" className="label">
                  Confirm New Password
                </label>
                <input
                  id="confirm-new-password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  className="input"
                  minLength={8}
                  maxLength={72}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary">
                Update Password
              </button>
            </div>
          </form>
        </div>

        {/* My reports & applications */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section className="card card-body" aria-labelledby="my-reports-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="my-reports-heading" className="section-title">
                My Reports
              </h2>
              <Link to="/report" className="btn btn-secondary btn-sm">
                Report an Animal
              </Link>
            </div>

            {dataError && (
              <Alert type="error" className="mt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span>{dataError}</span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={retryLoad}>
                    Try again
                  </button>
                </div>
              </Alert>
            )}

            {dataLoading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-gray-600" role="status">
                <Spinner className="h-4 w-4 text-green-800" /> Loading your reports...
              </div>
            ) : reports.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon="📝"
                  title="No reports yet"
                  description="If you spot a stray, injured, sick or abandoned animal, let us know."
                  action={
                    <Link to="/report" className="btn btn-primary btn-sm">
                      Report an Animal
                    </Link>
                  }
                />
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-gray-100">
                {reports.map((report) => (
                  <li key={report.id} className="py-4 first:pt-2 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="font-semibold text-gray-800">
                        {reportTypeLabel(report)} • {report.condition}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={report.urgency} />
                        <StatusBadge status={report.status} />
                      </div>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-600">
                      <span>📍 {report.location || "Pinned on map"}</span>
                      <MapLink location={report.location} lat={report.lat} lng={report.lng} />
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Submitted {formatDateTime(report.createdAt)}
                    </p>
                    {report.resolutionNote && (
                      <p className="mt-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900">
                        <span className="font-semibold">Resolution note:</span> {report.resolutionNote}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card card-body" aria-labelledby="my-applications-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="my-applications-heading" className="section-title">
                My Applications
              </h2>
              <Link to="/adoption" className="btn btn-secondary btn-sm">
                Browse Animals
              </Link>
            </div>

            {dataLoading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-gray-600" role="status">
                <Spinner className="h-4 w-4 text-green-800" /> Loading your applications...
              </div>
            ) : applications.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon="🏡"
                  title="No applications yet"
                  description="Find a pet you would like to adopt or foster and send an application."
                  action={
                    <Link to="/adoption" className="btn btn-primary btn-sm">
                      Browse Animals
                    </Link>
                  }
                />
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-gray-100">
                {applications.map((application) => (
                  <li key={application.id} className="py-4 first:pt-2 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <Link
                        to={`/animal/${application.animalId}`}
                        className="font-semibold text-green-900 hover:underline"
                      >
                        {application.animalName}
                      </Link>
                      <StatusBadge status={application.status} />
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-600">
                      <StatusBadge status={application.type} />
                      <span>Submitted {formatDateTime(application.createdAt)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default Profile;
