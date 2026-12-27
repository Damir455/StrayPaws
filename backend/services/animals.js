const { randomUUID } = require("crypto");
const { getStore } = require("./db");
const { ANIMAL_STATUSES } = require("../constants");
const { HttpError } = require("../utils/validation");

function store() {
  return getStore("animals");
}

/** Fills defaults for legacy records so every consumer gets the full shape. */
function normalizeAnimal(animal) {
  if (!animal) return null;
  return {
    id: animal.id,
    name: animal.name || "",
    type: animal.type || "Other",
    breed: animal.breed || "",
    age: animal.age || "",
    gender: animal.gender || "",
    size: animal.size || "",
    location: animal.location || "",
    description: animal.description || "",
    healthInfo: animal.healthInfo || "",
    image: animal.image || "",
    status: ANIMAL_STATUSES.includes(animal.status) ? animal.status : "Available",
    archived: Boolean(animal.archived),
    archivedAt: animal.archivedAt || null,
    createdBy: animal.createdBy || null,
    createdAt: animal.createdAt || null,
    updatedAt: animal.updatedAt || animal.createdAt || null,
  };
}

/** Short shape used when an application embeds its animal. */
function summary(animal) {
  if (!animal) return null;
  const normalized = normalizeAnimal(animal);
  return {
    id: normalized.id,
    name: normalized.name,
    type: normalized.type,
    breed: normalized.breed,
    image: normalized.image,
    status: normalized.status,
    archived: normalized.archived,
  };
}

/** True when the animal can currently receive new adoption/fostering applications. */
function isAvailableForApplications(animal) {
  return Boolean(animal) && !animal.archived && animal.status === "Available";
}

function listAnimals({ includeArchived = false, filters = {} } = {}) {
  let animals = store().read().map(normalizeAnimal);

  if (!includeArchived) {
    animals = animals.filter((animal) => !animal.archived);
  }

  const { search, type, status } = filters;

  if (search) {
    const needle = search.toLowerCase();
    animals = animals.filter((animal) =>
      [animal.name, animal.breed, animal.description, animal.location, animal.type]
        .join(" ")
        .toLowerCase()
        .includes(needle)
    );
  }
  if (type) animals = animals.filter((animal) => animal.type === type);
  if (status) animals = animals.filter((animal) => animal.status === status);

  return animals;
}

/** Non-archived animals (or all when requested) used for statistics. */
function listAllAnimals({ includeArchived = false } = {}) {
  const animals = store().read().map(normalizeAnimal);
  return includeArchived ? animals : animals.filter((animal) => !animal.archived);
}

/** Returns the normalized animal, or null. Archived animals are returned too; callers decide visibility. */
function findAnimal(id) {
  return normalizeAnimal(store().read().find((animal) => animal.id === id)) || null;
}

function createAnimal(data, actor) {
  const now = new Date().toISOString();
  const animal = {
    id: randomUUID(),
    name: data.name,
    type: data.type,
    breed: data.breed || "",
    age: data.age,
    gender: data.gender,
    size: data.size,
    location: data.location,
    description: data.description,
    healthInfo: data.healthInfo || "",
    image: data.image || "",
    status: data.status || "Available",
    archived: false,
    archivedAt: null,
    createdBy: actor ? actor.id : null,
    createdAt: now,
    updatedAt: now,
  };

  store().update((animals) => {
    animals.unshift(animal);
  });
  return normalizeAnimal(animal);
}

function updateAnimal(id, patch) {
  const updated = store().update((animals) => {
    const index = animals.findIndex((animal) => animal.id === id);
    if (index === -1) throw new HttpError(404, "Animal not found.");
    const current = normalizeAnimal(animals[index]);
    const next = {
      ...current,
      ...patch,
      // Identity/archive fields can never be overwritten through a patch.
      id: current.id,
      createdAt: current.createdAt,
      createdBy: current.createdBy,
      archived: current.archived,
      archivedAt: current.archivedAt,
      updatedAt: new Date().toISOString(),
    };
    animals[index] = next;
    return next;
  });
  return normalizeAnimal(updated);
}

function setArchived(id, archived) {
  const updated = store().update((animals) => {
    const index = animals.findIndex((animal) => animal.id === id);
    if (index === -1) throw new HttpError(404, "Animal not found.");
    const current = normalizeAnimal(animals[index]);
    if (current.archived === archived) {
      throw new HttpError(
        400,
        archived ? "Animal is already archived." : "Animal is not archived."
      );
    }
    const now = new Date().toISOString();
    const next = {
      ...current,
      archived,
      archivedAt: archived ? now : null,
      updatedAt: now,
    };
    animals[index] = next;
    return next;
  });
  return normalizeAnimal(updated);
}

/** Updates the status of an animal as a side effect of an application decision. */
function setAnimalStatus(id, status) {
  const updated = store().update((animals) => {
    const index = animals.findIndex((animal) => animal.id === id);
    if (index === -1) throw new HttpError(404, "Animal not found.");
    const next = {
      ...normalizeAnimal(animals[index]),
      status,
      updatedAt: new Date().toISOString(),
    };
    animals[index] = next;
    return next;
  });
  return normalizeAnimal(updated);
}

/** Used to reset animals.json from seed when empty. */
function seedAnimalsIfEmpty(seedAnimals) {
  let seeded = false;
  store().update((animals) => {
    if (animals.length === 0) {
      animals.push(...seedAnimals);
      seeded = true;
    }
  });
  return seeded;
}

module.exports = {
  normalizeAnimal,
  summary,
  isAvailableForApplications,
  listAnimals,
  listAllAnimals,
  findAnimal,
  createAnimal,
  updateAnimal,
  setArchived,
  setAnimalStatus,
  seedAnimalsIfEmpty,
};
