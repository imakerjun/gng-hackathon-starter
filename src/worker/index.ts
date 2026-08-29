import type { Env } from "./types";
import { newCapability } from "./crypto";
import { cleanDisplayName, parseCode, parseKind } from "./validation";
import { newCode } from "@experiential/game-duty-desk/domain";
import { GAME_MANIFESTS } from "../game-registry";
import gamePage from "../../index.html?raw";
export { YoilSession } from "./session";

const API_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: API_HEADERS });
}

function roomRoute(pathname: string): { code: string; action: string } | null {
  const match = pathname.match(/^\/api\/rooms\/([A-HJ-NP-Z2-9]{4})(?:\/(join|resume|export|ws|command))?$/);
  return match ? { code: match[1], action: match[2] || "snapshot" } : null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") {
      const health = env.SESSIONS.get(env.SESSIONS.idFromName("__health__"));
      const storage = await health.fetch("https://session.internal/health");
      return json({ ok: storage.ok, service: "duty-desk", schemaVersion: "duty-desk:v1", durableObject: storage.ok ? "sqlite" : "unavailable", now: Date.now() }, storage.ok ? 200 : 503);
    }
    if (url.pathname === "/api/games" && request.method === "GET") return json({ games: GAME_MANIFESTS });
    if (url.pathname === "/api/rooms" && request.method === "POST") {
      try {
        const body = await request.json() as { displayName?: unknown; kind?: unknown };
        const displayName = cleanDisplayName(body.displayName);
        const kind = parseKind(body.kind);
        const reserved = new Set(["JOIN", "HOST", "DUTY", "PLAY", "ROOM", "TEST", "INIT", "WAIT"]);
        for (let attempt = 0; attempt < 8; attempt += 1) {
          const code = newCode();
          if (reserved.has(code)) continue;
          const playerId = crypto.randomUUID();
          const token = newCapability();
          const stub = env.SESSIONS.get(env.SESSIONS.idFromName(code));
          const initialized = await stub.fetch("https://session.internal/init", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ code, kind, playerId, token, displayName }),
          });
          if (initialized.status === 409) continue;
          if (!initialized.ok) return initialized;
          return json({ code, playerId, token, kind }, 201);
        }
        return json({ error: "busy", message: "방 코드를 만들지 못했습니다. 다시 눌러 주세요." }, 503);
      } catch (error) {
        return json({ error: "invalid_request", message: error instanceof Error ? error.message : "잘못된 요청입니다." }, 400);
      }
    }
    if (url.pathname === "/api/rooms/join" && request.method === "POST") {
      try {
        const body = await request.json() as { code?: unknown; displayName?: unknown };
        const code = parseCode(body.code);
        const displayName = cleanDisplayName(body.displayName);
        const stub = env.SESSIONS.get(env.SESSIONS.idFromName(code));
        const joined = await stub.fetch("https://session.internal/dispatch", {
          method: "POST",
          headers: { "content-type": "application/json", "x-session-action": "join" },
          body: JSON.stringify({ displayName }),
        });
        return joined;
      } catch (error) {
        return json({ error: "invalid_request", message: error instanceof Error ? error.message : "잘못된 요청입니다." }, 400);
      }
    }
    const route = roomRoute(url.pathname);
    if (route) {
      const stub = env.SESSIONS.get(env.SESSIONS.idFromName(route.code));
      const headers = new Headers(request.headers);
      headers.set("x-session-action", route.action);
      headers.set("x-session-id", route.code);
      return stub.fetch(new Request("https://session.internal/dispatch", { method: request.method, headers, body: request.body, redirect: "manual" }));
    }
    if (url.pathname.startsWith("/api/")) return json({ error: "not_found", message: "API 경로를 찾을 수 없습니다." }, 404);
    return new Response(gamePage, {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    });
  },
} satisfies ExportedHandler<Env>;
