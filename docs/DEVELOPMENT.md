# Development workflow

## Core

Requirements: Node.js 20 or newer. No Hermes checkout, Electron build, or dependency install is needed for the pure core tests.

```sh
npm run check
```

## Hermes Desktop preview

The disk plugin is `plugin.js`. Copy the repository contents into:

```text
$HERMES_HOME/desktop-plugins/hermes-autonomous-team/
```

The folder name must match the plugin id. In Hermes Desktop, enable **Autonomous Team** under Capabilities → Plugins (classic) or Hermes Market → Plugins (redesign). Reload desktop plugins after changing the entry file if hot reload does not pick it up.

The current entry is a non-operational UI shell. It intentionally does not send prompts or create group runs until the host adapter and persistence behavior have been verified.

## CI

GitHub Actions runs the pure core test suite on Node 20 and 22. Hermes integration tests will be added to a separate compatibility job so everyday changes to orchestration logic do not require a full Desktop build.
