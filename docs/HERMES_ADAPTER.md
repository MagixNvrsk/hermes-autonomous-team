# Hermes adapter contract

This is the proposed boundary between the independently shipped plugin and Hermes Desktop. It is a design contract, not a claim that the current public SDK already implements these operations.

## Required capabilities

The adapter must expose documented, versioned operations for:

- Discovering and selecting a group room and its members.
- Resolving a role to the configured Hermes agent.
- Sending a role prompt into the correct room/session.
- Receiving the authoritative completion result for that specific request.
- Stopping an in-flight role execution.
- Listing/reconciling in-flight requests after Desktop/Gateway restart.
- Identifying the active host/profile and room so persisted work is never resumed in the wrong context.

## Proposed interface

```ts
interface AutonomousTeamHostAdapter {
  readonly contractVersion: 1;
  listRooms(): Promise<TeamRoom[]>;
  getRoom(roomId: string): Promise<TeamRoom | null>;
  runRole(input: {
    runId: string;
    iteration: number;
    role: "developer" | "tester" | "reviewer";
    roomId: string;
    agentId: string;
    prompt: string;
    idempotencyKey: string;
  }): Promise<{ requestId: string }>;
  getRequest(requestId: string): Promise<
    | { status: "running" }
    | { status: "completed"; text: string }
    | { status: "failed"; error: string }
    | { status: "unknown" }
  >;
  stopRequest(requestId: string): Promise<void>;
  subscribe(listener: (event: TeamRequestEvent) => void): () => void;
}
```

The concrete shape must be reconciled with Hermes Gateway JSON-RPC and the current Bot Mode implementation before coding the adapter.

## Compatibility strategy

- The plugin declares the minimum adapter contract version it supports.
- Missing or older adapters produce a clear compatibility message; no private-import fallback.
- The host adapter remains intentionally small and should not contain orchestration policy.
- Contract tests run independently against a fake adapter. Hermes integration tests verify the adapter against a real test Gateway.
