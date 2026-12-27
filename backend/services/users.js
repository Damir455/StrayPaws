const bcrypt = require("bcryptjs");
const { randomUUID } = require("crypto");
const { getStore } = require("./db");
const { ROLES, ROLE_VALUES } = require("../constants");
const { HttpError } = require("../utils/validation");

const BCRYPT_ROUNDS = Number(process.env.BCRYPT_ROUNDS) || 10;

// Used to equalise timing when an email is not found during login.
let dummyHashPromise = null;
function getDummyHash() {
  if (!dummyHashPromise) {
    dummyHashPromise = bcrypt.hash("straypaws-dummy-password", BCRYPT_ROUNDS);
  }
  return dummyHashPromise;
}

function store() {
  return getStore("users");
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

/** Safe user shape that is returned by the API. Never includes password. */
function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || "",
    createdAt: user.createdAt || null,
    updatedAt: user.updatedAt || null,
  };
}

function listUsers() {
  return store().read();
}

function findById(id) {
  if (!id) return null;
  return store().read().find((user) => user.id === id) || null;
}

function findByEmail(email) {
  const normalized = normalizeEmail(email);
  return store().read().find((user) => normalizeEmail(user.email) === normalized) || null;
}

async function createUser({
  name,
  email,
  password,
  role = ROLES.CITIZEN,
  phone = "",
}) {
  if (!ROLE_VALUES.includes(role)) {
    throw new HttpError(400, "Invalid role.");
  }
  const normalizedEmail = normalizeEmail(email);
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const now = new Date().toISOString();

  return store().update((users) => {
    if (users.some((user) => normalizeEmail(user.email) === normalizedEmail)) {
      throw new HttpError(409, "Email already registered.");
    }
    const user = {
      id: randomUUID(),
      name: name.trim(),
      email: normalizedEmail,
      password: passwordHash,
      role,
      phone: phone || "",
      createdAt: now,
      updatedAt: now,
    };
    users.push(user);
    return user;
  });
}

/** Applies a whitelisted patch to a user record and returns the updated user. */
function updateUser(id, patch) {
  const allowed = ["name", "email", "phone", "password", "role"];
  const cleanPatch = {};
  for (const key of allowed) {
    if (patch[key] !== undefined) cleanPatch[key] = patch[key];
  }

  return store().update((users) => {
    const index = users.findIndex((user) => user.id === id);
    if (index === -1) throw new HttpError(404, "User not found.");

    if (cleanPatch.email !== undefined) {
      const email = normalizeEmail(cleanPatch.email);
      if (users.some((user) => user.id !== id && normalizeEmail(user.email) === email)) {
        throw new HttpError(409, "That email address is already in use.");
      }
      cleanPatch.email = email;
    }

    users[index] = {
      ...users[index],
      ...cleanPatch,
      updatedAt: new Date().toISOString(),
    };
    return users[index];
  });
}

async function verifyPassword(user, password) {
  if (!user || typeof password !== "string") return false;
  if (!user.password) {
    await bcrypt.compare(password, await getDummyHash());
    return false;
  }
  return bcrypt.compare(password, user.password);
}

async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

function countUsersByRole(role) {
  return store().read().filter((user) => user.role === role).length;
}

module.exports = {
  sanitizeUser,
  listUsers,
  findById,
  findByEmail,
  createUser,
  updateUser,
  verifyPassword,
  hashPassword,
  normalizeEmail,
  countUsersByRole,
};
