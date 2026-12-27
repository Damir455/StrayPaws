const config = require("../config");
const { ROLES } = require("../constants");
const animalsService = require("./animals");
const usersService = require("./users");

// Starter animals shown on Adopt & Foster: one per photo in
// frontend/public/animals/animal-XX-name.jpg. They are only written to
// animals.json when that file is empty, so existing data is never overwritten.
const SEED_ANIMALS = [
  {
    id: "1",
    name: "Tomo",
    type: "Cat",
    breed: "Domestic Shorthair (Tabby)",
    age: "2 years",
    gender: "Male",
    size: "Small",
    location: "StrayPaws Shelter",
    description:
      "Curious grey tabby cat with bright yellow-green eyes and a white chin. Tomo loves cardboard boxes and will happily keep you company while you fill his food bowl.",
    healthInfo: "Healthy and vet-checked. Vaccinated and litter-trained.",
    image: "/animals/animal-01-tomo.jpg",
    status: "Available",
    archived: false,
    archivedAt: null,
    createdBy: null,
    createdAt: "2026-02-01T09:00:00.000Z",
    updatedAt: "2026-02-01T09:00:00.000Z",
  },
  {
    id: "2",
    name: "Medo",
    type: "Dog",
    breed: "Mixed Breed",
    age: "4 months",
    gender: "Male",
    size: "Small",
    location: "StrayPaws Shelter",
    description:
      "Sweet black-and-tan puppy with floppy ears and a white chest patch. Medo sits politely for treats and is looking for a family to help him grow.",
    healthInfo: "Healthy, vet-checked and vaccinated.",
    image: "/animals/animal-02-medo.jpg",
    status: "Available",
    archived: false,
    archivedAt: null,
    createdBy: null,
    createdAt: "2026-02-02T09:00:00.000Z",
    updatedAt: "2026-02-02T09:00:00.000Z",
  },
  {
    id: "3",
    name: "Rio",
    type: "Other",
    breed: "Guinea Pig",
    age: "1 year",
    gender: "Female",
    size: "Small",
    location: "StrayPaws Shelter",
    description:
      "Fluffy white guinea pig with a caramel patch around one eye. Rio is gentle, loves fresh veggies and enjoys cozy towels.",
    healthInfo: "Healthy and vet-checked. Eating well.",
    image: "/animals/animal-03-rio.jpg",
    status: "Available",
    archived: false,
    archivedAt: null,
    createdBy: null,
    createdAt: "2026-02-03T09:00:00.000Z",
    updatedAt: "2026-02-03T09:00:00.000Z",
  },
  {
    id: "4",
    name: "Kiwi",
    type: "Bird",
    breed: "Budgerigar (Parakeet)",
    age: "1 year",
    gender: "Male",
    size: "Small",
    location: "StrayPaws Shelter",
    description:
      "Bright green and yellow budgie with a cheerful chirp. Kiwi is social, loves climbing his rope perch and enjoys chatting with people.",
    healthInfo: "Healthy, active and eating well.",
    image: "/animals/animal-04-kiwi.jpg",
    status: "Available",
    archived: false,
    archivedAt: null,
    createdBy: null,
    createdAt: "2026-02-04T09:00:00.000Z",
    updatedAt: "2026-02-04T09:00:00.000Z",
  },
  {
    id: "5",
    name: "Loki",
    type: "Dog",
    breed: "Mixed Breed (Terrier mix)",
    age: "3 years",
    gender: "Male",
    size: "Medium",
    location: "StrayPaws Shelter",
    description:
      "Happy white-and-brindle dog with a red collar and a big grin. Loki loves running on the grass and is ready for an active family.",
    healthInfo: "Healthy and vet-checked. Full of energy.",
    image: "/animals/animal-05-loki.jpg",
    status: "Available",
    archived: false,
    archivedAt: null,
    createdBy: null,
    createdAt: "2026-02-05T09:00:00.000Z",
    updatedAt: "2026-02-05T09:00:00.000Z",
  },
  {
    id: "6",
    name: "Pahulja",
    type: "Rabbit",
    breed: "Mixed Breed Rabbit",
    age: "1 year",
    gender: "Female",
    size: "Small",
    location: "StrayPaws Shelter",
    description:
      "Calm grey-and-white rabbit with a white stripe down her nose and chest. Pahulja enjoys munching hay and would love a quiet indoor home.",
    healthInfo: "Healthy and vet-checked.",
    image: "/animals/animal-06-pahulja.jpg",
    status: "Available",
    archived: false,
    archivedAt: null,
    createdBy: null,
    createdAt: "2026-02-06T09:00:00.000Z",
    updatedAt: "2026-02-06T09:00:00.000Z",
  },
  {
    id: "7",
    name: "Milo",
    type: "Other",
    breed: "African Pygmy Hedgehog",
    age: "1 year",
    gender: "Female",
    size: "Small",
    location: "StrayPaws Shelter",
    description:
      "Small hedgehog with a white belly and brown-and-cream quills. Milo is shy at first, loves warm hiding spots and needs an experienced small-pet owner.",
    healthInfo: "Healthy and vet-checked. Handled gently.",
    image: "/animals/animal-07-milo.jpg",
    status: "Available",
    archived: false,
    archivedAt: null,
    createdBy: null,
    createdAt: "2026-02-07T09:00:00.000Z",
    updatedAt: "2026-02-07T09:00:00.000Z",
  },
  {
    id: "8",
    name: "Mrvica",
    type: "Cat",
    breed: "Domestic Shorthair (Ginger Tabby)",
    age: "3 months",
    gender: "Female",
    size: "Small",
    location: "StrayPaws Shelter",
    description:
      "Playful ginger tabby kitten with big round eyes and a soft white chin. Mrvica is curious, affectionate and ready for kitten adventures.",
    healthInfo: "Healthy and vet-checked. Vaccinated and litter-trained.",
    image: "/animals/animal-08-mrvica.jpg",
    status: "Available",
    archived: false,
    archivedAt: null,
    createdBy: null,
    createdAt: "2026-02-08T09:00:00.000Z",
    updatedAt: "2026-02-08T09:00:00.000Z",
  },
  {
    id: "9",
    name: "Garov",
    type: "Dog",
    breed: "Mixed Breed (Staffordshire Terrier mix)",
    age: "2 years",
    gender: "Male",
    size: "Medium",
    location: "StrayPaws Shelter",
    description:
      "Gentle white dog with a brown patch over one eye and a soft spot for cuddles. Garov is calm, house-trained and loves leaning in for attention.",
    healthInfo: "Healthy and vet-checked. House-trained.",
    image: "/animals/animal-09-garov.jpg",
    status: "Available",
    archived: false,
    archivedAt: null,
    createdBy: null,
    createdAt: "2026-02-09T09:00:00.000Z",
    updatedAt: "2026-02-09T09:00:00.000Z",
  },
  {
    id: "10",
    name: "Kiki",
    type: "Cat",
    breed: "Domestic Shorthair (Calico)",
    age: "2 years",
    gender: "Female",
    size: "Small",
    location: "StrayPaws Shelter",
    description:
      "Elegant calico cat with green eyes and patches of grey, cream and ginger. Kiki is calm, tidy and loves curling up on soft blankets.",
    healthInfo: "Healthy and vet-checked. Litter-trained.",
    image: "/animals/animal-10-kiki.jpg",
    status: "Available",
    archived: false,
    archivedAt: null,
    createdBy: null,
    createdAt: "2026-02-10T09:00:00.000Z",
    updatedAt: "2026-02-10T09:00:00.000Z",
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
