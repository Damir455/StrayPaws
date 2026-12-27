const reportsService = require("../services/reports");
const { isStaff } = require("../middleware/auth");
const {
  REPORT_TYPES,
  REPORT_CONDITIONS,
  REPORT_URGENCIES,
  REPORT_STATUSES,
  REPORT_TRANSITIONS,
} = require("../constants");
const { HttpError, createValidator } = require("../utils/validation");
const { saveUploadedImage } = require("../utils/uploads");
const { isFormSubmission, redirectAfterForm } = require("../utils/forms");

function listReports(req, res) {
  const { status, urgency, type } = req.query;
  if (status && !REPORT_STATUSES.includes(status)) {
    throw new HttpError(400, "Invalid report status filter.");
  }
  if (urgency && !REPORT_URGENCIES.includes(urgency)) {
    throw new HttpError(400, "Invalid urgency filter.");
  }
  if (type && !REPORT_TYPES.includes(type)) {
    throw new HttpError(400, "Invalid report type filter.");
  }

  const reports = reportsService.listReports({ status, urgency, type });
  const view = isStaff(req.user)
    ? reports.map(reportsService.fullReport)
    : reports.map(reportsService.publicReport);

  res.json({ reports: view });
}

function listMyReports(req, res) {
  const reports = reportsService.listReportsByUser(req.user.id).map(reportsService.fullReport);
  res.json({ reports });
}

function getReport(req, res) {
  const report = reportsService.findReport(req.params.id);
  if (!report) throw new HttpError(404, "Report not found.");
  if (!isStaff(req.user) && report.userId !== req.user.id) {
    throw new HttpError(403, "You do not have permission to view this report.");
  }
  res.json({ report: reportsService.fullReport(report) });
}

async function createReport(req, res) {
  const validator = createValidator(req.body);
  const type = validator.enum("type", REPORT_TYPES, { required: true, label: "Animal type" });
  // When the citizen picks "Other", ask them to write which kind of animal it
  // is (e.g. Ferret). Any other type simply stores an empty otherType.
  const otherType =
    type === "Other"
      ? validator.string("otherType", {
          required: true,
          min: 2,
          max: 60,
          label: "Other animal type",
        })
      : "";
  // A report needs a text location or a map pin (or both). The pin is optional
  // and is stored as latitude/longitude so it also works where there are no streets.
  const rawLat = req.body.lat;
  const rawLng = req.body.lng;
  const hasValue = (raw) => raw !== undefined && raw !== null && String(raw).trim() !== "";
  const pinGiven = hasValue(rawLat) || hasValue(rawLng);

  const location = validator.string("location", {
    required: false,
    min: 3,
    max: 160,
    label: "Location",
  });
  if (!pinGiven && !location) {
    validator.addError("location", "Please enter a location or drop a pin on the map.");
  }

  const lat = validator.number("lat", { min: -90, max: 90, label: "Latitude" });
  const lng = validator.number("lng", { min: -180, max: 180, label: "Longitude" });
  if (pinGiven) {
    if (lat === undefined) validator.addError("lat", "Map pin needs both a latitude and a longitude.");
    if (lng === undefined) validator.addError("lng", "Map pin needs both a latitude and a longitude.");
  }
  const condition = validator.enum("condition", REPORT_CONDITIONS, {
    required: true,
    label: "Animal condition",
  });
  const urgency = validator.enum("urgency", REPORT_URGENCIES, {
    required: true,
    label: "Urgency",
  });
  // A report needs at least one of: a description or a photo. A description
  // alone must be at least 5 characters; next to a photo it is optional.
  // The HTML form sends the photo as a multipart file ("photo"); JSON clients
  // send a photo URL string instead.
  const bodyPhoto = validator.imageReference("photo", { label: "Photo" });
  const hasPhoto = Boolean(req.file) || Boolean(bodyPhoto);
  const description = validator.string("description", {
    required: false,
    min: hasPhoto ? 1 : 5,
    max: 2000,
    label: "Description",
  });
  if (!hasPhoto && !description) {
    validator.addError(
      "description",
      "Please add a description (at least 5 characters) or attach a photo."
    );
  }
  validator.throwIfInvalid("Please complete all required fields correctly.");

  const photo = req.file ? await saveUploadedImage(req.file) : bodyPhoto || "";

  const report = reportsService.createReport(req.user, {
    type,
    otherType: otherType || "",
    location: location || "",
    lat: lat ?? null,
    lng: lng ?? null,
    condition,
    urgency,
    description: description || "",
    photo,
  });

  const message = "Report submitted successfully!";
  if (isFormSubmission(req)) {
    return redirectAfterForm(res, "/profile", {
      success: `${message} You can follow its progress under My Reports.`,
    });
  }

  res.status(201).json({
    message,
    report: reportsService.fullReport(report),
  });
}

function updateReportStatus(req, res) {
  const validator = createValidator(req.body);
  const status = validator.enum("status", REPORT_STATUSES, {
    required: true,
    label: "Report status",
  });
  const resolutionNote = validator.optionalString("resolutionNote", {
    max: 1000,
    label: "Resolution note",
  });
  validator.throwIfInvalid();

  const report = reportsService.changeReportStatus(
    req.params.id,
    status,
    req.user,
    resolutionNote || undefined,
    REPORT_TRANSITIONS
  );

  res.json({
    message: "Report status updated successfully!",
    report: reportsService.fullReport(report),
  });
}

module.exports = {
  listReports,
  listMyReports,
  getReport,
  createReport,
  updateReportStatus,
};
