# Agent instructions

## Project objective
Build an independently maintained Hermes Desktop disk plugin that coordinates three distinct Hermes agents in this order:

1. Developer implements the task and reports changed files and risks.
2. Tester independently runs relevant checks and ends with `[TEAM: TESTS_PASS]` or `[TEAM: TESTS_FAIL]`.
3. Reviewer reviews the implementation and test report and ends with `[TEAM: APPROVED]` or `[TEAM: CHANGES_REQUESTED]`.

A failed test or requested changes returns work to Developer and starts another iteration. There is no arbitrary iteration ceiling. Stop only on approval, an explicit stop, an unrecoverable failure, or a genuine need for user input. Notify the user at completion or when input is required.

## Repository and branch discipline
- Main working repository: `MagixNvrsk/hermes-autonomous-team`.
- Active branch: `feature/orchestration-foundation`.
- Keep implementation, tests, docs, and CI changes on this branch unless the user explicitly directs otherwise.
- The reference implementation is PR #1 in `MagixNvrsk/hermes-agent`, branch `feature/autonomous-team-mode`. Do not merge or close that PR as part of this work.
- Do not claim a feature is implemented until its code and tests exist. Do not claim CI is green without checking the corresponding GitHub Actions run.

## Architecture constraints
- The standalone deliverable is a Hermes Desktop disk plugin: plain ESM in `plugin.js`, loaded from `$HERMES_HOME/desktop-plugins/<id>/plugin.js`; ordinary plugin edits should not require rebuilding Hermes Desktop.
- Use only documented public `@hermes/plugin-sdk` APIs from disk plugins. Never import private Hermes source modules.
- The verified SDK exposes `ctx.storage.get/set`, `ctx.onEvent`, `host.request`, and `host.requestProfile`. Do not invent Gateway method names or parameter shapes.
- The current Bot Mode implementation owns group rooms, per-member sessions, routing, turn completion, interruption, recovery, and durable room records. Its room data is in the hermes-bots plugin's scoped storage. A separate plugin cannot directly read that namespace.
- Therefore, do not implement a fake direct-room integration in the standalone plugin. First establish a small, versioned host adapter in Hermes Desktop that exposes the required group-room and role-dispatch lifecycle. Keep orchestration policy, UI, state machine, tests, and docs in this repository.
- Keep the adapter thin: room/member discovery, identity-safe dispatch/routing, completion/failure events, interruption, and restart reconciliation. Do not move the Developer/Tester/Reviewer policy into the host adapter.
- Persist run state in this plugin's own `ctx.storage`; validate stored data and use versioned records. Never resume against a different host/profile/room identity.

## Development workflow
- Run `npm run check` for core changes.
- Add deterministic unit tests for state transitions, recovery, idempotency, invalid input, and adapter contract behavior.
- Keep CI independent from the full Hermes build. Add separate compatibility/integration checks only where the host adapter is involved.
- Update `docs/ROADMAP.md` and relevant architecture docs in the same change as meaningful implementation progress.
- Record verified facts separately from proposals. If an API or behavior has not been confirmed in source/docs/tests, label it as unverified and do not build on an assumption.

## Current state
- Framework-independent orchestration state machine and unit tests exist.
- Plugin entry is only a non-operational UI shell; it does not dispatch agent requests.
- A versioned run-store module now wraps the documented `ctx.storage.get/set` surface; fake-storage tests cover save/load/remove, detached values, and corrupt/unsupported snapshots.
- CI runs 50724140311 and 50724455906 passed on Node 20 and Node 22. Run 50724455906 includes the new persistence tests.
- The Hermes host branch `feature/autonomous-team-mode` now contains `scripts/local-build.ps1` and `docs/local-windows-build.md`. It syncs via fetch + fast-forward-only pull, refuses dirty worktrees, activates the pinned environment, installs locked dependencies, runs Desktop checks/build, and optionally packages Windows MSIX or pushes committed changes. It has not yet been executed on the user's Windows PC.
- The host adapter contract is still a proposal; no real Hermes adapter or end-to-end plugin execution exists yet.

## Reporting
At each continuation, inspect repository state and latest CI, make a bounded implementation step, run/check tests, and update the roadmap. Report exact changed files, commit/branch, CI status, and remaining blockers in Russian.
