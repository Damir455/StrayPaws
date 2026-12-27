const { randomUUID } = require("crypto");
const { getStore } = require("./db");
const { REPORT_STATUSES } = require("../constants");
const { HttpError } = require("../utils/validation");

function store() {
  return getStore("reports");
}

function normalizeReport(report) {
  if (!report) return null;
  return {
    id: report.id,
    userId: report.userId,
    reporterName: report.reporterName || "",
    type: report.type,
    otherType: report.otherType || "",
    location: report.location || "",
    lat: typeof report.lat === "number" && Number.isFinite(report.lat) ? report.lat : null,
    lng: typeof report.lng === "number" && Number.isFinite(report.lng) ? report.lng : null,
    condition: report.condition,
    urgency: report.urgency,
    description: report.description,
    photo: report.photo || "",
    status: REPORT_STATUSES.includes(report.status) ? report.status : "Pending",
    resolutionNote: report.resolutionNote || "",
    acceptedBy: report.acceptedBy || null,
    acceptedByName: report.acceptedByName || null,
    acceptedAt: report.acceptedAt || null,
    resolvedBy: report.resolvedBy || null,
    resolvedByName: report.resolvedByName || null,
    resolvedAt: report.resolvedAt || null,
    createdAt: report.createdAt || null,
    updatedAt: report.updatedAt || report.createdAt || null,
  };
}

/** Full report for staff and for the citizen who submitted it. */
function fullReport(report) {
  return normalizeReport(report);
}

/** Public view: strips reporter identity and staff identifiers. */
function publicReport(report) {
  const r = normalizeReport(report);
  return {
    id: r.id,
    type: r.type,
    otherType: r.otherType,
    location: r.location,
    lat: r.lat,
    lng: r.lng,
    condition: r.condition,
    urgency: r.urgency,
    description: r.description,
    photo: r.photo,
    status: r.status,
    resolutionNote: r.resolutionNote,
    acceptedAt: r.acceptedAt,
    resolvedAt: r.resolvedAt,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

function listReports({ status, urgency, type } = {}) {
  let reports = store().read().map(normalizeReport);
  if (status) reports = reports.filter((report) => report.status === status);
  if (urgency) reports = reports.filter((report) => report.urgency === urgency);
  if (type) reports = reports.filter((report) => report.type === type);
  return reports;
}

function listReportsByUser(userId) {
  return store()
    .read()
    .filter((report) => report.userId === userId)
    .map(normalizeReport);
}

function listAllReports() {
  return store().read().map(normalizeReport);
}

function findReport(id) {
  return normalizeReport(store().read().find((report) => report.id === id));
}

function createReport(user, data) {
  const now = new Date().toISOString();
  const report = {
    id: randomUUID(),
    userId: user.id,
    reporterName: user.name,
    type: data.type,
    otherType: data.otherType || "",
    location: data.location || "",
    lat: data.lat ?? null,
    lng: data.lng ?? null,
    condition: data.condition,
    urgency: data.urgency,
    description: data.description,
    photo: data.photo || "",
    status: "Pending",
    resolutionNote: "",
    acceptedBy: null,
    acceptedByName: null,
    acceptedAt: null,
    resolvedBy: null,
    resolvedByName: null,
    resolvedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  store().update((reports) => {
    reports.unshift(report);
  });
  return normalizeReport(report);
}

/** Applies a status change after checking the allowed transitions. */
function changeReportStatus(id, newStatus, actor, note, allowedTransitions) {
  const now = new Date().toISOString();

  return store().update((reports) => {
    const index = reports.findIndex((report) => report.id === id);
    if (index === -1) throw new HttpError(404, "Report not found.");
    const report = normalizeReport(reports[index]);

    if (report.status === newStatus) {
      throw new HttpError(400, `Report is already marked as "${newStatus}".`);
    }
    const allowed = allowedTransitions[report.status] || [];
    if (!allowed.includes(newStatus)) {
      throw new HttpError(
        400,
        `Cannot change report status from "${report.status}" to "${newStatus}".`
      );
    }

    report.status = newStatus;
    report.updatedAt = now;

    if (newStatus === "In Progress") {
      report.acceptedBy = actor.id;
      report.acceptedByName = actor.name;
      report.acceptedAt = now;
    }
    if (newStatus === "Rescued") {
      report.resolvedBy = actor.id;
      report.resolvedByName = actor.name;
      report.resolvedAt = now;
    }
    if (note) report.resolutionNote = note;

    reports[index] = report;
    return report;
  });
}

module.exports = {
  fullReport,
  publicReport,
  listReports,
  listReportsByUser,
  listAllReports,
  findReport,
  createReport,
  changeReportStatus,
};
