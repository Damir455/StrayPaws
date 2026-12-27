import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/useAuth";
import Alert from "../components/Alert";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import MapLink from "../components/MapLink";
import PageLoader from "../components/Loading";
import StatusBadge from "../components/StatusBadge";
import {
  REPORT_STATUSES,
  REPORT_STATUS_FLOW,
  REPORT_URGENCIES,
  STAFF_ROLES,
} from "../constants";
import { formatDateTime, reportTypeLabel } from "../utils/format";

function buttonLabel(targetStatus) {
  if (targetStatus === "In Progress") return "Accept Report";
  if (targetStatus === "Rescued") return "Mark as Rescued";
  if (targetStatus === "Rejected") return "Reject";
  return targetStatus;
}

function buttonClass(targetStatus) {
  if (targetStatus === "Rejected") return "btn btn-danger-outline btn-sm";
  return "btn btn-primary btn-sm";
}

function actionMeta(report, targetStatus) {
  const type = reportTypeLabel(report || {}).toLowerCase() || "animal";
  const where = report.location || "a location pinned on the map";

  if (targetStatus === "In Progress") {
    return {
      title: "Accept this report?",
      description: `You are accepting the report for the ${type} in ${where}. It will be marked as "In Progress".`,
      confirmLabel: "Accept Report",
      variant: "primary",
      noteLabel: "Resolution note (optional)",
    };
  }

  if (targetStatus === "Rescued") {
    return {
      title: "Mark as rescued?",
      description: `Confirm that the ${type} in ${where} has been rescued. This is the final status for a rescue.`,
      confirmLabel: "Mark as Rescued",
      variant: "primary",
      noteLabel: "Resolution note (optional)",
      notePlaceholder: "e.g. Rescued and taken to the vet clinic.",
    };
  }

  if (targetStatus === "Rejected") {
    return {
      title: "Reject this report?",
      description:
        "The report will be closed and cannot be reopened later. Only reject reports that are duplicates or cannot be acted on.",
      confirmLabel: "Reject Report",
      variant: "danger",
      noteLabel: "Reason / resolution note (optional)",
      notePlaceholder: "e.g. Duplicate report or unable to locate the animal.",
    };
  }

  return { title: "Update report status?", description: "", confirmLabel: targetStatus, variant: "primary" };
}

