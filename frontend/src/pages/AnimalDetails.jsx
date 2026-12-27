import { useEffect, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/useAuth";
import Alert from "../components/Alert";
import EmptyState from "../components/EmptyState";
import PageLoader from "../components/Loading";
import StatusBadge from "../components/StatusBadge";
import { ACTIVE_APPLICATION_STATUSES, APPLICATION_TYPES } from "../constants";
import { PLACEHOLDER_IMAGE, handleImageError } from "../utils/format";

function DetailRow({ label, value }) {
  return (
    <div className="rounded-lg bg-gray-50 px-3 py-2">
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-gray-800">{value || "—"}</dd>
    </div>
  );
}

function AnimalDetails() {
  const { id } = useParams();
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const error = searchParams.get("error");
  // Return to the filtered list the visitor came from (e.g. /adoption?type=Dog).
  const from = location.state?.from;
  const backTo =
    typeof from === "string" && (from === "/adoption" || from.startsWith("/adoption?"))
      ? from
      : "/adoption";

  const [animal, setAnimal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);
  const [myApplications, setMyApplications] = useState([]);

  useEffect(() => {
    let cancelled = false;

    api
      .get(`/api/animals/${encodeURIComponent(id)}`)
      .then((data) => {
        if (cancelled) return;
        setAnimal(data.animal);
        setLoadError("");
        setNotFound(false);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 404) {
          setNotFound(true);
          setAnimal(null);
        } else {
          setLoadError(err.message || "Could not load this animal.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  function retryLoad() {
    setLoading(true);
    setLoadError("");
    setNotFound(false);
    setReloadKey((key) => key + 1);
  }

  // Find out whether this user already has an active application for the animal.
  useEffect(() => {
    if (!user || !animal) return undefined;
    let cancelled = false;
    api
      .get("/api/applications/mine")
      .then((data) => {
        if (!cancelled) setMyApplications(data.applications || []);
      })
      .catch(() => {
        // Non-critical: the backend still prevents duplicates on submit.
      });
    return () => {
      cancelled = true;
    };
  }, [user, animal]);

  if (loading || authLoading) {
    return <PageLoader label="Loading animal details..." />;
  }

  if (notFound) {
    return (
      <div className="page-shell">
        <div className="container-page max-w-2xl">
          <EmptyState
            icon="🐾"
            title="Animal not found"
            description="This animal may have been removed or the link is incorrect."
            action={
              <Link to="/adoption" className="btn btn-primary">
                Browse Animals
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (loadError || !animal) {
    return (
      <div className="page-shell">
        <div className="container-page max-w-2xl">
          <Alert type="error">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{loadError || "Could not load this animal."}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={retryLoad}>
                Try again
              </button>
            </div>
          </Alert>
        </div>
      </div>
    );
  }

  const canApply = !animal.archived && animal.status === "Available";
  const activeApplication = myApplications.find(
    (application) =>
      application.animalId === animal.id &&
      ACTIVE_APPLICATION_STATUSES.includes(application.status)
  );

  let unavailableReason = "";
  if (animal.archived) unavailableReason = "This listing has been archived.";
  else if (animal.status === "Adopted") unavailableReason = `${animal.name} has already been adopted.`;
  else if (animal.status === "In Foster Care") unavailableReason = `${animal.name} is currently in foster care.`;
  else if (animal.status !== "Available") unavailableReason = `${animal.name} is not currently accepting applications.`;

  return (
    <div className="page-shell">
      <div className="container-page">
        <Link to={backTo} className="link inline-flex items-center gap-1">
          ← Back to Animals
        </Link>

        {error && (
          <Alert type="error" className="mt-4">
            {error}
          </Alert>
        )}

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_1fr]">
          {/* Animal information */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-center bg-green-50">
              <img
                src={animal.image || PLACEHOLDER_IMAGE}
                onError={handleImageError}
                alt={`${animal.name}, a ${animal.type.toLowerCase()}`}
                className="aspect-square w-full object-contain"
              />
            </div>

            <div className="p-5 sm:p-6">
              <h1 className="text-3xl font-bold text-green-900 sm:text-4xl">{animal.name}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={animal.status} />
                {animal.archived && <StatusBadge status="Archived" />}
                {canApply && (
                  <span className="text-sm text-gray-500">Accepting applications</span>
                )}
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <DetailRow label="Type" value={animal.type} />
                <DetailRow label="Breed" value={animal.breed} />
                <DetailRow label="Age" value={animal.age} />
                <DetailRow label="Gender" value={animal.gender} />
                <DetailRow label="Size" value={animal.size} />
                <DetailRow label="Location" value={animal.location} />
              </dl>

              <div className="mt-5">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                  About {animal.name}
                </h2>
                <p className="mt-1.5 whitespace-pre-line leading-relaxed text-gray-700">
                  {animal.description}
                </p>
              </div>

              <div className="mt-5 rounded-lg border border-green-100 bg-green-50/60 p-4">
                <h3 className="text-sm font-semibold text-green-900">🩺 Health information</h3>
                <p className="mt-1 text-sm text-gray-700">
                  {animal.healthInfo || "No health notes provided."}
                </p>
              </div>
            </div>
          </div>

          {/* Application panel */}
          <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            {animal.archived && (
              <Alert type="warning">This listing has been archived and is not visible to the public.</Alert>
            )}

            <div className="card card-body">
              <h2 className="section-title">Apply for {animal.name}</h2>
              <p className="mt-1 text-sm text-gray-600">
                Adoption gives {animal.name} a permanent home. Fostering provides temporary care
                until a forever home is found.
              </p>

              <div className="mt-4 space-y-3">
                {!canApply && (
                  <Alert type="info">
                    {unavailableReason} New applications are disabled while this is the case.
                  </Alert>
                )}

                {canApply && !user && (
                  <Alert type="info">
                    <p>Sign in to your StrayPaws account to submit an application.</p>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <Link
                        to="/login"
                        state={{ from: `/animal/${animal.id}` }}
                        className="btn btn-primary btn-sm"
                      >
                        Login
                      </Link>
                      <Link to="/register" className="btn btn-secondary btn-sm">
                        Register
                      </Link>
                    </div>
                  </Alert>
                )}

                {canApply && user && activeApplication && (
                  <Alert type="info">
                    You already have an active {activeApplication.type.toLowerCase()} application
                    for {animal.name} ({activeApplication.status}). You can track its status on
                    your profile.
                  </Alert>
                )}

                {canApply && user && !activeApplication && (
                  <form method="post" action="/api/applications" className="space-y-4">
                    <input type="hidden" name="returnTo" value={`/animal/${animal.id}`} />
                    <input type="hidden" name="animalId" value={animal.id} />

                    <div>
                      <label htmlFor="applicant-name" className="label">
                        Full Name
                      </label>
                      <input
                        id="applicant-name"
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

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                      <div>
                        <label htmlFor="applicant-email" className="label">
                          Email
                        </label>
                        <input
                          id="applicant-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          defaultValue={user.email || ""}
                          className="input"
                          required
                        />
                      </div>

                      <div>
                        <label htmlFor="applicant-phone" className="label">
                          Phone Number
                        </label>
                        <input
                          id="applicant-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          placeholder="+387 61 123 456"
                          defaultValue={user.phone || ""}
                          className="input"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="application-type" className="label">
                        Application Type
                      </label>
                      <select
                        id="application-type"
                        name="type"
                        defaultValue="Adoption"
                        className="input"
                      >
                        {APPLICATION_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="application-reason" className="label">
                        Why would you like to adopt or foster {animal.name}?
                      </label>
                      <textarea
                        id="application-reason"
                        name="reason"
                        rows={5}
                        placeholder="Tell us about your home, experience with animals and why this pet is a good fit..."
                        className="input"
                        minLength={10}
                        maxLength={2000}
                        required
                      />
                    </div>

                    <button type="submit" className="btn btn-primary w-full">
                      Submit Application
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AnimalDetails;
