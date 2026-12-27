const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const config = require("../config");

// One table per collection, one column per field.
const TABLES = {
  users: ["id", "name", "email", "password", "role", "phone", "createdAt", "updatedAt"],
  animals: ["id", "name", "type", "breed", "age", "gender", "size", "location", "description",
    "healthInfo", "image", "status", "archived", "archivedAt", "createdBy", "createdAt", "updatedAt"],
  reports: ["id", "userId", "reporterName", "type", "otherType", "location", "lat", "lng",
    "condition", "urgency", "description", "photo", "status", "resolutionNote", "acceptedBy",
    "acceptedByName", "acceptedAt", "resolvedBy", "resolvedByName", "resolvedAt", "createdAt", "updatedAt"],
  applications: ["id", "userId", "animalId", "animalName", "animalType", "name", "email", "phone",
    "type", "reason", "status", "createdAt", "updatedAt"],
};
const COLUMN_TYPES = { lat: "REAL", lng: "REAL", archived: "INTEGER" };

const quote = (name) => `"${name}"`;

function toSql(value) {
  if (value === undefined || value === null) return null;
  return typeof value === "boolean" ? Number(value) : value;
}

function transaction(db, work) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function insertRow(db, table, row, position) {
  const columns = TABLES[table];
  const names = ["position", ...columns].map(quote).join(", ");
  const marks = ["position", ...columns].map(() => "?").join(", ");
  db.prepare(`INSERT INTO ${table} (${names}) VALUES (${marks})`)
    .run(position, ...columns.map((column) => toSql(row[column])));
}

function replaceRows(db, table, rows) {
  db.exec(`DELETE FROM ${table}`);
  rows.forEach((row, position) => insertRow(db, table, row, position));
}

/** Copies an existing JSON file into its table, once, the first time the database is used. */
function importJson(db, table) {
  if (db.prepare("SELECT 1 FROM imports WHERE name = ?").get(table)) return;
  const file = path.join(config.dataDir, `${table}.json`);
  const raw = fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim() : "";
  const rows = raw ? JSON.parse(raw) : [];
  transaction(db, () => {
    replaceRows(db, table, rows);
    db.prepare("INSERT INTO imports (name) VALUES (?)").run(table);
  });
  if (rows.length) console.log(`[database] Imported ${rows.length} rows from ${table}.json`);
}

function openDatabase() {
  fs.mkdirSync(config.dataDir, { recursive: true });
  const db = new DatabaseSync(path.join(config.dataDir, "straypaws.db"));
  db.exec("CREATE TABLE IF NOT EXISTS imports (name TEXT PRIMARY KEY)");
  db.exec("CREATE TABLE IF NOT EXISTS sessions (sid TEXT PRIMARY KEY, data TEXT NOT NULL, expires INTEGER)");
  for (const [table, columns] of Object.entries(TABLES)) {
    const definitions = columns.map((column) =>
      column === "id"
        ? `"id" TEXT PRIMARY KEY`
        : `${quote(column)} ${COLUMN_TYPES[column] || "TEXT"}`
    );
    db.exec(`CREATE TABLE IF NOT EXISTS ${table} (position INTEGER NOT NULL, ${definitions.join(", ")})`);
  }
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users (lower(email))");
  for (const table of Object.keys(TABLES)) importJson(db, table);
  return db;
}

let connection;
function getDatabase() {
  if (!connection) connection = openDatabase();
  return connection;
}

module.exports = { TABLES, getDatabase, transaction, replaceRows };
