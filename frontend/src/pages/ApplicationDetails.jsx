import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import Alert from "../components/Alert";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import PageLoader from "../components/Loading";
import StatusBadge from "../components/StatusBadge";
import { APPLICATION_STATUS_FLOW } from "../constants";
import { formatDateTime, PLACEHOLDER_IMAGE, handleImageError } from "../utils/format";

const ACTION_META = {
  Approved: {
    button: "Approve",
    title: "Approve this application?",
    description:
      "Approving updates the animal's status automatically (Adopted for adoption, In Foster Care for fostering). This cannot be undone.",
    confirmLabel: "Approve Application",
    variant: "primary",
  },
  Rejected: {
    button: "Reject",
    title: "Reject this application?",
    description: "The application will be marked as Rejected. This cannot be undone.",
    confirmLabel: "Reject Application",
    variant: "danger",
  },
};

function ApplicationDetails() {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const [success, setSuccess] = useState("");
  const [actionError, setActionError] = useState("");

  const [dialog, setDialog] = useState(null);
  const [dialogError, setDialogError] = useState("");
  const [dialogLoading, setDialogLoading] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    api
      .get(`/api/applications/${encodeURIComponent(id)}`)
      .then((data) => {
        if (cancelled) return;
        setApplication(data.application);
        setLoadError("");
        setNotFound(false);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 404) setNotFound(true);
        else setLoadError(err.message || "Could not load this application.");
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

  function openDialog(targetStatus) {
    const meta = ACTION_META[targetStatus];
    setSuccess("");
    setActionError("");
    setDialogError("");
    setDialog({ targetStatus, ...meta });
  }

  function closeDialog() {
    if (dialogLoading) return;
    setDialog(null);
    setDialogError("");
  }

  async function confirmStatusChange() {
    if (!dialog) return;
    setDialogLoading(true);
    setDialogError("");
    try {
      const data = await api.patch(
        `/api/applications/${encodeURIComponent(application.id)}/status`,
        { status: dialog.targetStatus }
      );
      setApplication(data.application);
      setSuccess(`Application marked as ${data.application.status}.`);
      setDialog(null);
    } catch (err) {
      setDialogError(err.message || "Could not update the application.");
    } finally {
      setDialogLoading(false);
    }
  }

  if (loading) {
    return <PageLoader label="Loading application..." />;
  }

  if (notFound) {
    return (
      <div className="page-shell">
        <div className="container-page max-w-2xl">
          <EmptyState
            icon="📋"
            title="Application not found"
            description="This application may have been removed or the link is incorrect."
            action={
              <Link to="/applications" className="btn btn-primary">
                Back to Applications
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (loadError || !application) {
    return (
      <div className="page-shell">
        <div className="container-page max-w-2xl">
          <Alert type="error">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{loadError || "Could not load this application."}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={retryLoad}>
                Try again
              </button>
            </div>
          </Alert>
        </div>
      </div>
    );
  }

  const animal = application.animal;
  const transitions = APPLICATION_STATUS_FLOW[application.status] || [];

  return (
    <div className="page-shell">
      <div className="container-page">
        <Link to="/applications" className="link inline-flex items-center gap-1">
          ← Back to Applications
        </Link>

        <header className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="eyebrow">Application review</p>
            <h1 className="page-title mt-1">
              {application.type} Application — {application.animalName}
            </h1>
            <p className="mt-2 text-gray-600">
              Submitted {formatDateTime(application.createdAt)} by{" "}
              <span className="font-semibold text-gray-800">{application.name}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={application.type} />
            <StatusBadge status={application.status} />
          </div>
        </header>

        {success && (
          <Alert type="success" className="mt-6" onClose={() => setSuccess("")}>
            {success}
          </Alert>
        )}
        {actionError && (
          <Alert type="error" className="mt-6" onClose={() => setActionError("")}>
            {actionError}
          </Alert>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-6">
            <section className="card card-body" aria-labelledby="applicant-heading">
              <h2 id="applicant-heading" className="section-title">
                Applicant
              </h2>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Full name
                  </dt>
                  <dd className="mt-0.5 font-medium text-gray-800">{application.name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Email
                  </dt>
                  <dd className="mt-0.5 break-words">
                    <a href={`mailto:${application.email}`} className="link">
                      {application.email}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Phone
                  </dt>
                  <dd className="mt-0.5 font-medium text-gray-800">
                    {application.phone ? (
                      <a href={`tel:${application.phone}`} className="link">
                        {application.phone}
                      </a>
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Application type
                  </dt>
                  <dd className="mt-0.5">
                    <StatusBadge status={application.type} />
                  </dd>
                </div>
              </dl>

              <div className="mt-5">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                  Reason for applying
                </h3>
                <p className="mt-1.5 whitespace-pre-line leading-relaxed text-gray-700">
                  {application.reason}
                </p>
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <section className="card card-body" aria-labelledby="actions-heading">
              <h2 id="actions-heading" className="section-title">
                Review actions
              </h2>

              {transitions.length === 0 ? (
                <p className="mt-3 rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-600">
                  This application is <strong>{application.status}</strong> and has no further
                  actions available.
                </p>
              ) : (
                <>
                  <p className="mt-1 text-sm text-gray-600">
                    Current status: <strong>{application.status}</strong>. Choose the next step:
                  </p>
                  <div className="mt-4 flex flex-col gap-2">
                    {transitions.map((targetStatus) => {
                      const meta = ACTION_META[targetStatus];
                      if (!meta) return null;
                      const isDanger = meta.variant === "danger";
                      return (
                        <button
                          key={targetStatus}
                          type="button"
                          className={`btn w-full ${isDanger ? "btn-danger-outline" : "btn-primary"}`}
                          onClick={() => openDialog(targetStatus)}
                        >
                          {meta.button}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </section>

            {animal && (
              <section className="card overflow-hidden" aria-labelledby="animal-heading">
                <img
                  src={animal.image || PLACEHOLDER_IMAGE}
                  onError={handleImageError}
                  alt={`${animal.name}, a ${String(animal.type).toLowerCase()}`}
                  className="h-40 w-full object-cover"
                />
                <div className="card-body">
                  <h2 id="animal-heading" className="section-title">
                    {animal.name}
                  </h2>
                  <p className="mt-0.5 text-sm text-gray-500">
                    {[animal.type, animal.breed].filter(Boolean).join(" • ")}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <StatusBadge status={animal.status} />
                    {animal.archived && <StatusBadge status="Archived" />}
                  </div>
                  <Link
                    to={animal.archived ? "/admin/animals" : `/animal/${animal.id}`}
                    className="link mt-4 inline-block text-sm"
                  >
                    {animal.archived ? "View in Manage Animals →" : "View animal listing →"}
                  </Link>
                </div>
              </section>
            )}

            <section className="card card-body" aria-labelledby="meta-heading">
              <h2 id="meta-heading" className="section-title">
                Details
              </h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500">Submitted</dt>
                  <dd className="text-right text-gray-700">{formatDateTime(application.createdAt)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500">Last updated</dt>
                  <dd className="text-right text-gray-700">{formatDateTime(application.updatedAt)}</dd>
                </div>
              </dl>
            </section>
          </div>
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
        onConfirm={confirmStatusChange}
        onClose={closeDialog}
      />
    </div>
  );
}

export default ApplicationDetails;
