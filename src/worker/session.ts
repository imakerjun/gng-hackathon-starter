import { DurableObject } from "cloudflare:workers";
import { hashCapability, newCapability } from "./crypto";
import type { Env, ServerMessage, SocketAttachment } from "./types";
import { cleanDisplayName } from "./validation";
import { apply, createState, nextWakeAt, project, tick, type DutyAction, type DutyState } from "@experiential/game-duty-desk/domain";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const RETENTION_MS = 24 * 60 * 60 * 1000;

interface StoredPlayer {
  tokenHash: string;
  playerId: string;
  createdAt: number;
}

interface RoomRecord {
  state: DutyState;
  players: StoredPlayer[];
  expiresAt: number;
  revision: number;
}

const ACTIONS = new Set([
  "start", "ask", "propose", "confirm", "force",
]);

export class YoilSession extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => this.createSchema());
  }

  private createSchema(): void {
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    `);
  }

  async fetch(request: Request): Promise<Response> {
    const action = request.headers.get("x-session-action") || new URL(request.url).pathname.slice(1);
    try {
      if (action === "health") {
        const row = [...this.ctx.storage.sql.exec<{ ok: number }>("SELECT 1 AS ok")][0];
        return this.json({ ok: row?.ok === 1, store: "sqlite" });
      }
      if (action === "init" && request.method === "POST") return await this.initialize(await request.json());
      if (!this.getRoom()) return this.json({ error: "not_found", message: "방을 찾을 수 없습니다." }, 404);
      if (action === "join" && request.method === "POST") return await this.join(await request.json());
      if (action === "resume" && request.method === "POST") return await this.resume(await request.json());
      if (action === "command" && request.method === "POST") return await this.httpCommand(request, await request.json());
      if (action === "export" && request.method === "GET") return this.exportRoom();
      if (action === "ws" && request.headers.get("upgrade")?.toLowerCase() === "websocket") return this.upgrade();
      return this.json({ error: "method_not_allowed", message: "지원하지 않는 요청입니다." }, 405);
    } catch (error) {
      return this.json({ error: "invalid_request", message: error instanceof Error ? error.message : "잘못된 요청입니다." }, 400);
    }
  }

  private async initialize(body: unknown): Promise<Response> {
    if (this.getRoom()) return this.json({ error: "already_initialized" }, 409);
    const { code, kind, playerId, token, displayName } = body as {
      code: string; kind: "team" | "practice"; playerId: string; token: string; displayName: string;
    };
    const now = Date.now();
    const created = createState({ kind, code, now });
    const joined = apply(created, { type: "join", playerId, name: displayName }, now, playerId);
    if (!joined.ok) throw new Error(joined.message);
    const room: RoomRecord = {
      state: joined.state,
      players: [{ tokenHash: await hashCapability(token), playerId, createdAt: now }],
      expiresAt: 0,
      revision: 1,
    };
    this.setRoom(room);
    await this.schedule(room);
    return this.json({ ok: true }, 201);
  }

  private async join(body: unknown): Promise<Response> {
    const displayName = cleanDisplayName((body as { displayName?: unknown }).displayName);
    const room = this.requireRoom();
    const now = Date.now();
    const playerId = crypto.randomUUID();
    const token = newCapability();
    const decision = apply(tick(room.state, now), { type: "join", playerId, name: displayName }, now, playerId);
    if (!decision.ok) return this.json({ error: decision.code, message: decision.message }, 400);
    room.state = decision.state;
    room.players.push({ tokenHash: await hashCapability(token), playerId, createdAt: now });
    room.revision += 1;
    this.setRoom(room);
    this.broadcast(room, now);
    return this.json({ code: room.state.code, playerId, token, kind: room.state.kind }, 201);
  }

  private async resume(body: unknown): Promise<Response> {
    const token = typeof (body as { token?: unknown })?.token === "string" ? (body as { token: string }).token : "";
    const record = await this.findPlayer(token);
    if (!record) return this.json({ error: "unauthorized", message: "참가 권한을 확인할 수 없습니다." }, 401);
    const room = this.requireRoom();
    const now = Date.now();
    room.state = tick(room.state, now);
    this.setRoom(room);
    return this.json({ playerId: record.playerId, view: project(room.state, record.playerId, now) });
  }

  private async httpCommand(request: Request, body: unknown): Promise<Response> {
    const token = bearer(request);
    const record = token ? await this.findPlayer(token) : null;
    if (!record) return this.json({ error: "unauthorized", message: "참가 권한을 확인할 수 없습니다." }, 401);
    const action = parseAction(((body as { action?: Record<string, unknown> }).action || {}) as Record<string, unknown>);
    if (!action) return this.json({ error: "invalid_action", message: "행동을 읽을 수 없습니다." }, 400);
    const room = this.requireRoom();
    const now = Date.now();
    const decision = apply(tick(room.state, now), action, now, record.playerId);
    if (!decision.ok) return this.json({ error: decision.code, message: decision.message }, 400);
    room.state = decision.state;
    room.revision += 1;
    if (room.state.phase === "debrief" && room.expiresAt === 0) room.expiresAt = now + RETENTION_MS;
    this.setRoom(room);
    await this.schedule(room);
    this.broadcast(room, now);
    return this.json({ view: project(room.state, record.playerId, now) });
  }

  private exportRoom(): Response {
    const room = this.requireRoom();
    return this.json({ state: room.state, revision: room.revision });
  }

  private upgrade(): Response {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.serializeAttachment({ authenticated: false } satisfies SocketAttachment);
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    let message: { type?: string; token?: string; id?: string; action?: Record<string, unknown> };
    try { message = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw)); }
    catch { return this.send(ws, { type: "rejection", code: "invalid_json", message: "메시지를 읽을 수 없습니다." }); }
    const attachment = (ws.deserializeAttachment() || { authenticated: false }) as SocketAttachment;
    if (!attachment.authenticated) {
      if (message.type !== "authenticate" || !message.token) return this.send(ws, { type: "rejection", code: "authentication_required", message: "먼저 인증해야 합니다." });
      const record = await this.findPlayer(message.token);
      if (!record) { this.send(ws, { type: "rejection", code: "unauthorized", message: "권한을 확인할 수 없습니다." }); ws.close(1008, "Unauthorized"); return; }
      ws.serializeAttachment({ authenticated: true, playerId: record.playerId } satisfies SocketAttachment);
      const room = this.requireRoom();
      const now = Date.now();
      this.send(ws, { type: "authenticated", playerId: record.playerId });
      const view = project(tick(room.state, now), record.playerId, now);
      this.send(ws, { type: "view", serverTime: now, view });
      return;
    }
    if (message.type !== "command" || !message.id || !message.action) {
      return this.send(ws, { type: "rejection", code: "invalid_message", message: "명령 형식이 올바르지 않습니다." });
    }
    await this.applyCommand(ws, attachment.playerId!, message.id, message.action);
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string, wasClean: boolean): Promise<void> {
    ws.close(code, reason || (wasClean ? "Closed" : "Disconnected"));
  }
  async webSocketError(ws: WebSocket): Promise<void> { ws.close(1011, "WebSocket error"); }

  private async applyCommand(ws: WebSocket, playerId: string, commandId: string, raw: Record<string, unknown>): Promise<void> {
    if (!commandId || commandId.length > 100) return this.send(ws, { type: "rejection", code: "invalid_command_id", message: "명령 ID가 필요합니다." });
    const action = parseAction(raw);
    if (!action) return this.send(ws, { type: "rejection", code: "invalid_action", message: "행동을 읽을 수 없습니다.", commandId });
    const room = this.requireRoom();
    const now = Date.now();
    const decision = apply(tick(room.state, now), action, now, playerId);
    if (!decision.ok) return this.send(ws, { type: "rejection", code: decision.code, message: decision.message, commandId });
    room.state = decision.state;
    room.revision += 1;
    if (room.state.phase === "debrief" && room.expiresAt === 0) room.expiresAt = now + RETENTION_MS;
    this.setRoom(room);
    await this.schedule(room);
    this.broadcast(room, now);
  }

  async alarm(): Promise<void> {
    const room = this.getRoom();
    if (!room) return;
    const now = Date.now();
    if (room.expiresAt > 0 && now >= room.expiresAt) {
      for (const socket of this.ctx.getWebSockets()) socket.close(1001, "Session expired");
      await this.ctx.storage.deleteAll();
      return;
    }
    const before = room.state.phase;
    const health = room.state.health;
    room.state = tick(room.state, now);
    if (room.state.phase !== before || room.state.health !== health) {
      room.revision += 1;
      if (room.state.phase === "debrief" && room.expiresAt === 0) room.expiresAt = now + RETENTION_MS;
      this.setRoom(room);
      this.broadcast(room, now);
    }
    await this.schedule(room);
  }

  private broadcast(room: RoomRecord, now: number): void {
    for (const socket of this.ctx.getWebSockets()) {
      const attachment = socket.deserializeAttachment() as SocketAttachment | null;
      if (!attachment?.authenticated || !attachment.playerId) continue;
      const view = project(room.state, attachment.playerId, now);
      this.send(socket, { type: "view", serverTime: now, view });
    }
  }

  private send(ws: WebSocket, message: ServerMessage): void { ws.send(JSON.stringify(message)); }
  private json(body: unknown, status = 200): Response { return Response.json(body, { status, headers: JSON_HEADERS }); }
  private getRoom(): RoomRecord | null {
    const row = [...this.ctx.storage.sql.exec<{ value: string }>("SELECT value FROM metadata WHERE key = 'room'")][0];
    return row ? JSON.parse(row.value) as RoomRecord : null;
  }
  private requireRoom(): RoomRecord {
    const value = this.getRoom();
    if (!value) throw new Error("방을 찾을 수 없습니다.");
    return value;
  }
  private setRoom(room: RoomRecord): void {
    this.ctx.storage.sql.exec("INSERT INTO metadata(key, value) VALUES ('room', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", JSON.stringify(room));
  }
  private async findPlayer(token: string): Promise<StoredPlayer | null> {
    if (!token) return null;
    const hash = await hashCapability(token);
    const room = this.getRoom();
    return room?.players.find((item) => item.tokenHash === hash) ?? null;
  }
  private async schedule(room: RoomRecord): Promise<void> {
    const wake = nextWakeAt(room.state);
    const expiry = room.expiresAt > 0 ? room.expiresAt : null;
    const next = [wake, expiry].filter((value): value is number => typeof value === "number");
    if (!next.length) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(Math.max(Date.now() + 1, Math.min(...next)));
  }
}

function bearer(request: Request): string | null {
  const value = request.headers.get("authorization");
  return value?.startsWith("Bearer ") ? value.slice(7) : null;
}

function parseAction(raw: Record<string, unknown>): DutyAction | null {
  const type = raw.type;
  if (typeof type !== "string" || !ACTIONS.has(type)) return null;
  if (type === "start" || type === "confirm" || type === "force") return { type };
  if (type === "ask" && typeof raw.questionId === "string") return { type, questionId: raw.questionId as DutyAction extends { questionId: infer Q } ? Q : never };
  if (type === "propose" && typeof raw.actionId === "string") return { type, actionId: raw.actionId as never };
  return null;
}
