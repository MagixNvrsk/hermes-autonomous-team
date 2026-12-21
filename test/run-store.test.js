import test from "node:test";
import assert from "node:assert/strict";
import { createRun } from "../src/core/orchestrator.js";
import { createRunStore, RUN_STORE_KEY, RUN_STORE_VERSION } from "../src/persistence/run-store.js";

function fakeStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    get(key, fallback) { return values.has(key) ? structuredClone(values.get(key)) : fallback; },
    set(key, value) { values.set(key, structuredClone(value)); },
    inspect(key) { return values.get(key); }
  };
}

test("stores and restores runs in a versioned plugin-scoped snapshot", () => {
  const storage = fakeStorage();
  const store = createRunStore(storage);
  const run = createRun({ id: "run-a", task: "Implement feature" });
  store.save(run);
  assert.deepEqual(store.get("run-a"), run);
  assert.deepEqual(store.list(), [run]);
  assert.equal(storage.inspect(RUN_STORE_KEY).version, RUN_STORE_VERSION);
});

test("replaces a run snapshot and removes records", () => {
  const store = createRunStore(fakeStorage());
  const run = createRun({ id: "run-a", task: "Implement feature" });
  store.save(run);
  const changed = { ...run, status: "stopped", currentRole: null, handoffs: [...run.handoffs] };
  store.save(changed);
  assert.equal(store.get("run-a").status, "stopped");
  assert.equal(store.remove("run-a"), true);
  assert.equal(store.get("run-a"), null);
  assert.equal(store.remove("run-a"), false);
});

test("returns detached values so callers cannot mutate persisted state", () => {
  const store = createRunStore(fakeStorage());
  const run = createRun({ id: "run-a", task: "Implement feature" });
  store.save(run);
  const loaded = store.get("run-a");
  loaded.handoffs.push({ sequence: 99 });
  assert.equal(store.get("run-a").handoffs.length, 0);
});

test("fails closed on unsupported snapshots and malformed records", () => {
  const storage = fakeStorage({ [RUN_STORE_KEY]: { version: 99, runs: {} } });
  assert.throws(() => createRunStore(storage).list(), /Unsupported or corrupt/);
  const malformed = fakeStorage({ [RUN_STORE_KEY]: { version: RUN_STORE_VERSION, runs: { x: { id: "x", status: "bogus", handoffs: [] } } } });
  assert.throws(() => createRunStore(malformed).list(), /invalid status/);
});

test("requires the documented get/set storage surface", () => {
  assert.throws(() => createRunStore({ get() {} }), /get\(\) and set\(\)/);
});
