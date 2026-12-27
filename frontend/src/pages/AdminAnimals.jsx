import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import Alert from "../components/Alert";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import { Spinner } from "../components/Loading";
import StatusBadge from "../components/StatusBadge";
import { ANIMAL_STATUSES, ANIMAL_TYPES } from "../constants";
import { PLACEHOLDER_IMAGE, handleImageError } from "../utils/format";

const INITIAL_FILTERS = { search: "", type: "All", status: "All", archived: "All" };

function AdminAnimals() {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // The animal form redirects here with ?success=... after saving.
  const [success, setSuccess] = useState(() => searchParams.get("success") || "");

  const [dialog, setDialog] = useState(null);
  const [dialogError, setDialogError] = useState("");
  const [dialogLoading, setDialogLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const delay = filters.search ? 250 : 0;

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      params.set("includeArchived", "true");
      if (filters.search.trim()) params.set("search", filters.search.trim());
      if (filters.type !== "All") params.set("type", filters.type);
      if (filters.status !== "All") params.set("status", filters.status);

      try {
        const data = await api.get(`/api/animals?${params.toString()}`, {
          signal: controller.signal,
        });
        const list = data.animals || [];
        setAnimals(
          filters.archived === "All"
            ? list
            : list.filter((animal) => (filters.archived === "Archived" ? animal.archived : !animal.archived))
        );
        setLoading(false);
      } catch (err) {
        if (err && err.name === "AbortError") return;
        setError(err.message || "Could not load animals.");
        setAnimals([]);
        setLoading(false);
      }
    }, delay);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [filters, reloadKey]);

  const loadNow = useCallback(() => setReloadKey((key) => key + 1), []);
  const hasFilters = Object.entries(filters).some(([key, value]) => value !== INITIAL_FILTERS[key]);

  function updateFilter(key) {
    return (event) => setFilters((previous) => ({ ...previous, [key]: event.target.value }));
  }

  function openArchiveDialog(animal) {
    setSuccess("");
    setDialogError("");
    if (animal.archived) {
      setDialog({
        animal,
        action: "restore",
        title: `Restore ${animal.name}?`,
        description: `${animal.name} will become visible in the public listings again.`,
        confirmLabel: "Restore Animal",
        variant: "primary",
      });
    } else {
      setDialog({
        animal,
        action: "archive",
        title: `Archive ${animal.name}?`,
        description: `${animal.name} will be hidden from public listings and will no longer accept applications. Existing applications and records are kept, and you can restore the listing at any time.`,
        confirmLabel: "Archive Animal",
        variant: "danger",
      });
    }
  }

  async function confirmDialog() {
    if (!dialog) return;
    setDialogLoading(true);
    setDialogError("");
    try {
      let data;
      if (dialog.action === "archive") {
        data = await api.delete(`/api/animals/${encodeURIComponent(dialog.animal.id)}`);
      } else {
        data = await api.post(`/api/animals/${encodeURIComponent(dialog.animal.id)}/restore`, {});
      }
      setSuccess(data.message);
      setDialog(null);
      loadNow();
    } catch (err) {
      setDialogError(err.message || "Could not update the animal.");
    } finally {
      setDialogLoading(false);
    }
  }

  return (
    <div className="page-shell">
      <div className="container-page">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Shelter admin</p>
            <h1 className="page-title mt-1">Manage Animals</h1>
            <p className="mt-2 max-w-2xl text-gray-600">
              Add, edit, archive and restore animal listings. Archived animals are hidden from the
              public but remain linked to existing applications.
            </p>
          </div>
          <Link to="/admin/animals/new" className="btn btn-primary shrink-0 self-start sm:self-auto">
            + Add Animal
          </Link>
        </header>

        {success && (
          <Alert type="success" className="mt-6" onClose={() => setSuccess("")}>
            {success}
          </Alert>
        )}

        <div className="card card-body mt-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="admin-animals-search" className="label">
                Search
              </label>
              <input
                id="admin-animals-search"
                type="search"
                placeholder="Name, breed, location..."
                value={filters.search}
                onChange={updateFilter("search")}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="admin-animals-type" className="label">
                Type
              </label>
              <select
                id="admin-animals-type"
                value={filters.type}
                onChange={updateFilter("type")}
                className="input"
              >
                <option value="All">All types</option>
                {ANIMAL_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="admin-animals-status" className="label">
                Status
              </label>
              <select
                id="admin-animals-status"
                value={filters.status}
                onChange={updateFilter("status")}
                className="input"
              >
                <option value="All">All statuses</option>
                {ANIMAL_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="admin-animals-archived" className="label">
                Listing state
              </label>
              <select
                id="admin-animals-archived"
                value={filters.archived}
                onChange={updateFilter("archived")}
                className="input"
              >
                <option value="All">All listings</option>
                <option value="Active">Active only</option>
                <option value="Archived">Archived only</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm text-gray-600" aria-live="polite">
              {loading ? (
                <>
                  <Spinner className="h-4 w-4 text-green-800" /> Loading animals...
                </>
              ) : (
                `Showing ${animals.length} ${animals.length === 1 ? "animal" : "animals"}`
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
                <button type="button" className="btn btn-secondary btn-sm" onClick={loadNow}>
                  Try again
                </button>
              </div>
            </Alert>
          )}

          {!error && !loading && animals.length === 0 && (
            <EmptyState
              icon="🐾"
              title="No animals found"
              description={
                hasFilters
                  ? "No animals match your current filters."
                  : "Start by adding the first animal to the listings."
              }
              action={
                hasFilters ? (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setFilters(INITIAL_FILTERS)}
                  >
                    Reset filters
                  </button>
                ) : (
                  <Link to="/admin/animals/new" className="btn btn-primary">
                    + Add Animal
                  </Link>
                )
              }
            />
          )}

          {animals.length > 0 && (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th scope="col">Animal</th>
                      <th scope="col">Details</th>
                      <th scope="col">Status</th>
                      <th scope="col">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {animals.map((animal) => (
                      <tr
                        key={animal.id}
                        className={`hover:bg-gray-50/70 ${animal.archived ? "bg-gray-50/60" : ""}`}
                      >
                        <td>
                          <div className="flex items-center gap-3">
                            <img
                              src={animal.image || PLACEHOLDER_IMAGE}
                              onError={handleImageError}
                              alt=""
                              className="h-14 w-14 shrink-0 rounded-lg bg-green-50 object-contain"
                            />
                            <div>
                              <p className="font-semibold text-gray-800">{animal.name}</p>
                              <p className="text-xs text-gray-500">
                                {animal.type}
                                {animal.breed ? ` • ${animal.breed}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <p className="text-gray-700">
                            {[animal.age, animal.gender, animal.size].filter(Boolean).join(" • ")}
                          </p>
                          <p className="text-xs text-gray-500">📍 {animal.location}</p>
                        </td>
                        <td>
                          <div className="flex flex-wrap gap-1.5">
                            <StatusBadge status={animal.status} />
                            {animal.archived && <StatusBadge status="Archived" />}
                          </div>
                        </td>
                        <td>
                          <div className="flex flex-wrap justify-end gap-2">
                            <Link
                              to={`/admin/animals/${animal.id}/edit`}
                              className="btn btn-secondary btn-sm"
                            >
                              Edit
                            </Link>
                            {animal.archived ? (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => openArchiveDialog(animal)}
                              >
                                Restore
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-danger-outline btn-sm"
                                onClick={() => openArchiveDialog(animal)}
                              >
                                Archive
                              </button>
                            )}
                          </div>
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

      <ConfirmDialog
        open={Boolean(dialog)}
        title={dialog?.title}
        description={dialog?.description}
        confirmLabel={dialog?.confirmLabel}
        variant={dialog?.variant}
        loading={dialogLoading}
        error={dialogError}
        onConfirm={confirmDialog}
        onClose={() => {
          if (!dialogLoading) {
            setDialog(null);
            setDialogError("");
          }
        }}
      />
    </div>
  );
}

export default AdminAnimals;
