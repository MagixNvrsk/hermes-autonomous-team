# Architecture

## Product boundary

This repository owns the Autonomous Team feature. Hermes remains the host application and provides a narrow public integration adapter. The plugin must not import private files from `apps/desktop/src/plugins/hermes-bots` or any other Hermes application internals.

## Components

1. **Orchestration core** — framework-independent state machine. It owns roles, iterations, transitions, terminal states, and handoff records.
2. **Hermes Desktop UI** — a disk-loaded `@hermes/plugin-sdk` plugin. It contributes a team pane, settings, status, and history.
3. **Hermes adapter** — a small host-side compatibility surface for creating/using group rooms, invoking a selected agent, observing completion, stopping a turn, and recovering active work.
4. **Persistence** — plugin-scoped storage for run snapshots and handoff journal. Writes must be serialized and recoverable.
5. **Tests** — core tests run with Node and do not build Hermes. Adapter contract tests use a fake host. A small compatibility workflow checks supported Hermes SDK/adapter versions.

## State machine

`Developer → Tester → Reviewer → Approved`

- Developer completion hands work to Tester.
- Tester pass hands work to Reviewer.
- Tester failure returns to Developer and increments the iteration.
- Reviewer approval completes the run.
- Reviewer change request returns to Developer and increments the iteration.
- A role may request user input; the run pauses and resumes with the user's answer.
- There is no configured maximum iteration count. Stop is always available.

The pure transition engine is implemented in `src/core/orchestrator.js`.

## Reliability invariants

- At most one active role execution per run.
- Every role transition is journaled.
- State and journal are persisted before dispatching the next role.
- A restart must reconcile persisted in-flight work with the host before resubmitting anything.
- Duplicate completion events must be idempotent.
- Stale completions must not advance a newer run or iteration.
- Disabling/unloading the plugin must not silently erase active runs.
- The user is notified on completion or when a decision/input is required, not after every handoff.

## Delivery

The Desktop disk plugin is loaded from `$HERMES_HOME/desktop-plugins/hermes-autonomous-team/plugin.js`. It is plain ESM and is not bundled into the Hermes app. Plugin-specific CI tests the pure core and SDK contract. Full Hermes CI remains necessary when the host adapter changes.
