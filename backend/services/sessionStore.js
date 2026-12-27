const session = require("express-session");
const { getDatabase } = require("./database");

/** express-session store backed by SQLite, so logins survive a backend restart. */
class SqliteSessionStore extends session.Store {
  get(sid, callback) {
    try {
      const row = getDatabase()
        .prepare("SELECT data FROM sessions WHERE sid = ? AND (expires IS NULL OR expires > ?)")
        .get(sid, Date.now());
      callback(null, row ? JSON.parse(row.data) : null);
    } catch (error) {
      callback(error);
    }
  }

  set(sid, sess, callback = () => {}) {
    try {
      const db = getDatabase();
      const expires = sess.cookie && sess.cookie.expires;
      db.prepare("DELETE FROM sessions WHERE expires <= ?").run(Date.now());
      db.prepare("INSERT OR REPLACE INTO sessions (sid, data, expires) VALUES (?, ?, ?)")
        .run(sid, JSON.stringify(sess), expires ? new Date(expires).getTime() : null);
      callback(null);
    } catch (error) {
      callback(error);
    }
  }

  destroy(sid, callback = () => {}) {
    try {
      getDatabase().prepare("DELETE FROM sessions WHERE sid = ?").run(sid);
      callback(null);
    } catch (error) {
      callback(error);
    }
  }

  touch(sid, sess, callback) {
    this.set(sid, sess, callback);
  }
}

module.exports = { SqliteSessionStore };