function ActiveReports() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [urgencyFilter, setUrgencyFilter] = useState("All");

  const [actionSuccess, setActionSuccess] = useState("");

  const [dialog, setDialog] = useState(null);
  const [dialogNote, setDialogNote] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [dialogLoading, setDialogLoading] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);

  const isStaff = Boolean(user && STAFF_ROLES.includes(user.role));

  useEffect(() => {
    let cancelled = false;

    api
      .get("/api/reports")
      .then((data) => {
        if (cancelled) return;
        setReports(data.reports || []);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load reports.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function retryLoad() {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  const filteredReports = reports.filter(
    (report) =>
      (statusFilter === "All" || report.status === statusFilter) &&
      (urgencyFilter === "All" || report.urgency === urgencyFilter)
  );

  function openActionDialog(report, targetStatus) {
    setActionSuccess("");
    setDialogError("");
    setDialogNote("");
    setDialog({ report, targetStatus, ...actionMeta(report, targetStatus) });
  }

  function closeDialog() {
    if (dialogLoading) return;
    setDialog(null);
    setDialogNote("");
    setDialogError("");
  }

  async function confirmAction() {
    if (!dialog) return;
    setDialogLoading(true);
    setDialogError("");

    try {
      const payload = { status: dialog.targetStatus };
      if (dialogNote.trim()) payload.resolutionNote = dialogNote.trim();

      const data = await api.patch(`/api/reports/${dialog.report.id}/status`, payload);
      setReports((previous) =>
        previous.map((report) => (report.id === data.report.id ? data.report : report))
      );
      setActionSuccess(`Report updated: ${data.report.status}.`);
      setDialog(null);
      setDialogNote("");
    } catch (err) {
      setDialogError(err.message || "Could not update the report. Please try again.");
    } finally {
      setDialogLoading(false);
    }
  }

  if (loading) {
    return <PageLoader label="Loading reports..." />;
  }

  return (
    <div className="page-shell">
      <div className="container-page max-w-4xl">
        <header className="text-center">
          <h1 className="page-title">Active Reports</h1>
          <p className="mt-3 text-gray-600">
            Help animals in need and follow their rescue progress.
          </p>
        </header>

        {error && (
          <Alert type="error" className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={retryLoad}>
                Try again
              </button>
            </div>
          </Alert>
        )}

        {actionSuccess && (
          <Alert type="success" className="mt-6" onClose={() => setActionSuccess("")}>
            {actionSuccess}
          </Alert>
        )}

        <div className="card card-body mt-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="report-status-filter" className="label">
                Filter by status
              </label>
              <select
                id="report-status-filter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="input"
              >
                <option value="All">All Reports</option>
                {REPORT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="report-urgency-filter" className="label">
                Filter by urgency
              </label>
              <select
                id="report-urgency-filter"
                value={urgencyFilter}
                onChange={(event) => setUrgencyFilter(event.target.value)}
                className="input"
              >
                <option value="All">All urgency levels</option>
                {REPORT_URGENCIES.map((urgency) => (
                  <option key={urgency} value={urgency}>
                    {urgency}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600" aria-live="polite">
            Showing {filteredReports.length} of {reports.length}{" "}
            {reports.length === 1 ? "report" : "reports"}
          </p>
        </div>

        {!isStaff && (
          <p className="mt-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-900">
            Volunteers and Shelter administrators can accept reports and update their status.{" "}
            {!user && (
              <Link to="/login" className="link">
                Sign in
              </Link>
            )}
          </p>
        )}

        <div className="mt-6 space-y-5">
          {filteredReports.map((report) => {
            const transitions = isStaff ? REPORT_STATUS_FLOW[report.status] || [] : [];
            return (
              <article key={report.id} className="card card-body">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold text-green-900">
                      {reportTypeLabel(report)}
                      <span className="ml-2 text-base font-medium text-gray-500">
                        • {report.condition}
                      </span>
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={report.urgency} />
                    <StatusBadge status={report.status} />
                  </div>
                </div>

                <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="inline font-semibold text-gray-700">Location: </dt>
                    <dd className="inline text-gray-600">
                      {report.location || "Pinned on map"}
                      <MapLink
                        location={report.location}
                        lat={report.lat}
                        lng={report.lng}
                        className="ml-3 align-middle"
                      />
                    </dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold text-gray-700">Submitted: </dt>
                    <dd className="inline text-gray-600">{formatDateTime(report.createdAt)}</dd>
                  </div>
                  {isStaff && report.reporterName && (
                    <div>
                      <dt className="inline font-semibold text-gray-700">Reported by: </dt>
                      <dd className="inline text-gray-600">{report.reporterName}</dd>
                    </div>
                  )}
                  {isStaff && report.acceptedByName && (
                    <div>
                      <dt className="inline font-semibold text-gray-700">Handled by: </dt>
                      <dd className="inline text-gray-600">{report.acceptedByName}</dd>
                    </div>
                  )}
                </dl>

                <p className="mt-3 whitespace-pre-line leading-relaxed text-gray-700">
                  {report.description}
                </p>

                {report.photo && (
                  <div className="mt-4 aspect-[3/4] w-full max-w-[240px] overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                    <img
                      src={report.photo}
                      alt={`Photo attached to the ${(reportTypeLabel(report) || "animal").toLowerCase()} report`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                {report.resolutionNote && (
                  <div className="mt-4 rounded-lg border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-900">
                    <p className="font-semibold">Resolution note</p>
                    <p className="mt-1 whitespace-pre-line">{report.resolutionNote}</p>
                  </div>
                )}

                {report.status === "Rescued" && (
                  <p className="mt-4 font-semibold text-green-700">
                    ✅ Successfully rescued{report.resolvedAt ? ` on ${formatDateTime(report.resolvedAt)}` : ""}!
                  </p>
                )}

                {transitions.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                    {transitions.map((targetStatus) => (
                      <button
                        key={targetStatus}
                        type="button"
                        className={buttonClass(targetStatus)}
                        onClick={() => openActionDialog(report, targetStatus)}
                      >
                        {buttonLabel(targetStatus)}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            );
          })}

          {filteredReports.length === 0 && (
            <EmptyState
              icon="📭"
              title="No reports found"
              description={
                reports.length === 0
                  ? "There are no animal reports right now."
                  : "No reports match the selected filters. Try a different status or urgency."
              }
              action={
                (statusFilter !== "All" || urgencyFilter !== "All") && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setStatusFilter("All");
                      setUrgencyFilter("All");
                    }}
                  >
                    Clear filters
                  </button>
                )
              }
            />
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
        note={
          dialog?.noteLabel
            ? {
                value: dialogNote,
                onChange: setDialogNote,
                label: dialog.noteLabel,
                placeholder: dialog.notePlaceholder,
                maxLength: 1000,
              }
            : null
        }
        onConfirm={confirmAction}
        onClose={closeDialog}
      />
    </div>
  );
}

export default ActiveReports;
