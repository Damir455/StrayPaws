// Shared option lists and status flows. These mirror the backend domain
// constants (backend/constants.js), which remain the source of truth for
// validation. They are used here to render selects, filters and action buttons.

export const ROLES = {
  CITIZEN: "Citizen",
  VOLUNTEER: "Volunteer",
  SHELTER: "Shelter",
};

// Public contact details shown on the home page and in the footer.
// Replace these placeholder values with the real shelter contacts.
export const CONTACT_INFO = {
  email: "info@straypaws.org",
  phone: "+387 33 123 456",
  address: "Ferhadija 12, 71000 Sarajevo, Bosnia and Herzegovina",
  hours: "Monday – Saturday, 09:00 – 18:00",
};

export const ROLE_VALUES = ["Citizen", "Volunteer", "Shelter"];
export const STAFF_ROLES = ["Volunteer", "Shelter"];

export const ANIMAL_TYPES = ["Dog", "Cat", "Bird", "Rabbit", "Other"];
export const ANIMAL_GENDERS = ["Male", "Female"];
export const ANIMAL_SIZES = ["Small", "Medium", "Large"];
export const ANIMAL_STATUSES = ["Available", "Adopted", "In Foster Care"];

export const APPLICATION_TYPES = ["Adoption", "Fostering"];
export const APPLICATION_STATUSES = ["Pending", "Approved", "Rejected"];
export const APPLICATION_STATUS_FLOW = {
  Pending: ["Approved", "Rejected"],
  Approved: [],
  Rejected: [],
};
export const ACTIVE_APPLICATION_STATUSES = ["Pending", "Approved"];

// Mirrors REPORT_TYPES in backend/constants.js (same list as shelter animals).
export const REPORT_TYPES = ["Dog", "Cat", "Bird", "Rabbit", "Other"];
export const REPORT_CONDITIONS = ["Stray", "Injured", "Sick", "Abandoned"];
export const REPORT_URGENCIES = ["Normal", "High", "Emergency"];
export const REPORT_STATUSES = ["Pending", "In Progress", "Rescued", "Rejected"];
export const REPORT_STATUS_FLOW = {
  Pending: ["In Progress", "Rejected"],
  "In Progress": ["Rescued", "Rejected"],
  Rescued: [],
  Rejected: [],
};
