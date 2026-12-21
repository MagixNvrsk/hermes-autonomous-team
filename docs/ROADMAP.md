# Roadmap

## Status key
- **Done**: implemented and verified in this repository or confirmed in the referenced Hermes source.
- **In progress**: active work, not yet complete.
- **Blocked**: requires a host-side Hermes change or a verified external contract.

## Phase 1 — independent foundation

- [x] Create standalone repository and working branch `feature/orchestration-foundation`.
- [x] Establish a framework-independent orchestration state machine.
- [x] Add unit tests for role transitions, review loops, pause/resume, stop, and immutability.
- [x] Add independent GitHub Actions CI for Node 20 and 22.
- [x] Verify CI run [#50724140311](https://github.com/MagixNvrsk/hermes-autonomous-team/actions/runs/50724140311): both Node jobs passed.
- [x] Verify CI run [#50724455906](https://github.com/MagixNvrsk/hermes-autonomous-team/actions/runs/50724455906): run-store tests and core tests passed on Node 20 and 22.
- [x] Verify the Desktop disk-plugin delivery model and public SDK contracts for plugin registration, settings pages, storage, Gateway requests, and event subscriptions.

## Phase 2 — host integration boundary

- [x] Inspect the reference Bot Mode implementation in `hermes-agent` (group rounds, group room store, role types, and routing).
- [x] Confirm that the existing team loop is unbounded and serializes role turns through the normal group-member turn engine.
- [x] Confirm that group-room records, including autonomous-team state, are persisted through the hermes-bots plugin's own scoped storage.
- [x] Confirm that role execution depends on private Bot Mode room/member/session routing and lifecycle state, not just generic session RPC.
- [ ] Specify and review a versioned host adapter contract against concrete Hermes types and lifecycle events.
- [ ] Implement the thin host-side adapter in `hermes-agent` (required; the standalone plugin cannot access hermes-bots scoped storage or private Bot Mode internals).
- [x] Add a local Windows sync/build helper in the Hermes host repository (`scripts/local-build.ps1`) so full Desktop compilation and optional MSIX packaging can run on the user's PC rather than GitHub runners. The script is committed but still needs a first execution on the user's Windows machine.
- [ ] Add host adapter contract tests and compatibility/version negotiation.

## Phase 3 — standalone plugin runtime

- [x] Add a non-operational disk-plugin shell using documented SDK registration APIs.
- [x] Implement validated, versioned run persistence using this plugin's own `ctx.storage` contract (isolated fake-storage tests).
- [ ] Implement room/member selection and distinct Developer/Tester/Reviewer assignment UI.
- [ ] Connect run creation, role dispatch, completion events, cancellation, and recovery through the host adapter.
- [ ] Implement visible iteration, active role, handoff history, and user-attention state.
- [ ] Add deterministic adapter fake tests and plugin-level integration tests.

## Phase 4 — verification and migration

- [ ] Run end-to-end tests in Hermes Desktop with local and routed/remote agents.
- [ ] Verify restart recovery, stop behavior, duplicate dispatch prevention, and no cross-room/profile resume.
- [ ] Demonstrate feature parity with PR #1 before migrating users.
- [ ] Keep PR #1 in `MagixNvrsk/hermes-agent` as the fallback until parity is demonstrated; do not merge or close it as part of this work.

## Verified architectural findings (2026-12-21)

- The native Desktop disk plugin is plain ESM and does not require a Desktop build for ordinary plugin changes.
- The public SDK documents `ctx.storage.get(key, fallback)` and `ctx.storage.set(key, value)`, `ctx.onEvent(type, listener)`, `host.request(method, params)`, and identity-aware `host.requestProfile(route, method, params)`.
- Bot Mode's `GroupAutonomousTeam` is part of the `GroupChat` record. The current pipeline runs Developer → Tester → Reviewer serially, records durable handoffs, and loops without a fixed iteration ceiling until approval, failure, or cancellation.
- Bot Mode persists room records using the hermes-bots plugin context's scoped storage key `group-chats`. A separate plugin receives its own storage namespace and cannot read that data directly.
- Role execution calls internal group-round/member machinery and routes member-specific requests via `requestForBot`, including profile-aware routing. Generic `host.request` alone does not provide this complete lifecycle contract.
- Consequence: a small host-side adapter is required. The standalone plugin can still own orchestration policy, UI, run metadata, and most tests; full Hermes rebuilds should be needed only when changing the adapter itself, not for normal plugin development.

## Next bounded step

Run `scripts/local-build.ps1` on the user's Windows machine once to validate the local tool bootstrap and Desktop build path. Then finalize the adapter's exact API against the current Bot Mode call graph: room identity and member descriptors, dispatch input/output, completion/failure semantics, stop/interruption, and restart reconciliation. Only then add the host adapter; do not guess Gateway RPC names. In parallel, wire the run store into the plugin runtime only after its lifecycle and async semantics are confirmed against the SDK implementation.
