import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import AnimalCard from "../components/AnimalCard";
import Alert from "../components/Alert";
import EmptyState from "../components/EmptyState";
import { Spinner } from "../components/Loading";
import { ANIMAL_TYPES } from "../constants";

function Adoption() {
  // Filters live in the URL (?search=...&type=Dog) so they survive opening an
  // animal and coming back (browser Back or the "Back to Animals" link).
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") || "";
  const rawType = searchParams.get("type") || "All";
  const type = ANIMAL_TYPES.includes(rawType) ? rawType : "All";
  const filters = { search, type };
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const hasActiveFilters = search.trim() !== "" || type !== "All";

  useEffect(() => {
    const controller = new AbortController();
    const delay = search ? 250 : 0;

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (type !== "All") params.set("type", type);
      const query = params.toString();

      try {
        const data = await api.get(`/api/animals${query ? `?${query}` : ""}`, {
          signal: controller.signal,
        });
        setAnimals(data.animals || []);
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
  }, [search, type, reloadKey]);

  function updateFilter(key) {
    return (event) => {
      const value = event.target.value;
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (!value || (key === "type" && value === "All")) {
            next.delete(key);
          } else {
            next.set(key, value);
          }
          return next;
        },
        { replace: true }
      );
    };
  }

  function resetFilters() {
    setSearchParams({}, { replace: true });
  }

  return (
    <div className="page-shell">
      <div className="container-page">
        <header className="text-center">
          <h1 className="page-title">Adopt or Foster</h1>
          <p className="mx-auto mt-3 max-w-2xl text-gray-600">
            Find your new best friend and give an animal a second chance. Every animal here is
            waiting for a loving home.
          </p>
        </header>

        {/* Search and filters */}
        <div className="card card-body mt-8">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="animal-search" className="label">
                Search
              </label>
              <input
                id="animal-search"
                type="search"
                placeholder="Search by name, breed or location..."
                value={filters.search}
                onChange={updateFilter("search")}
                className="input"
              />
            </div>

            <div>
              <label htmlFor="filter-type" className="label">
                Animal type
              </label>
              <select id="filter-type" value={filters.type} onChange={updateFilter("type")} className="input">
                <option value="All">All types</option>
                {ANIMAL_TYPES.map((type) => (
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
                  <Spinner className="h-4 w-4 text-green-800" /> Loading animals...
                </>
              ) : (
                `Showing ${animals.length} ${animals.length === 1 ? "animal" : "animals"}`
              )}
            </p>
            {hasActiveFilters && (
              <button type="button" onClick={resetFilters} className="btn btn-ghost btn-sm">
                Reset filters
              </button>
            )}
          </div>
        </div>

        <div className="mt-8">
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

          {!error && loading && animals.length === 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
              {[0, 1, 2].map((item) => (
                <div key={item} className="card overflow-hidden">
                  <div className="h-52 animate-pulse bg-green-50" />
                  <div className="space-y-3 p-5">
                    <div className="h-6 w-1/2 animate-pulse rounded bg-gray-200" />
                    <div className="h-4 w-3/4 animate-pulse rounded bg-gray-100" />
                    <div className="h-10 w-full animate-pulse rounded-lg bg-gray-100" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!error && !loading && animals.length === 0 && (
            <EmptyState
              icon="🔎"
              title="No animals found"
              description="No animals match your current search and filters. Try a different search or reset the filters."
              action={
                hasActiveFilters ? (
                  <button type="button" onClick={resetFilters} className="btn btn-primary">
                    Reset filters
                  </button>
                ) : null
              }
            />
          )}

          {animals.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {animals.map((animal) => (
                <AnimalCard key={animal.id} animal={animal} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Adoption;
