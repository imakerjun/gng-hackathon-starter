import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

async function command(code: string, token: string, action: Record<string, unknown>) {
  return SELF.fetch(`https://example.test/api/rooms/${code}/command`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ action }),
  });
}

describe("duty-desk worker", () => {
  it("reports the active schema", async () => {
    const response = await SELF.fetch("https://example.test/api/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, schemaVersion: "duty-desk:v1", durableObject: "sqlite" });
  });

  it("creates a room, lets a second player join, and starts", async () => {
    const createdResponse = await SELF.fetch("https://example.test/api/rooms", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ displayName: "민지", kind: "team" }),
    });
    expect(createdResponse.status).toBe(201);
    const created = await createdResponse.json() as { code: string; token: string };
    const joinedResponse = await SELF.fetch("https://example.test/api/rooms/join", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: created.code, displayName: "하준" }),
    });
    expect(joinedResponse.status).toBe(201);
    const started = await command(created.code, created.token, { type: "start" });
    expect(started.status).toBe(200);
    const body = await started.json() as { view: { phase: string; players: unknown[] } };
    expect(body.view.phase).toBe("brief");
    expect(body.view.players).toHaveLength(2);
  });

  it("rejects asking during the role brief", async () => {
    const created = await (await SELF.fetch("https://example.test/api/rooms", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ displayName: "민지", kind: "practice" }),
    })).json() as { code: string; token: string };
    await command(created.code, created.token, { type: "start" });
    const asked = await command(created.code, created.token, { type: "ask", questionId: "chunk" });
    expect(asked.status).toBe(400);
  });

  it("rejects a second person in practice", async () => {
    const created = await (await SELF.fetch("https://example.test/api/rooms", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ displayName: "민지", kind: "practice" }),
    })).json() as { code: string };
    const late = await SELF.fetch("https://example.test/api/rooms/join", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: created.code, displayName: "침입" }),
    });
    expect(late.status).toBe(400);
  });

  it("rejects a missing name", async () => {
    const response = await SELF.fetch("https://example.test/api/rooms", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ displayName: "" }),
    });
    expect(response.status).toBe(400);
  });
});
