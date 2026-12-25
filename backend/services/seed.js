const config = require("../config");
const { ROLES } = require("../constants");
const animalsService = require("./animals");
const usersService = require("./users");

// Mirrors the three animals that previously lived in frontend/src/data/animals.js.
// They are only written to animals.json when that file is empty, so existing
// data is never overwritten.
const SEED_ANIMALS = [
  {
    id: "1",
    name: "Max",
    type: "Dog",
    breed: "Mixed Breed",
    age: "2 years",
    gender: "Male",
    size: "Medium",
    location: "StrayPaws Shelter",
    description: "A friendly dog looking for a loving home.",
    healthInfo: "Healthy and vet-checked.",
    image: "https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=600",
    status: "Available",
    archived: false,
    archivedAt: null,
    createdBy: null,
    createdAt: "2026-01-10T09:00:00.000Z",
    updatedAt: "2026-01-10T09:00:00.000Z",
  },
  {
    id: "2",
    name: "Luna",
    type: "Cat",
    breed: "Domestic Shorthair",
    age: "1 year",
    gender: "Female",
    size: "Small",
    location: "StrayPaws Shelter",
    description: "A calm and playful cat.",
    healthInfo: "Healthy and vet-checked.",
    image: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600",
    status: "Available",
    archived: false,
    archivedAt: null,
    createdBy: null,
    createdAt: "2026-01-12T09:00:00.000Z",
    updatedAt: "2026-01-12T09:00:00.000Z",
  },
  {
    id: "3",
    name: "Buddy",
    type: "Dog",
    breed: "Golden Retriever Mix",
    age: "3 years",
    gender: "Male",
    size: "Large",
    location: "StrayPaws Shelter",
    description: "An energetic dog who loves walks.",
    healthInfo: "Healthy and vet-checked.",
    image: "https://images.unsplash.com/photo-1552053831-71594a27632d?w=600",
    status: "Available",
    archived: false,
    archivedAt: null,
    createdBy: null,
    createdAt: "2026-01-15T09:00:00.000Z",
    updatedAt: "2026-01-15T09:00:00.000Z",
  },
];

function seedInitialData() {
  const seeded = animalsService.seedAnimalsIfEmpty(SEED_ANIMALS);
  if (seeded) {
    console.log(`[seed] Added ${SEED_ANIMALS.length} starter animals to animals.json`);
  }
}

/**
 * Ensures there is an initial Shelter administrator. Only runs when no Shelter
 * user exists. In production both ADMIN_EMAIL and ADMIN_PASSWORD must be set
 * explicitly (see config.js).
 */
async function ensureSeedAdmin() {
  if (!config.seedAdmin) return;
  if (!config.adminEmail || !config.adminPassword) return;

  const existingShelter = usersService
    .listUsers()
    .some((user) => user.role === ROLES.SHELTER);
  if (existingShelter) return;

  if (config.adminPassword.length < 8) {
    console.warn("[seed] ADMIN_PASSWORD must be at least 8 characters; admin account not created.");
    return;
  }

  try {
    await usersService.createUser({
      name: "Shelter Admin",
      email: config.adminEmail,
      password: config.adminPassword,
      role: ROLES.SHELTER,
    });
    console.log(`[seed] Created initial Shelter administrator: ${config.adminEmail}`);
    if (!config.isProduction && !process.env.ADMIN_PASSWORD) {
      console.log("[seed] Development admin password is the default documented in backend/.env.example");
    }
  } catch (error) {
    // Most likely the email already belongs to a non-Shelter user; do not crash.
    console.warn(`[seed] Could not create initial Shelter administrator: ${error.message}`);
  }
}

module.exports = { seedInitialData, ensureSeedAdmin, SEED_ANIMALS };
