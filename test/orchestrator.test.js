import test from "node:test";
import assert from "node:assert/strict";
import { createRun, applyOutcome, resumeRun, stopRun } from "../src/core/orchestrator.js";

const at = "2026-12-21T00:00:00.000Z";
const start = () => createRun({ id: "run-1", task: "Build a feature", now: at });

test("runs Developer → Tester → Reviewer → approved", () => {
  let run = start();
  run = applyOutcome(run, { type: "completed" }, { now: at });
  assert.equal(run.currentRole, "tester");
  run = applyOutcome(run, { type: "passed" }, { now: at });
  assert.equal(run.currentRole, "reviewer");
  run = applyOutcome(run, { type: "approved", summary: "Done" }, { now: at });
  assert.equal(run.status, "completed");
  assert.equal(run.result, "Done");
  assert.equal(run.currentRole, null);
  assert.equal(run.handoffs.length, 3);
});

test("test failure returns work to Developer and increments iteration", () => {
  let run = applyOutcome(start(), { type: "completed" }, { now: at });
  run = applyOutcome(run, { type: "failed", feedback: "Fix failing tests" }, { now: at });
  assert.equal(run.currentRole, "developer");
  assert.equal(run.iteration, 2);
  assert.equal(run.lastFeedback, "Fix failing tests");
});

test("review changes loop back to Developer without a fixed iteration ceiling", () => {
  let run = start();
  for (let iteration = 1; iteration <= 12; iteration += 1) {
    run = applyOutcome(run, { type: "completed" }, { now: at });
    run = applyOutcome(run, { type: "passed" }, { now: at });
    run = applyOutcome(run, { type: "changes_requested", feedback: `Change ${iteration}` }, { now: at });
  }
  assert.equal(run.currentRole, "developer");
  assert.equal(run.iteration, 13);
  assert.equal(run.status, "running");
});

test("waiting for user can be resumed", () => {
  let run = applyOutcome(start(), { type: "needs_user", question: "Which target?" }, { now: at });
  assert.equal(run.status, "waiting_for_user");
  run = resumeRun(run, "Android", { now: at });
  assert.equal(run.status, "running");
  assert.equal(run.lastFeedback, "Android");
});

test("run can be stopped and cannot be advanced afterward", () => {
  const run = stopRun(start(), { now: at });
  assert.equal(run.status, "stopped");
  assert.throws(() => applyOutcome(run, { type: "completed" }), /not active/);
});

test("rejects outcomes that do not match the active role", () => {
  assert.throws(() => applyOutcome(start(), { type: "passed" }), /not valid for role/);
});

test("does not mutate the previous state", () => {
  const before = start();
  const after = applyOutcome(before, { type: "completed" }, { now: at });
  assert.equal(before.currentRole, "developer");
  assert.equal(before.handoffs.length, 0);
  assert.equal(after.handoffs.length, 1);
});

test("validates required task and feedback", () => {
  assert.throws(() => createRun({ id: "x", task: " " }), /task is required/);
  const run = applyOutcome(start(), { type: "completed" }, { now: at });
  assert.throws(() => applyOutcome(run, { type: "failed", feedback: " " }), /feedback is required/);
});
