import type { YoilSession } from "./session";

export interface Env {
  SESSIONS: DurableObjectNamespace<YoilSession>;
  ASSETS?: Fetcher;
}

export type ClientMessage =
  | { type: "authenticate"; token: string }
  | { type: "command"; id: string; action: Record<string, unknown> };

export type ServerMessage =
  | { type: "authenticated"; playerId: string }
  | { type: "view"; serverTime: number; view: unknown }
  | { type: "rejection"; code: string; message: string; commandId?: string };

export interface SocketAttachment {
  authenticated: boolean;
  playerId?: string;
}
