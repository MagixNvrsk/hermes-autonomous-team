# Hermes adapter contract

This document separates verified host behavior from the proposed public boundary. The interface below remains a proposal until its types and lifecycle are implemented and tested in `hermes-agent`.

## Why an adapter is required

The standalone plugin is a native Hermes Desktop disk plugin. The public SDK provides plugin-scoped persistence, Gateway JSON-RPC, profile-routed JSON-RPC, and Gateway event subscriptions. Those APIs do not expose the complete Bot Mode group-room lifecycle.

The current reference implementation in `MagixNvrsk/hermes-agent`, branch `feature/autonomous-team-mode`, establishes the following:

- `GroupAutonomousTeam` is stored inside the `GroupChat` record. Role assignments are durable member keys, not display names.
- `group-chat.ts` persists the room collection under the hermes-bots plugin's scoped storage key `group-chats`. The SDK scopes storage to each plugin id, so this standalone plugin cannot read or mutate that record.
- `group-rounds.ts` runs the autonomous loop serially through `runGroupRoundMember`. It persists active role, iteration, and handoff status, detects stranded turns, and harvests replies after restart.
- `routing.ts` resolves a member's owner route and dispatches through `host.requestProfile(route, method, params)` when required, falling back to `host.request` for local members. It also applies method-specific routing/error behavior.
- Stopping a room invalidates the room epoch and interrupts the member's active session. Correct cancellation therefore needs Bot Mode lifecycle cooperation, not merely an unrelated plugin-side flag.

These are source-confirmed facts. Do not bypass them by guessing Gateway method names or attempting to import private modules from a disk plugin.

## Required adapter responsibilities

The host adapter should be intentionally thin and expose:

1. **Room inventory and identity** — list/read rooms, immutable room id, host connection/profile identity, member descriptors, and reachability.
2. **Role assignment validation** — resolve three distinct durable member keys and reject missing, duplicate, or unreachable members.
3. **Serialized dispatch** — submit one role turn into the correct room/thread/member session using existing Bot Mode execution and routing.
4. **Authoritative result** — report completion with the exact committed reply, failure with a typed reason, or still-running state. A transcript marker alone is not a completion signal.
5. **Cancellation** — stop the active role request using the room's existing epoch/interrupt path.
6. **Recovery** — reconcile a persisted handoff with the real in-flight member turn and room transcript after Desktop/Gateway restart; never duplicate a request whose completion is uncertain.
7. **Events** — emit correlated lifecycle events carrying run, room, request, role, and iteration identifiers.
8. **Version negotiation** — expose a stable contract version and fail closed when unsupported.

The adapter must not contain Developer/Tester/Reviewer policy, iteration rules, approval-marker interpretation, UI, or plugin-owned run persistence.

## Proposed TypeScript contract (not yet implemented)

```ts
type TeamRole = 'developer' | 'tester' | 'reviewer'

interface TeamRoom {
  roomId: string
  hostConnectionId: string
  hostProfile: string
  members: TeamMember[]
}

interface TeamMember {
  memberKey: string
  name: string
  reachable: boolean
}

type TeamRequestState =
  | { status: 'queued' | 'running'; requestId: string }
  | { status: 'completed'; requestId: string; reply: string; completedAt: number }
  | { status: 'failed'; requestId: string; reason: string; retryable: boolean }
  | { status: 'cancelled'; requestId: string }

interface AutonomousTeamHostAdapter {
  readonly contractVersion: 1
  listRooms(): Promise<TeamRoom[]>
  getRoom(roomId: string): Promise<TeamRoom | null>
  dispatchRole(input: {
    runId: string
    iteration: number
    role: TeamRole
    roomId: string
    memberKey: string
    threadId: string
    prompt: string
    idempotencyKey: string
  }): Promise<{ requestId: string }>
  getRequest(requestId: string): Promise<TeamRequestState | { status: 'unknown' }>
  stopRequest(requestId: string): Promise<void>
  reconcileRun(input: {
    runId: string
    roomId: string
    hostConnectionId: string
    hostProfile: string
  }): Promise<TeamRequestState[]>
  subscribe(listener: (event: TeamRequestEvent) => void): () => void
}

interface TeamRequestEvent {
  runId: string
  roomId: string
  requestId: string
  role: TeamRole
  iteration: number
  state: TeamRequestState
}
```

The concrete contract may change after mapping to the existing Bot Mode context, but it must preserve the guarantees above. In particular, idempotency and recovery must be enforced by the host, not only by the plugin.

## Public SDK surface confirmed

From the Desktop Plugin SDK documentation:

- `ctx.storage.get(key, fallback)` and `ctx.storage.set(key, value)` provide plugin-scoped JSON persistence.
- `ctx.onEvent(type, listener)` subscribes to Gateway events and returns a disposer.
- `host.request(method, params)` sends active-Gateway JSON-RPC.
- `host.requestProfile(route, method, params)` routes to an exact profile route without changing the active chat or machine.
- Disk plugins are uncompiled ESM files; no Desktop build is required for ordinary plugin-only changes.

The SDK documentation does not define a public group-room dispatch/completion/recovery API. No Gateway method names for such an API are assumed here.

## Compatibility and failure behavior

- Plugin declares the minimum adapter contract version it supports.
- Missing or older adapters produce a clear compatibility message and disable run controls.
- Room/profile identity mismatch prevents dispatch and recovery.
- Unknown request state is not treated as failure or completion; it requires safe reconciliation.
- No retry may create a duplicate in-flight role request.
- Adapter errors are typed and surfaced without leaking credentials or private backend data.
