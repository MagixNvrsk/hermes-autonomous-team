const ROLES = Object.freeze(["developer", "tester", "reviewer"]);

function clone(value) {
  return structuredClone(value);
}

function assertRun(run) {
  if (!run || typeof run.id !== "string" || !run.id) throw new TypeError("A run id is required");
  if (!ROLES.includes(run.currentRole) && run.status === "running") throw new TypeError("Invalid current role");
}

function handoff(run, from, to, reason, at) {
  run.handoffs.push({ sequence: run.handoffs.length + 1, from, to, reason, at });
  run.currentRole = to;
  run.updatedAt = at;
}

export function createRun({ id, task, roles = {}, now = new Date().toISOString() }) {
  if (!id) throw new TypeError("id is required");
  if (!task?.trim()) throw new TypeError("task is required");
  return {
    id,
    task: task.trim(),
    roles: {
      developer: roles.developer ?? "developer",
      tester: roles.tester ?? "tester",
      reviewer: roles.reviewer ?? "reviewer"
    },
    status: "running",
    currentRole: "developer",
    iteration: 1,
    createdAt: now,
    updatedAt: now,
    completedAt: null,
    result: null,
    lastFeedback: null,
    handoffs: []
  };
}

/**
 * Apply one completed-agent outcome. This function is deliberately pure so it
 * can be tested without Hermes, Electron, or the plugin SDK.
 *
 * Outcomes:
 * developer: { type: "completed", summary }
 * tester:    { type: "passed" } | { type: "failed", feedback }
 * reviewer:  { type: "approved", summary } | { type: "changes_requested", feedback }
 * any role:  { type: "needs_user", question }
 */
export function applyOutcome(previous, outcome, { now = new Date().toISOString() } = {}) {
  assertRun(previous);
  if (previous.status !== "running") throw new Error("Run is not active");
  if (!outcome || typeof outcome.type !== "string") throw new TypeError("Outcome type is required");

  const run = clone(previous);
  const role = run.currentRole;

  if (outcome.type === "needs_user") {
    if (!outcome.question?.trim()) throw new TypeError("A user question is required");
    run.status = "waiting_for_user";
    run.lastFeedback = outcome.question.trim();
    run.updatedAt = now;
    return run;
  }

  if (role === "developer" && outcome.type === "completed") {
    handoff(run, "developer", "tester", "implementation_ready", now);
    return run;
  }

  if (role === "tester" && outcome.type === "passed") {
    handoff(run, "tester", "reviewer", "tests_passed", now);
    return run;
  }

  if (role === "tester" && outcome.type === "failed") {
    if (!outcome.feedback?.trim()) throw new TypeError("Test failure feedback is required");
    run.lastFeedback = outcome.feedback.trim();
    handoff(run, "tester", "developer", "tests_failed", now);
    run.iteration += 1;
    return run;
  }

  if (role === "reviewer" && outcome.type === "approved") {
    run.status = "completed";
    run.result = outcome.summary?.trim() || "Reviewer approved the work";
    run.completedAt = now;
    run.updatedAt = now;
    run.currentRole = null;
    run.handoffs.push({
      sequence: run.handoffs.length + 1,
      from: "reviewer",
      to: null,
      reason: "approved",
      at: now
    });
    return run;
  }

  if (role === "reviewer" && outcome.type === "changes_requested") {
    if (!outcome.feedback?.trim()) throw new TypeError("Reviewer feedback is required");
    run.lastFeedback = outcome.feedback.trim();
    handoff(run, "reviewer", "developer", "changes_requested", now);
    run.iteration += 1;
    return run;
  }

  throw new Error(`Outcome "${outcome.type}" is not valid for role "${role}"`);
}

export function resumeRun(previous, answer, { now = new Date().toISOString() } = {}) {
  assertRun(previous);
  if (previous.status !== "waiting_for_user") throw new Error("Run is not waiting for the user");
  if (!answer?.trim()) throw new TypeError("A user answer is required");
  const run = clone(previous);
  run.status = "running";
  run.lastFeedback = answer.trim();
  run.updatedAt = now;
  return run;
}

export function stopRun(previous, { now = new Date().toISOString(), reason = "stopped_by_user" } = {}) {
  assertRun(previous);
  if (previous.status !== "running" && previous.status !== "waiting_for_user") {
    throw new Error("Run is already terminal");
  }
  const run = clone(previous);
  run.status = "stopped";
  run.currentRole = null;
  run.updatedAt = now;
  run.completedAt = now;
  run.handoffs.push({
    sequence: run.handoffs.length + 1,
    from: run.currentRole ?? previous.currentRole,
    to: null,
    reason,
    at: now
  });
  return run;
}

export const TEAM_ROLES = ROLES;
