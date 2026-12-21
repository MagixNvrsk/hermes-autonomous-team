# Roadmap

- [x] Create standalone repository.
- [x] Establish a framework-independent orchestration state machine.
- [x] Add unit tests for role transitions, review loops, pause/resume, stop, and immutability.
- [ ] Verify public Desktop SDK storage and Gateway request contracts against the pinned Hermes revision.
- [ ] Implement the host-side adapter for operations not exposed by the public SDK.
- [ ] Implement plugin UI, settings, run creation, and handoff history.
- [ ] Add serialized durable persistence and restart reconciliation.
- [ ] Add adapter contract tests and compatibility checks.
- [ ] Add plugin CI and validate it on GitHub Actions.
- [ ] Run end-to-end testing in Hermes Desktop.
- [ ] Migrate the working implementation from PR #1 only after parity is demonstrated.

PR #1 in `MagixNvrsk/hermes-agent` remains the fallback implementation until the standalone plugin reaches feature parity. It must not be merged or closed as part of this migration.
