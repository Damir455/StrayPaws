import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import Alert from "../components/Alert";
import PageLoader from "../components/Loading";
import {
  ANIMAL_GENDERS,
  ANIMAL_SIZES,
  ANIMAL_STATUSES,
  ANIMAL_TYPES,
} from "../constants";
import { handleImageError } from "../utils/format";

const EMPTY_ANIMAL = {
  name: "",
  type: "Dog",
  breed: "",
  age: "",
  gender: "Male",
  size: "Medium",
  location: "",
  description: "",
  healthInfo: "",
  image: "",
  status: "Available",
};

function AdminAnimalForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const [searchParams] = useSearchParams();
  const error = searchParams.get("error");

  const [animal, setAnimal] = useState(EMPTY_ANIMAL);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!isEdit) return undefined;
    let cancelled = false;

    api
      .get(`/api/animals/${encodeURIComponent(id)}`)
      .then((data) => {
        if (cancelled) return;
        const loaded = data.animal;
        setAnimal({
          name: loaded.name || "",
          type: loaded.type || "Dog",
          breed: loaded.breed || "",
          age: loaded.age || "",
          gender: loaded.gender || "Male",
          size: loaded.size || "Medium",
          location: loaded.location || "",
          description: loaded.description || "",
          healthInfo: loaded.healthInfo || "",
          image: loaded.image || "",
          status: loaded.status || "Available",
        });
        setLoadError("");
        setNotFound(false);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 404) setNotFound(true);
        else setLoadError(err.message || "Could not load this animal.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isEdit, id, reloadKey]);

  function retryLoad() {
    setLoading(true);
    setLoadError("");
    setNotFound(false);
    setReloadKey((key) => key + 1);
  }

  if (loading) {
    return <PageLoader label="Loading animal..." />;
  }

  if (notFound) {
    return (
      <div className="page-shell">
        <div className="container-page max-w-2xl">
          <Alert type="error">Animal not found.</Alert>
          <Link to="/admin/animals" className="link mt-4 inline-block">
            ← Back to Manage Animals
          </Link>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="page-shell">
        <div className="container-page max-w-2xl">
          <Alert type="error">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{loadError}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={retryLoad}>
                Try again
              </button>
            </div>
          </Alert>
        </div>
      </div>
    );
  }

  const action = isEdit ? `/api/animals/${encodeURIComponent(id)}` : "/api/animals";
  const returnTo = isEdit
    ? `/admin/animals/${encodeURIComponent(id)}/edit`
    : "/admin/animals/new";

  return (
    <div className="page-shell">
      <div className="container-page max-w-3xl">
        <Link to="/admin/animals" className="link inline-flex items-center gap-1">
          ← Back to Manage Animals
        </Link>

        <header className="mt-5">
          <p className="eyebrow">Shelter admin</p>
          <h1 className="page-title mt-1">{isEdit ? `Edit ${animal.name || "Animal"}` : "Add Animal"}</h1>
          <p className="mt-2 text-gray-600">
            {isEdit
              ? "Update the listing details. Changes are visible to the public immediately."
              : "Create a new animal listing for adoption or fostering."}
          </p>
        </header>

        {error && (
          <Alert type="error" className="mt-6">
            {error}
          </Alert>
        )}

        <form
          method="post"
          action={action}
          encType="multipart/form-data"
          className="card card-body mt-6 space-y-6"
        >
          <input type="hidden" name="returnTo" value={returnTo} />

          <section>
            <h2 className="section-title">Basics</h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="animal-name" className="label">
                  Name *
                </label>
                <input
                  id="animal-name"
                  name="name"
                  type="text"
                  defaultValue={animal.name}
                  className="input"
                  maxLength={60}
                  required
                />
              </div>

              <div>
                <label htmlFor="animal-type" className="label">
                  Animal Type *
                </label>
                <select id="animal-type" name="type" defaultValue={animal.type} className="input">
                  {ANIMAL_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="animal-breed" className="label">
                  Breed
                </label>
                <input
                  id="animal-breed"
                  name="breed"
                  type="text"
                  defaultValue={animal.breed}
                  className="input"
                  maxLength={80}
                />
              </div>

              <div>
                <label htmlFor="animal-location" className="label">
                  Location *
                </label>
                <input
                  id="animal-location"
                  name="location"
                  type="text"
                  placeholder="e.g. StrayPaws Shelter, Sarajevo"
                  defaultValue={animal.location}
                  className="input"
                  minLength={2}
                  maxLength={120}
                  required
                />
              </div>
            </div>
          </section>

          <section>
            <h2 className="section-title">Characteristics</h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-3">
              <div>
                <label htmlFor="animal-age" className="label">
                  Age *
                </label>
                <input
                  id="animal-age"
                  name="age"
                  type="text"
                  placeholder="e.g. 2 years"
                  defaultValue={animal.age}
                  className="input"
                  maxLength={40}
                  required
                />
              </div>

              <div>
                <label htmlFor="animal-gender" className="label">
                  Gender *
                </label>
                <select
                  id="animal-gender"
                  name="gender"
                  defaultValue={animal.gender}
                  className="input"
                >
                  {ANIMAL_GENDERS.map((gender) => (
                    <option key={gender} value={gender}>
                      {gender}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="animal-size" className="label">
                  Size *
                </label>
                <select id="animal-size" name="size" defaultValue={animal.size} className="input">
                  {ANIMAL_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section>
            <h2 className="section-title">Story &amp; care</h2>
            <div className="mt-4 space-y-5">
              <div>
                <label htmlFor="animal-description" className="label">
                  Description *
                </label>
                <textarea
                  id="animal-description"
                  name="description"
                  rows={4}
                  defaultValue={animal.description}
                  className="input"
                  placeholder="Personality, background, what kind of home would suit them..."
                  minLength={5}
                  maxLength={2000}
                  required
                />
              </div>

              <div>
                <label htmlFor="animal-health" className="label">
                  Health Information
                </label>
                <textarea
                  id="animal-health"
                  name="healthInfo"
                  rows={3}
                  defaultValue={animal.healthInfo}
                  className="input"
                  placeholder="e.g. Healthy, neutered, no known issues."
                  maxLength={1000}
                />
              </div>
            </div>
          </section>

          <section>
            <h2 className="section-title">Photo</h2>
            <div className="mt-4">
              <input type="hidden" name="image" defaultValue={animal.image} />
              {animal.image && (
                <img
                  src={animal.image}
                  onError={handleImageError}
                  alt={`Current photo of ${animal.name || "the animal"}`}
                  className="mb-3 aspect-square w-full max-w-56 rounded-lg bg-green-50 object-contain"
                />
              )}
              <input
                id="animal-photo"
                name="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="input"
              />
              <p className="mt-1 text-xs text-gray-500">
                JPEG, PNG or WebP — up to 5 MB.
                {isEdit ? " Leave empty to keep the current photo." : ""}
              </p>
            </div>
          </section>

          <section>
            <h2 className="section-title">Status</h2>
            <div className="mt-4 max-w-xs">
              <label htmlFor="animal-status" className="label">
                Status
              </label>
              <select
                id="animal-status"
                name="status"
                defaultValue={animal.status}
                className="input"
              >
                {ANIMAL_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-500">
                Applications are only accepted while the status is &quot;Available&quot;.
              </p>
            </div>
          </section>

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
            <Link to="/admin/animals" className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary">
              {isEdit ? "Save Changes" : "Add Animal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AdminAnimalForm;
