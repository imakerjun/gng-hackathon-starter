import { describe, expect, it } from "vitest";
import {
  ACTIONS,
  CORRECT_SEQUENCE,
  PRACTICE_SECONDS,
  START_HEALTH,
  apply,
  createState,
  expertAnswer,
  project,
  tick,
} from "../src/domain";

function room(kind: "team" | "practice" = "team", now = 1_000_000) {
  return createState({ kind, code: "K7M2", now });
}

function joinAll(kind: "team" | "practice" = "team") {
  let state = room(kind);
  const names = kind === "practice" ? ["민지"] : ["민지", "하준", "소이"];
  names.forEach((name, index) => {
    const decision = apply(state, { type: "join", playerId: `p${index}`, name }, 1_000_000, "system");
    if (!decision.ok) throw new Error(decision.message);
    state = decision.state;
  });
  return state;
}

function running() {
  const joined = joinAll();
  const started = apply(joined, { type: "start" }, 1_000_000, "p0");
  if (!started.ok) throw new Error(started.message);
  return tick(started.state, 1_000_000 + 16_000);
}

describe("duty-desk domain", () => {
  it("assigns floor then ask in join order", () => {
    const state = joinAll();
    expect(state.players.map((player) => player.role)).toEqual(["floor", "ask", "ask"]);
  });

  it("keeps CTA answers thin until the recommended order is followed", () => {
    expect(expertAnswer([], "direct").quality).toBe("thin");
    expect(expertAnswer([], "select").quality).toBe("thin");
    expect(expertAnswer(["chunk"], "select").quality).toBe("rich");
    expect(expertAnswer(["chunk", "select"], "search").quality).toBe("rich");
    expect(expertAnswer(["chunk", "select", "search"], "sequence").text).toMatch(/주문 유입 잠시 멈춤/);
    expect(expertAnswer([], "sequence").quality).toBe("thin");
  });

  it("restores the system only along the lowered-gradient sequence", () => {
    let state = running();
    for (const actionId of CORRECT_SEQUENCE) {
      const proposed = apply(state, { type: "propose", actionId }, state.lastDecayAt, "p0");
      if (!proposed.ok) throw new Error(proposed.message);
      const confirmed = apply(proposed.state, { type: "confirm" }, proposed.state.lastDecayAt, "p1");
      if (!confirmed.ok) throw new Error(confirmed.message);
      state = confirmed.state;
    }
    expect(state.phase).toBe("debrief");
    expect(state.outcome).toBe("restored");
    expect(state.health).toBeGreaterThan(START_HEALTH);
  });

  it("punishes the novice restart and unconfirmed execution", () => {
    const state = running();
    const proposed = apply(state, { type: "propose", actionId: "restart-order" }, state.lastDecayAt, "p0");
    if (!proposed.ok) throw new Error(proposed.message);
    const forced = apply(proposed.state, { type: "force" }, proposed.state.lastDecayAt, "p0");
    if (!forced.ok) throw new Error(forced.message);
    expect(forced.state.health).toBe(state.health - 18 - 10);
    expect(forced.state.executed[0]?.closed).toBe(false);
  });

  it("hides expert answers from the floor view", () => {
    const state = running();
    const asked = apply(state, { type: "ask", questionId: "chunk" }, state.lastDecayAt, "p1");
    if (!asked.ok) throw new Error(asked.message);
    const floor = project(asked.state, "p0", asked.state.lastDecayAt);
    const ask = project(asked.state, "p1", asked.state.lastDecayAt);
    expect(floor?.ask.answers).toEqual([]);
    expect(ask?.ask.answers[0]?.text).toMatch(/네 덩어리/);
    expect(floor?.role).toBe("floor");
    expect(ask?.role).toBe("ask");
  });

  it("starts a 3-minute practice for one person who can use both roles", () => {
    const joined = joinAll("practice");
    const started = apply(joined, { type: "start" }, 1_000_000, "p0");
    if (!started.ok) throw new Error(started.message);
    expect(started.state.durationSeconds).toBe(PRACTICE_SECONDS);
    const live = tick(started.state, 1_000_000 + 16_000);
    const asked = apply(live, { type: "ask", questionId: "chunk" }, live.lastDecayAt, "p0");
    expect(asked.ok).toBe(true);
    expect(ACTIONS.map((item) => item.id)).toContain("pause-inflow");
  });

  it("refuses a second practice join and a two-person start with one player", () => {
    const one = joinAll("practice");
    expect(apply(one, { type: "join", playerId: "x", name: "침입" }, 1, "x").ok).toBe(false);
    const team = room("team");
    const only = apply(team, { type: "join", playerId: "p0", name: "민지" }, 1, "system");
    if (!only.ok) throw new Error(only.message);
    expect(apply(only.state, { type: "start" }, 1, "p0").ok).toBe(false);
  });
});
