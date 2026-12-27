const applicationsService = require("../services/applications");
const animalsService = require("../services/animals");
const { isStaff } = require("../middleware/auth");
const {
  APPLICATION_TYPES,
  APPLICATION_STATUSES,
  APPLICATION_TRANSITIONS,
} = require("../constants");
const { HttpError, createValidator } = require("../utils/validation");
const { isFormSubmission, redirectAfterForm } = require("../utils/forms");

/** Attaches a short snapshot of the related animal to an application. */
function withAnimal(application) {
  const animal = animalsService.findAnimal(application.animalId);
  return {
    ...applicationsService.normalizeApplication(application),
    animal: animalsService.summary(animal),
  };
}

function unavailableMessage(animal) {
  if (animal.archived) return "This animal listing is no longer available.";
  if (animal.status === "Adopted") return `${animal.name} has already been adopted.`;
  if (animal.status === "In Foster Care") return `${animal.name} is currently in foster care.`;
  return `${animal.name} is not currently accepting applications.`;
}

function createApplication(req, res) {
  const validator = createValidator(req.body);
  const animalId = validator.string("animalId", { required: true, max: 100, label: "Animal" });
  const type = validator.enum("type", APPLICATION_TYPES, {
    required: true,
    label: "Application type",
  });
  const reason = validator.string("reason", {
    required: true,
    min: 10,
    max: 2000,
    label: "Reason",
  });
  const phone = validator.phone("phone", { required: true, label: "Phone number" });
  const name = validator.has("name")
    ? validator.string("name", { required: true, min: 2, max: 80, label: "Full name" })
    : req.user.name;
  const email = validator.has("email")
    ? validator.email("email", { required: true })
    : req.user.email;
  validator.throwIfInvalid("Please complete all required fields correctly.");

  const animal = animalsService.findAnimal(animalId);
  if (!animal) throw new HttpError(404, "Animal not found.");

  if (!animalsService.isAvailableForApplications(animal)) {
    throw new HttpError(409, unavailableMessage(animal));
  }

  const duplicate = applicationsService.findActiveDuplicate(req.user.id, animal.id);
  if (duplicate) {
    throw new HttpError(
      409,
      `You already have an active application for ${animal.name}. You can track it from your profile.`
    );
  }

  const application = applicationsService.createApplication(req.user, animal, {
    name,
    email,
    phone,
    type,
    reason,
  });

  const message = "Application submitted successfully!";
  if (isFormSubmission(req)) {
    return redirectAfterForm(res, "/profile", {
      success: `${message} You can track its status under My Applications.`,
    });
  }

  res.status(201).json({
    message,
    application: withAnimal(application),
  });
}

function listMyApplications(req, res) {
  const applications = applicationsService
    .listApplicationsByUser(req.user.id)
    .map(withAnimal)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  res.json({ applications });
}

function listApplications(req, res) {
  const { status, type, animalId } = req.query;
  if (status && !APPLICATION_STATUSES.includes(status)) {
    throw new HttpError(400, "Invalid application status filter.");
  }
  if (type && !APPLICATION_TYPES.includes(type)) {
    throw new HttpError(400, "Invalid application type filter.");
  }
  const search =
    typeof req.query.search === "string" ? req.query.search.trim().slice(0, 100) : "";

  const applications = applicationsService
    .listApplications({ status, type, animalId, search })
    .map(withAnimal)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  res.json({ applications });
}

function getApplication(req, res) {
  const application = applicationsService.findApplication(req.params.id);
  if (!application) throw new HttpError(404, "Application not found.");

  if (!isStaff(req.user) && application.userId !== req.user.id) {
    throw new HttpError(403, "You do not have permission to view this application.");
  }

  res.json({ application: withAnimal(application) });
}

function updateApplicationStatus(req, res) {
  const validator = createValidator(req.body);
  const status = validator.enum("status", APPLICATION_STATUSES, {
    required: true,
    label: "Application status",
  });
  validator.throwIfInvalid();

  const application = applicationsService.findApplication(req.params.id);
  if (!application) throw new HttpError(404, "Application not found.");

  applicationsService.assertTransition(application, status, APPLICATION_TRANSITIONS);

  if (status === "Approved") {
    const animal = animalsService.findAnimal(application.animalId);
    if (!animal) {
      throw new HttpError(409, "The animal for this application no longer exists.");
    }
    if (animal.archived) {
      throw new HttpError(409, "This animal listing has been archived and cannot be approved.");
    }
    if (animal.status === "Adopted") {
      throw new HttpError(409, `${animal.name} has already been adopted.`);
    }
    if (animal.status === "In Foster Care") {
      throw new HttpError(409, `${animal.name} is already in foster care.`);
    }
    const nextAnimalStatus = application.type === "Adoption" ? "Adopted" : "In Foster Care";
    animalsService.setAnimalStatus(animal.id, nextAnimalStatus);
  }

  const updated = applicationsService.changeApplicationStatus(req.params.id, status);

  res.json({
    message: "Application status updated successfully!",
    application: withAnimal(updated),
  });
}

module.exports = {
  createApplication,
  listMyApplications,
  listApplications,
  getApplication,
  updateApplicationStatus,
};
