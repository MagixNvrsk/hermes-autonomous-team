# Hermes Autonomous Team

An independently developed Hermes Desktop plugin that coordinates a Developer → Tester → Reviewer workflow.

> Status: architecture and compatibility foundation. The plugin is not yet ready for production use.

## Goals

- Autonomous team execution with Developer, Tester, and Reviewer roles.
- Reviewer-driven iteration without an arbitrary cycle limit.
- Persistent run state and handoff history across Desktop restarts.
- User notification only when the run completes or requires user input.
- Independent plugin tests and CI; no full Hermes rebuild for ordinary plugin changes.

## Compatibility

This project targets the native Hermes Desktop Plugin SDK (`@hermes/plugin-sdk`), not the separate web-dashboard or Python/Gateway plugin systems.

The plugin will use only documented public SDK APIs. Any operation that currently depends on private Bot Mode internals must be exposed through a small, versioned Hermes adapter before it is used here.

## Development

The pure orchestration core is being developed and tested independently. Hermes integration will be enabled only after the adapter contract and supported Gateway operations are verified.

See:
- [Architecture](docs/ARCHITECTURE.md)
- [Hermes adapter contract](docs/HERMES_ADAPTER.md)
- [Roadmap](docs/ROADMAP.md)

## License

TBD.
