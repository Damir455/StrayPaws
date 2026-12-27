// Shared domain constants. These are the single source of truth for allowed
// values used by validation, services and controllers.

const ROLES = {
  CITIZEN: "Citizen",
  VOLUNTEER: "Volunteer",
  SHELTER: "Shelter",
};
const ROLE_VALUES = Object.values(ROLES);
const STAFF_ROLES = [ROLES.VOLUNTEER, ROLES.SHELTER];

const ANIMAL_TYPES = ["Dog", "Cat", "Bird", "Rabbit", "Other"];
const ANIMAL_GENDERS = ["Male", "Female"];
const ANIMAL_SIZES = ["Small", "Medium", "Large"];
const ANIMAL_STATUSES = ["Available", "Adopted", "In Foster Care"];

const APPLICATION_TYPES = ["Adoption", "Fostering"];
const APPLICATION_STATUSES = ["Pending", "Approved", "Rejected"];
const ACTIVE_APPLICATION_STATUSES = ["Pending", "Approved"];
const APPLICATION_TRANSITIONS = {
  Pending: ["Approved", "Rejected"],
  Approved: [],
  Rejected: [],
};

// Reports can describe any kind of animal the shelter also lists (Dog, Cat,
// Bird, Rabbit, Other). "Other" comes with a short free-text animal type.
const REPORT_TYPES = [...ANIMAL_TYPES];
const REPORT_CONDITIONS = ["Stray", "Injured", "Sick", "Abandoned"];
const REPORT_URGENCIES = ["Normal", "High", "Emergency"];
const REPORT_STATUSES = ["Pending", "In Progress", "Rescued", "Rejected"];
const REPORT_ACTIVE_STATUSES = ["Pending", "In Progress"];
const REPORT_TRANSITIONS = {
  Pending: ["In Progress", "Rejected"],
  "In Progress": ["Rescued", "Rejected"],
  Rescued: [],
  Rejected: [],
};

module.exports = {
  ROLES,
  ROLE_VALUES,
  STAFF_ROLES,
  ANIMAL_TYPES,
  ANIMAL_GENDERS,
  ANIMAL_SIZES,
  ANIMAL_STATUSES,
  APPLICATION_TYPES,
  APPLICATION_STATUSES,
  ACTIVE_APPLICATION_STATUSES,
  APPLICATION_TRANSITIONS,
  REPORT_TYPES,
  REPORT_CONDITIONS,
  REPORT_URGENCIES,
  REPORT_STATUSES,
  REPORT_ACTIVE_STATUSES,
  REPORT_TRANSITIONS,
};
