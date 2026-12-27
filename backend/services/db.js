const path = require("path");
const config = require("../config");
const { JsonStore } = require("./jsonStore");

const COLLECTION_FILES = {
  users: "users.json",
  animals: "animals.json",
  reports: "reports.json",
  applications: "applications.json",
};

const stores = new Map();

function getStore(name) {
  if (!COLLECTION_FILES[name]) {
    throw new Error(`Unknown data collection: ${name}`);
  }
  if (!stores.has(name)) {
    stores.set(
      name,
      new JsonStore(path.join(config.dataDir, COLLECTION_FILES[name]), [])
    );
  }
  return stores.get(name);
}

module.exports = { getStore };
