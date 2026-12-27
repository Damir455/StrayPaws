const { TABLES, getDatabase, transaction, replaceRows } = require("./database");

function readRows(table) {
  const rows = getDatabase().prepare(`SELECT * FROM ${table} ORDER BY position`).all();
  return rows.map(({ position, ...row }) => {
    if (table === "animals") row.archived = Boolean(row.archived);
    return row;
  });
}

function getStore(name) {
  if (!Object.hasOwn(TABLES, name)) {
    throw new Error(`Unknown data collection: ${name}`);
  }
  return {
    read: () => readRows(name),
    // Runs `mutator` on a copy of the rows and saves them in one transaction.
    // If the mutator throws, nothing is written.
    update(mutator) {
      const db = getDatabase();
      return transaction(db, () => {
        const draft = readRows(name);
        const result = mutator(draft);
        replaceRows(db, name, draft);
        return result === undefined ? draft : result;
      });
    },
  };
}

module.exports = { getStore };
