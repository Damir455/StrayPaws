const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

/**
 * Tiny persistent JSON collection with:
 *  - in-memory cache (avoids re-reading on every request)
 *  - atomic writes (temp file + rename) so a crash never leaves half a file
 *  - structuredClone on read so callers cannot mutate cached state accidentally
 *
 * Writes are synchronous, which guarantees that read-modify-write cycles
 * cannot interleave inside Node's single-threaded event loop.
 */
class JsonStore {
  constructor(filePath, defaultValue) {
    this.filePath = filePath;
    this.defaultValue = defaultValue;
    this.cache = undefined;
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }

  _load() {
    if (this.cache !== undefined) return this.cache;

    if (!fs.existsSync(this.filePath)) {
      this._write(structuredClone(this.defaultValue));
      return this.cache;
    }

    const raw = fs.readFileSync(this.filePath, "utf8");
    if (!raw.trim()) {
      this._write(structuredClone(this.defaultValue));
      return this.cache;
    }

    try {
      this.cache = JSON.parse(raw);
    } catch (error) {
      // Fail loudly instead of overwriting a corrupt data file.
      throw new Error(`Data file ${this.filePath} contains invalid JSON: ${error.message}`);
    }
    return this.cache;
  }

  read() {
    return structuredClone(this._load());
  }

  /**
   * Runs `mutator` on a draft copy of the data, persists the draft, and
   * returns whatever the mutator returns. If the mutator throws, nothing is
   * written.
   */
  update(mutator) {
    const draft = this.read();
    const result = mutator(draft);
    this._write(draft);
    return result === undefined ? draft : result;
  }

  _write(data) {
    const tmpFile = `${this.filePath}.${process.pid}.${randomUUID()}.tmp`;
    fs.writeFileSync(tmpFile, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    fs.renameSync(tmpFile, this.filePath);
    this.cache = data;
  }
}

module.exports = { JsonStore };
