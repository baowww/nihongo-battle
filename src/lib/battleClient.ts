"use client";

import { API_BASE, WS_BASE } from "./config";
import type {
  ClientMessage,
  FighterId,
  JlptLevel,
  LeaderboardResponse,
  RoomStatePayload,
  ServerMessage,
  UserProfile,
} from "./types";

export async function fetchBattleTicket(params: {
  userId?: string;
  name: string;
  fighter: FighterId;
}): Promise<{ ticket: string; user: UserProfile } | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/battle/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: { ticket: string; user: UserProfile } };
    return json.data ?? null;
  } catch {
    return null;
  }
}

export async function fetchLeaderboard(userId?: string): Promise<LeaderboardResponse | null> {
  try {
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
    const res = await fetch(`${API_BASE}/api/v1/battle/ranking${query}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: LeaderboardResponse };
    return json.data ?? null;
  } catch {
    return null;
  }
}

const ROOM_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateRoomCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ROOM_ALPHABET[b % ROOM_ALPHABET.length]).join("");
}

function parseServerMessage(raw: unknown): ServerMessage | null {
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as ServerMessage;
  } catch {
    return null;
  }
}

export type LinkState = "idle" | "connecting" | "online" | "reconnecting" | "closed";

export class LobbyMatchClient {
  private ws: WebSocket | null = null;
  private matchId: string | null = null;
  private seat: string | null = null;
  private closed = false;
  private ended = false;
  private pingTimer: number | null = null;
  private retryTimer: number | null = null;
  private retryUntil = 0;

  constructor(
    private onMessage: (msg: ServerMessage) => void,
    private onLink: (state: LinkState) => void
  ) {}

  async startLobby(params: {
    userId?: string;
    name: string;
    level: JlptLevel;
    fighter: FighterId;
  }) {
    this.onLink("connecting");
    const session = await fetchBattleTicket({
      userId: params.userId,
      name: params.name,
      fighter: params.fighter,
    });
    if (this.closed) return;
    if (!session) {
      this.onMessage({
        t: "error",
        code: "server_unreachable",
        message: "Không kết nối được tới máy chủ đấu trí (cổng 3001).",
      });
      this.close();
      return;
    }

    const ws = new WebSocket(`${WS_BASE}/lobby?level=${encodeURIComponent(params.level)}`);
    this.ws = ws;

    ws.onopen = () => {
      this.raw(ws, { t: "hello", ticket: session.ticket, fighter: params.fighter });
      this.onLink("online");
      this.startPing(ws, 15_000);
    };

    ws.onmessage = (ev) => {
      const msg = parseServerMessage(ev.data);
      if (!msg || msg.t === "pong") return;
      if (msg.t === "match") {
        this.matchId = msg.matchId;
        this.seat = msg.seat;
        ws.onclose = null;
        this.stopPing();
        ws.close(1000, "matched");
        this.joinMatch();
        return;
      }
      this.onMessage(msg);
    };

    ws.onclose = () => {
      this.stopPing();
      if (!this.closed) {
        this.onMessage({ t: "error", code: "lobby_closed", message: "Mất kết nối sảnh chờ." });
      }
    };
  }

  enterMatch(matchId: string, seat: string) {
    this.matchId = matchId;
    this.seat = seat;
    this.joinMatch();
  }

  playBotNow() {
    if (this.ws) {
      this.raw(this.ws, { t: "play-bot" });
    }
  }

  sendAnswer(i: number, choiceId: string) {
    if (this.ws) {
      this.raw(this.ws, { t: "answer", i, choiceId });
    }
  }

  private joinMatch() {
    if (!this.matchId || !this.seat || this.closed) return;
    this.onLink(this.retryUntil ? "reconnecting" : "connecting");

    const ws = new WebSocket(`${WS_BASE}/match/${encodeURIComponent(this.matchId)}`);
    this.ws = ws;
    const seat = this.seat;

    ws.onopen = () => {
      this.retryUntil = 0;
      this.raw(ws, { t: "join", seat });
      this.onLink("online");
      this.startPing(ws, 15_000);
    };

    ws.onmessage = (ev) => {
      const msg = parseServerMessage(ev.data);
      if (!msg || msg.t === "pong") return;
      if (msg.t === "end") {
        this.ended = true;
      }
      this.onMessage(msg);
    };

    ws.onclose = () => {
      this.stopPing();
      if (this.closed) return;
      if (this.ended) {
        this.onLink("closed");
        return;
      }
      if (!this.retryUntil) {
        this.retryUntil = Date.now() + 14_000;
      }
      if (Date.now() > this.retryUntil) {
        this.onMessage({
          t: "error",
          code: "connection_lost",
          message: "Mất kết nối trận đấu quá 14 giây.",
        });
        this.close();
        return;
      }
      this.onLink("reconnecting");
      this.retryTimer = window.setTimeout(() => this.joinMatch(), 1000);
    };
  }

  close() {
    if (this.closed) return;
    if (!this.ended && this.ws) {
      this.raw(this.ws, { t: "leave" });
    }
    this.closed = true;
    this.stopPing();
    if (this.retryTimer !== null) {
      window.clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close(1000, "leave");
      this.ws = null;
    }
    this.onLink("closed");
  }

  private startPing(ws: WebSocket, intervalMs: number) {
    this.stopPing();
    this.pingTimer = window.setInterval(() => this.raw(ws, { t: "ping" }), intervalMs);
  }

  private stopPing() {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private raw(ws: WebSocket, payload: ClientMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }
}

export class RoomClient {
  private ws: WebSocket | null = null;
  private closed = false;
  private pingTimer: number | null = null;

  constructor(
    private code: string,
    private onState: (state: RoomStatePayload) => void,
    private onMessage: (msg: ServerMessage) => void
  ) {}

  async open(params: {
    userId?: string;
    name: string;
    fighter: FighterId;
    createLevel?: JlptLevel;
  }) {
    const session = await fetchBattleTicket({
      userId: params.userId,
      name: params.name,
      fighter: params.fighter,
    });
    if (this.closed) return;
    if (!session) {
      this.onMessage({
        t: "error",
        code: "server_unreachable",
        message: "Không kết nối được tới máy chủ phòng đấu.",
      });
      return;
    }

    const ws = new WebSocket(`${WS_BASE}/room/${encodeURIComponent(this.code)}`);
    this.ws = ws;

    ws.onopen = () => {
      this.raw({
        t: "room-hello",
        ticket: session.ticket,
        fighter: params.fighter,
        ...(params.createLevel ? { create: { level: params.createLevel } } : {}),
      });
      this.pingTimer = window.setInterval(() => this.raw({ t: "ping" }), 20_000);
    };

    ws.onmessage = (ev) => {
      const msg = parseServerMessage(ev.data);
      if (!msg || msg.t === "pong") return;
      if (msg.t === "room") {
        this.onState(msg);
      } else {
        this.onMessage(msg);
      }
    };

    ws.onclose = () => {
      if (this.pingTimer !== null) {
        window.clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
      if (!this.closed) {
        this.onMessage({ t: "error", code: "room_lost", message: "Mất kết nối phòng chờ." });
      }
    };
  }

  setReady(ready: boolean) {
    this.raw({ t: "room-ready", ready });
  }

  setLevel(level: JlptLevel) {
    this.raw({ t: "room-level", level });
  }

  setFighter(fighter: FighterId) {
    this.raw({ t: "room-fighter", fighter });
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    this.raw({ t: "leave" });
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close(1000, "leave");
      this.ws = null;
    }
  }

  private raw(payload: ClientMessage) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }
}
