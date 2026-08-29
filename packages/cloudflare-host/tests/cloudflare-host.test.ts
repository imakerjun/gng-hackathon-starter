import { describe, expect, it } from "vitest";
import { applyGameCommand } from "@experiential/cloudflare-host";
import type { ServerGameDefinition } from "@experiential/simulation-kit";

const echo = {
  manifest: {
    id: "echo",
    schemaVersion: 1,
    title: "echo",
    summary: "idempotency",
    experientialIntent: "host",
    participantRange: { min: 1, max: 1 },
    expectedMinutes: 1,
    selfGuidedInstructions: ["ok"],
    finalePlan: { participantCount: 30, roomCount: 2, topology: "parallel", participantRoles: ["p"], setupInstructions: ["a"], contingency: "paper" },
  },
  validateConfig: () => ({}),
  create: (_config, _context) => ({ n: 0 }),
  validateJoin: () => undefined,
  onParticipantJoined: () => [],
  decide: (_state, action: { type: "inc" }) => ({ ok: true as const, events: [action] }),
  fold: (state, _event) => ({ n: state.n + 1 }),
  project: (state) => state,
  lifecycle: () => ({ acceptingParticipants: true, complete: false }),
} satisfies ServerGameDefinition<object, { n: number }, { type: "inc" }, { type: "inc" }, { n: number }>;

describe("generic game host", () => {
  it("folds a game definition once for an idempotency key", () => {
    const stored = { version: 0, events: [] as Array<{ type: "inc" }>, state: echo.create({}, { now: 0, sessionId: "s1" }), commandIds: [] as string[] };
    const context = { now: 1, sessionId: "s1", participantId: "p1", commandId: "c1" };
    const first = applyGameCommand(echo, stored, { type: "inc" }, context, "c1");
    const retry = applyGameCommand(echo, first.stored, { type: "inc" }, context, "c1");
    expect(first.stored.version).toBe(1);
    expect(retry.stored).toBe(first.stored);
  });
});
