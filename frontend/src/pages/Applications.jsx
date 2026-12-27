import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import Alert from "../components/Alert";
import EmptyState from "../components/EmptyState";
import { Spinner } from "../components/Loading";
import StatusBadge from "../components/StatusBadge";
import { APPLICATION_STATUSES, APPLICATION_TYPES } from "../constants";
import { formatDateTime } from "../utils/format";

const INITIAL_FILTERS = { search: "", status: "All", type: "All" };

function Applications() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const delay = filters.search ? 250 : 0;

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (filters.search.trim()) params.set("search", filters.search.trim());
      if (filters.status !== "All") params.set("status", filters.status);
      if (filters.type !== "All") params.set("type", filters.type);
      const query = params.toString();

      try {
        const data = await api.get(`/api/applications${query ? `?${query}` : ""}`, {
          signal: controller.signal,
        });
        setApplications(data.applications || []);
        setLoading(false);
      } catch (err) {
        if (err && err.name === "AbortError") return;
        setError(err.message || "Could not load applications.");
        setApplications([]);
        setLoading(false);
      }
    }, delay);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [filters, reloadKey]);

  const hasFilters =
    filters.search.trim() !== "" || filters.status !== "All" || filters.type !== "All";

  function updateFilter(key) {
    return (event) => setFilters((previous) => ({ ...previous, [key]: event.target.value }));
  }

  return (
    <div className="page-shell">
      <div className="container-page">
        <header>
          <p className="eyebrow">Staff</p>
          <h1 className="page-title mt-1">Adoption &amp; Fostering Applications</h1>
          <p className="mt-2 max-w-2xl text-gray-600">
            Review applications and approve or reject each one. Approving an application updates
            the animal&apos;s status automatically.
          </p>
        </header>

        <div className="card card-body mt-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="applications-search" className="label">
                Search
              </label>
              <input
                id="applications-search"
                type="search"
                placeholder="Applicant, email, animal..."
                value={filters.search}
                onChange={updateFilter("search")}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="applications-status" className="label">
                Status
              </label>
              <select
                id="applications-status"
                value={filters.status}
                onChange={updateFilter("status")}
                className="input"
              >
                <option value="All">All statuses</option>
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="applications-type" className="label">
                Type
              </label>
              <select
                id="applications-type"
                value={filters.type}
                onChange={updateFilter("type")}
                className="input"
              >
                <option value="All">All types</option>
                {APPLICATION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm text-gray-600" aria-live="polite">
              {loading ? (
                <>
                  <Spinner className="h-4 w-4 text-green-800" /> Loading applications...
                </>
              ) : (
                `Showing ${applications.length} ${applications.length === 1 ? "application" : "applications"}`
              )}
            </p>
            {hasFilters && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setFilters(INITIAL_FILTERS)}
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        <div className="mt-6">
          {error && (
            <Alert type="error" className="mb-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{error}</span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setReloadKey((key) => key + 1)}
                >
                  Try again
                </button>
              </div>
            </Alert>
          )}

          {!error && !loading && applications.length === 0 && (
            <EmptyState
              icon="📋"
              title="No applications found"
              description={
                hasFilters
                  ? "No applications match your filters. Try adjusting or resetting them."
                  : "There are no adoption or fostering applications yet."
              }
              action={
                hasFilters ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setFilters(INITIAL_FILTERS)}
                  >
                    Reset filters
                  </button>
                ) : null
              }
            />
          )}

          {applications.length > 0 && (
            <div className={`card overflow-hidden ${loading ? "opacity-60" : ""}`}>
              <div className="overflow-x-auto">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th scope="col">Applicant</th>
                      <th scope="col">Animal</th>
                      <th scope="col">Type</th>
                      <th scope="col">Status</th>
                      <th scope="col">Submitted</th>
                      <th scope="col">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((application) => (
                      <tr key={application.id} className="hover:bg-gray-50/70">
                        <td>
                          <p className="font-semibold text-gray-800">{application.name}</p>
                          <p className="text-xs text-gray-500">{application.email}</p>
                          {application.phone && (
                            <p className="text-xs text-gray-500">{application.phone}</p>
                          )}
                        </td>
                        <td>
                          {application.animal ? (
                            application.animal.archived ? (
                              <span className="font-medium text-gray-700">
                                {application.animal.name}{" "}
                                <span className="text-xs text-gray-500">(archived)</span>
                              </span>
                            ) : (
                              <Link
                                to={`/animal/${application.animal.id}`}
                                className="font-medium text-green-900 hover:underline"
                              >
                                {application.animal.name}
                              </Link>
                            )
                          ) : (
                            application.animalName || "—"
                          )}
                          {application.animal && (
                            <p className="mt-0.5">
                              <StatusBadge status={application.animal.status} />
                            </p>
                          )}
                        </td>
                        <td>
                          <StatusBadge status={application.type} />
                        </td>
                        <td>
                          <StatusBadge status={application.status} />
                        </td>
                        <td className="whitespace-nowrap text-gray-600">
                          {formatDateTime(application.createdAt)}
                        </td>
                        <td className="text-right">
                          <Link
                            to={`/applications/${application.id}`}
                            className="btn btn-secondary btn-sm"
                          >
                            Review
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Applications;
