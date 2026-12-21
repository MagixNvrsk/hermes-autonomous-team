export const RUN_STORE_KEY = "autonomous-team.runs";
export const RUN_STORE_VERSION = 1;

function clone(value) {
  return structuredClone(value);
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateRun(run) {
  if (!isRecord(run) || typeof run.id !== "string" || !run.id.trim()) {
    throw new TypeError("Stored run must have a non-empty id");
  }
  if (!["running", "waiting_for_user", "completed", "stopped", "failed"].includes(run.status)) {
    throw new TypeError(`Stored run "${run.id}" has an invalid status`);
  }
  if (!Array.isArray(run.handoffs)) {
    throw new TypeError(`Stored run "${run.id}" has invalid handoff history`);
  }
  return run;
}

/**
 * Small persistence boundary over the documented Hermes PluginStorage get/set
 * API. The store is deliberately injected so it can be tested without Hermes.
 * Writes replace one versioned snapshot, avoiding partial per-run updates.
 */
export function createRunStore(storage, { key = RUN_STORE_KEY } = {}) {
  if (!storage || typeof storage.get !== "function" || typeof storage.set !== "function") {
    throw new TypeError("Plugin storage must implement get() and set()");
  }

  function readSnapshot() {
    const snapshot = storage.get(key, null);
    if (snapshot === null || snapshot === undefined) {
      return { version: RUN_STORE_VERSION, runs: {} };
    }
    if (!isRecord(snapshot) || snapshot.version !== RUN_STORE_VERSION || !isRecord(snapshot.runs)) {
      throw new Error("Unsupported or corrupt Autonomous Team storage snapshot");
    }
    for (const run of Object.values(snapshot.runs)) validateRun(run);
    return snapshot;
  }

  function writeSnapshot(snapshot) {
    storage.set(key, clone(snapshot));
  }

  return Object.freeze({
    list() {
      return Object.values(readSnapshot().runs).map(clone);
    },
    get(runId) {
      const run = readSnapshot().runs[runId];
      return run ? clone(run) : null;
    },
    save(run) {
      validateRun(run);
      const snapshot = readSnapshot();
      snapshot.runs[run.id] = clone(run);
      writeSnapshot(snapshot);
      return clone(run);
    },
    remove(runId) {
      const snapshot = readSnapshot();
      if (!Object.hasOwn(snapshot.runs, runId)) return false;
      delete snapshot.runs[runId];
      writeSnapshot(snapshot);
      return true;
    }
  });
}
