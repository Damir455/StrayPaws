const { randomUUID } = require("crypto");
const { getStore } = require("./db");
const { APPLICATION_STATUSES, ACTIVE_APPLICATION_STATUSES } = require("../constants");
const { HttpError } = require("../utils/validation");

function store() {
  return getStore("applications");
}

/** Maps legacy statuses from older data files onto the simplified workflow. */
function normalizeStatus(status) {
  if (APPLICATION_STATUSES.includes(status)) return status;
  if (status === "Completed") return "Approved";
  return "Pending";
}

function normalizeApplication(application) {
  if (!application) return null;
  const createdAt = application.createdAt || null;
  return {
    id: application.id,
    userId: application.userId,
    animalId: application.animalId,
    animalName: application.animalName || "",
    animalType: application.animalType || "",
    name: application.name || "",
    email: application.email || "",
    phone: application.phone || "",
    type: application.type,
    reason: application.reason || "",
    status: normalizeStatus(application.status),
    createdAt,
    updatedAt: application.updatedAt || createdAt,
  };
}

function listApplications({ status, type, animalId, search } = {}) {
  let applications = store().read().map(normalizeApplication);
  if (status) applications = applications.filter((a) => a.status === status);
  if (type) applications = applications.filter((a) => a.type === type);
  if (animalId) applications = applications.filter((a) => a.animalId === animalId);
  if (search) {
    const needle = search.toLowerCase();
    applications = applications.filter((a) =>
      [a.name, a.email, a.animalName, a.phone].join(" ").toLowerCase().includes(needle)
    );
  }
  return applications;
}

function listApplicationsByUser(userId) {
  return store()
    .read()
    .filter((application) => application.userId === userId)
    .map(normalizeApplication);
}

function listAllApplications() {
  return store().read().map(normalizeApplication);
}

function findApplication(id) {
  return normalizeApplication(store().read().find((application) => application.id === id));
}

function findActiveDuplicate(userId, animalId) {
  return (
    store()
      .read()
      .map(normalizeApplication)
      .find(
        (application) =>
          application.userId === userId &&
          application.animalId === animalId &&
          ACTIVE_APPLICATION_STATUSES.includes(application.status)
      ) || null
  );
}

function createApplication(user, animal, data) {
  const now = new Date().toISOString();
  const application = {
    id: randomUUID(),
    userId: user.id,
    animalId: animal.id,
    animalName: animal.name,
    animalType: animal.type,
    name: data.name,
    email: data.email,
    phone: data.phone,
    type: data.type,
    reason: data.reason,
    status: "Pending",
    createdAt: now,
    updatedAt: now,
  };

  store().update((applications) => {
    applications.unshift(application);
  });
  return normalizeApplication(application);
}

function assertTransition(application, newStatus, allowedTransitions) {
  if (application.status === newStatus) {
    throw new HttpError(400, `Application is already marked as "${newStatus}".`);
  }
  const allowed = allowedTransitions[application.status] || [];
  if (!allowed.includes(newStatus)) {
    throw new HttpError(
      400,
      `Cannot change application status from "${application.status}" to "${newStatus}".`
    );
  }
}

/** Sets a status that the controller has already validated with assertTransition. */
function changeApplicationStatus(id, newStatus) {
  const updated = store().update((applications) => {
    const index = applications.findIndex((application) => application.id === id);
    if (index === -1) throw new HttpError(404, "Application not found.");
    const application = normalizeApplication(applications[index]);
    application.status = newStatus;
    application.updatedAt = new Date().toISOString();
    applications[index] = application;
    return application;
  });
  return normalizeApplication(updated);
}

module.exports = {
  normalizeApplication,
  listApplications,
  listApplicationsByUser,
  listAllApplications,
  findApplication,
  findActiveDuplicate,
  createApplication,
  assertTransition,
  changeApplicationStatus,
};
