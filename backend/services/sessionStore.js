const session = require("express-session");
const { JsonStore } = require("./jsonStore");

/**
 * File-backed express-session store (sessions.json). Keeps Express sessions
 * working the same way as the default MemoryStore, but sessions survive a
 * backend restart because they are persisted next to the other JSON data.
 */
class JsonSessionStore extends session.Store {
  constructor(filePath) {
    super();
    this.store = new JsonStore(filePath, {});
  }

  _prune(data) {
    const now = Date.now();
    let changed = false;
    for (const [sid, sess] of Object.entries(data)) {
      const expires = sess && sess.cookie && sess.cookie.expires;
      if (expires && new Date(expires).getTime() <= now) {
        delete data[sid];
        changed = true;
      }
    }
    return changed;
  }

  get(sid, callback) {
    try {
      const sessions = this.store.read();
      const existing = sessions[sid] || null;
      if (existing) {
        const expires = existing.cookie && existing.cookie.expires;
        if (expires && new Date(expires).getTime() <= Date.now()) {
          this.destroy(sid, () => callback(null, null));
          return;
        }
      }
      callback(null, existing);
    } catch (error) {
      callback(error);
    }
  }

  set(sid, sess, callback) {
    try {
      this.store.update((sessions) => {
        this._prune(sessions);
        sessions[sid] = sess;
      });
      if (callback) callback(null);
    } catch (error) {
      if (callback) callback(error);
      else throw error;
    }
  }

  destroy(sid, callback) {
    try {
      this.store.update((sessions) => {
        delete sessions[sid];
      });
      if (callback) callback(null);
    } catch (error) {
      if (callback) callback(error);
      else throw error;
    }
  }

  touch(sid, sess, callback) {
    this.set(sid, sess, callback);
  }
}

module.exports = { JsonSessionStore };
