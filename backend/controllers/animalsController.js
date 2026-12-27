const animalsService = require("../services/animals");
const { isStaff } = require("../middleware/auth");
const {
  ANIMAL_TYPES,
  ANIMAL_GENDERS,
  ANIMAL_SIZES,
  ANIMAL_STATUSES,
} = require("../constants");
const { HttpError, createValidator } = require("../utils/validation");
const { saveUploadedImage } = require("../utils/uploads");
const { isFormSubmission, redirectAfterForm } = require("../utils/forms");

function queryString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function buildAnimalData(body, { partial }) {
  const validator = createValidator(body);
  const data = {};
  const should = (field) => (partial ? validator.has(field) : true);

  if (should("name")) {
    data.name = validator.string("name", { required: true, min: 1, max: 60, label: "Name" });
  }
  if (should("type")) {
    data.type = validator.enum("type", ANIMAL_TYPES, { required: true, label: "Animal type" });
  }
  if (should("breed")) {
    const breed = validator.optionalString("breed", { max: 80, label: "Breed" });
    data.breed = breed || "";
  }
  if (should("age")) {
    data.age = validator.string("age", { required: true, min: 1, max: 40, label: "Age" });
  }
  if (should("gender")) {
    data.gender = validator.enum("gender", ANIMAL_GENDERS, { required: true, label: "Gender" });
  }
  if (should("size")) {
    data.size = validator.enum("size", ANIMAL_SIZES, { required: true, label: "Size" });
  }
  if (should("location")) {
    data.location = validator.string("location", { required: true, min: 2, max: 120, label: "Location" });
  }
  if (should("description")) {
    data.description = validator.string("description", {
      required: true,
      min: 5,
      max: 2000,
      label: "Description",
    });
  }
  if (should("healthInfo")) {
    const healthInfo = validator.optionalString("healthInfo", { max: 1000, label: "Health information" });
    data.healthInfo = healthInfo || "";
  }
  if (should("image")) {
    const image = validator.imageReference("image", { label: "Photo" });
    data.image = image || "";
  }
  if (should("status")) {
    const status = validator.enum("status", ANIMAL_STATUSES, { label: "Status" });
    data.status = status || "Available";
  }

  validator.throwIfInvalid();
  return data;
}

function listAnimals(req, res) {
  const { type, status, includeArchived } = req.query;
  const search = queryString(req.query.search).slice(0, 100);
  const staff = isStaff(req.user);

  if (type && !ANIMAL_TYPES.includes(type)) {
    throw new HttpError(400, "Invalid animal type filter.");
  }
  if (status && !ANIMAL_STATUSES.includes(status)) {
    throw new HttpError(400, "Invalid status filter.");
  }

  const animals = animalsService.listAnimals({
    includeArchived: includeArchived === "true" && staff,
    filters: {
      search,
      type,
      // Status filtering is only offered to staff in the admin table.
      status: staff ? status : undefined,
    },
  });

  res.json({ animals });
}

function getAnimal(req, res) {
  const animal = animalsService.findAnimal(req.params.id);
  if (!animal || (animal.archived && !isStaff(req.user))) {
    throw new HttpError(404, "Animal not found.");
  }
  res.json({ animal });
}

async function createAnimal(req, res) {
  const data = buildAnimalData(req.body, { partial: false });

  // The HTML form sends a new photo as a multipart file ("photo").
  if (req.file) data.image = await saveUploadedImage(req.file);

  const animal = animalsService.createAnimal(data, req.user);

  const message = "Animal added successfully.";
  if (isFormSubmission(req)) {
    return redirectAfterForm(res, "/admin/animals", { success: message });
  }

  res.status(201).json({ message, animal });
}

async function updateAnimal(req, res) {
  const patch = buildAnimalData(req.body, { partial: true });
  if (req.file) patch.image = await saveUploadedImage(req.file);

  if (Object.keys(patch).length === 0) {
    throw new HttpError(400, "No animal changes were provided.");
  }
  const animal = animalsService.updateAnimal(req.params.id, patch);

  const message = "Animal updated successfully.";
  if (isFormSubmission(req)) {
    return redirectAfterForm(res, "/admin/animals", { success: message });
  }

  res.json({ message, animal });
}

function archiveAnimal(req, res) {
  const animal = animalsService.setArchived(req.params.id, true);
  res.json({ message: `${animal.name} has been archived.`, animal });
}

function restoreAnimal(req, res) {
  const animal = animalsService.setArchived(req.params.id, false);
  res.json({ message: `${animal.name} has been restored.`, animal });
}

module.exports = {
  listAnimals,
  getAnimal,
  createAnimal,
  updateAnimal,
  archiveAnimal,
  restoreAnimal,
};
