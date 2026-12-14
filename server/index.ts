import crypto from "crypto";
import http from "http";
import { WebSocket, WebSocketServer } from "ws";
import type {
  ClientMessage,
  FighterId,
  JlptLevel,
  ReviewItem,
  ServerMessage,
} from "../src/lib/types";
import {
  generateMatchQuestions,
  isTextAnswerCorrect,
  type ServerQuestion,
} from "./data/vocab.ts";
import {
  getLeaderboard,
  QUESTIONS_PER_MATCH,
  recordMatchOutcome,
  SECONDS_PER_QUESTION,
  upsertUserAndIssueTicket,
  verifyTicket,
} from "./store.ts";

const PORT = Number(process.env.PORT || process.env.BATTLE_PORT || 3011);
const QUESTION_TIME_MS = SECONDS_PER_QUESTION * 1000;
const COUNTDOWN_MS = 2400;
const REVEAL_DELAY_MS = 850;
const RECONNECT_GRACE_MS = 14_000;
const LOBBY_BOT_FALLBACK_MS = 5_000;

const VALID_LEVELS: JlptLevel[] = ["N5", "N4", "N3", "N2", "N1"];
const VALID_FIGHTERS: FighterId[] = ["samurai", "ninja", "onmyoji", "ronin"];

const BOT_NAMES: Record<JlptLevel, string[]> = {
  N5: ["Tanaka-Bot", "Miku-Bot", "Kaito-Bot"],
  N4: ["Haruto-Bot", "Yuki-Bot", "Sora-Bot"],
  N3: ["Ren-Sensei", "Aoi-Sensei", "Hinata-Bot"],
  N2: ["Takeda-Master", "Kuro-Master", "Ayaka-Pro"],
  N1: ["Shogun-AI", "Musashi-AI", "Kaguya-AI"],
};

function parseLevel(val: string | null | undefined): JlptLevel {
  if (val && (VALID_LEVELS as string[]).includes(val)) return val as JlptLevel;
  return "N5";
}

function parseFighter(val: string | null | undefined): FighterId {
  if (val && (VALID_FIGHTERS as string[]).includes(val)) return val as FighterId;
  return "samurai";
}

function sendJson(ws: WebSocket | null, payload: ServerMessage): void {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function safeParse(raw: string): ClientMessage | null {
  try {
    return JSON.parse(raw) as ClientMessage;
  } catch {
    return null;
  }
}

/* ===========================
   MATCH ENGINE
   =========================== */

interface MatchPlayer {
  seat: string;
  userId: string;
  name: string;
  fighter: FighterId;
  isBot: boolean;
  ws: WebSocket | null;
  hp: number;
  combo: number;
  currentIndex: number;
  correctCount: number;
  done: boolean;
  questionStartedAt: number;
  questionTimer: NodeJS.Timeout | null;
  nextTimer: NodeJS.Timeout | null;
  disconnectTimer: NodeJS.Timeout | null;
  botTimer: NodeJS.Timeout | null;
  review: ReviewItem[];
}

class ActiveMatch {
  readonly id: string;
  readonly level: JlptLevel;
  readonly questions: ServerQuestion[];
  readonly players: [MatchPlayer, MatchPlayer];
  startedAt = 0;
  countdownEndsAt = 0;
  ended = false;
  countdownTimer: NodeJS.Timeout | null = null;
  cleanupTimer: NodeJS.Timeout | null = null;

  constructor(
    level: JlptLevel,
    p1: { userId: string; name: string; fighter: FighterId; isBot: boolean },
    p2: { userId: string; name: string; fighter: FighterId; isBot: boolean }
  ) {
    this.id = `m_${crypto.randomBytes(6).toString("hex")}`;
    this.level = level;
    this.questions = generateMatchQuestions(level, QUESTIONS_PER_MATCH);
    this.players = [
      this.createPlayer("p1", p1),
      this.createPlayer("p2", p2),
    ];
    this.countdownEndsAt = Date.now() + COUNTDOWN_MS;
    this.countdownTimer = setTimeout(() => {
      this.startedAt = Date.now();
      this.startMatchPlay();
    }, COUNTDOWN_MS);
  }

  private createPlayer(
    seat: string,
    info: { userId: string; name: string; fighter: FighterId; isBot: boolean }
  ): MatchPlayer {
    return {
      seat,
      userId: info.userId,
      name: info.name,
      fighter: info.fighter,
      isBot: info.isBot,
      ws: null,
      hp: 1.0,
      combo: 0,
      currentIndex: 0,
      correctCount: 0,
      done: false,
      questionStartedAt: 0,
      questionTimer: null,
      nextTimer: null,
      disconnectTimer: null,
      botTimer: null,
      review: [],
    };
  }

  getPlayer(seat: string): MatchPlayer | null {
    return this.players.find((p) => p.seat === seat) ?? null;
  }

  getOpponent(player: MatchPlayer): MatchPlayer {
    return this.players[0] === player ? this.players[1] : this.players[0];
  }

  attachSocket(seat: string, ws: WebSocket): void {
    const player = this.getPlayer(seat);
    if (!player) {
      sendJson(ws, { t: "error", code: "invalid_seat" });
      ws.close();
      return;
    }

    if (player.disconnectTimer) {
      clearTimeout(player.disconnectTimer);
      player.disconnectTimer = null;
    }

    if (player.ws && player.ws !== ws) {
      try {
        player.ws.close(1000, "replaced");
      } catch {}
    }

    player.ws = ws;
    const opp = this.getOpponent(player);

    // Notify opponent we are back online
    sendJson(opp.ws, { t: "opp", away: false });

    // Send full match state
    sendJson(ws, {
      t: "state",
      matchId: this.id,
      level: this.level,
      total: this.questions.length,
      countdownMs: Math.max(0, this.countdownEndsAt - Date.now()),
      me: {
        name: player.name,
        fighter: player.fighter,
        hp: player.hp,
        combo: player.combo,
        done: player.done,
        isBot: player.isBot,
      },
      opp: {
        name: opp.name,
        fighter: opp.fighter,
        hp: opp.hp,
        combo: opp.combo,
        done: opp.done,
        isBot: opp.isBot,
      },
      oppAway: !opp.isBot && !opp.ws,
    });

    if (opp.isBot) {
      sendJson(ws, { t: "bot" });
    }

    // If match already started and player isn't done, re-send their current question
    if (!this.ended && this.startedAt > 0 && !player.done && player.currentIndex < this.questions.length) {
      const q = this.questions[player.currentIndex];
      const limit = q?.timeLimitMs ?? QUESTION_TIME_MS;
      const remaining = Math.max(
        1000,
        limit - (Date.now() - player.questionStartedAt)
      );
      this.sendQuestionTo(player, remaining);
    }

    ws.on("message", (raw) => {
      const msg = safeParse(raw.toString());
      if (!msg) return;
      if (msg.t === "ping") {
        sendJson(ws, { t: "pong" });
        return;
      }
      if (msg.t === "answer") {
        this.handleAnswer(player, msg.i, msg.choiceId);
        return;
      }
      if (msg.t === "leave") {
        this.handleForfeit(player);
      }
    });

    ws.on("close", () => {
      if (player.ws === ws) {
        player.ws = null;
      }
      if (this.ended) return;
      sendJson(opp.ws, { t: "opp", away: true });
      player.disconnectTimer = setTimeout(() => {
        if (!player.ws && !this.ended) {
          this.handleForfeit(player);
        }
      }, RECONNECT_GRACE_MS);
    });
  }

  private startMatchPlay(): void {
    if (this.ended) return;
    for (const p of this.players) {
      this.deliverNextQuestion(p);
    }
  }

  private deliverNextQuestion(player: MatchPlayer): void {
    if (this.ended || player.done) return;
    if (player.currentIndex >= this.questions.length) {
      player.done = true;
      this.checkBothDone();
      return;
    }

    player.questionStartedAt = Date.now();
    if (player.questionTimer) clearTimeout(player.questionTimer);
    if (player.botTimer) clearTimeout(player.botTimer);

    if (player.isBot) {
      this.scheduleBotAnswer(player);
      return;
    }

    const q = this.questions[player.currentIndex];
    const limit = q?.timeLimitMs ?? QUESTION_TIME_MS;
    this.sendQuestionTo(player, limit);

    const idx = player.currentIndex;
    player.questionTimer = setTimeout(() => {
      if (!this.ended && !player.done && player.currentIndex === idx) {
        this.handleAnswer(player, idx, null);
      }
    }, limit + 150);
  }

  private sendQuestionTo(player: MatchPlayer, timeLimitMs: number): void {
    const q = this.questions[player.currentIndex];
    if (!q) return;
    sendJson(player.ws, {
      t: "q",
      i: q.i,
      total: this.questions.length,
      kind: q.kind,
      inputMode: q.inputMode,
      prompt: q.prompt,
      subprompt: q.subprompt,
      hint: q.hint,
      placeholder: q.placeholder,
      speakText: q.speakText,
      choices: q.choices,
      timeLimitMs,
    });
  }

  private scheduleBotAnswer(bot: MatchPlayer): void {
    const q = this.questions[bot.currentIndex];
    if (!q || this.ended) return;

    const accuracyByLevel: Record<JlptLevel, number> = {
      N5: 0.68,
      N4: 0.72,
      N3: 0.75,
      N2: 0.78,
      N1: 0.82,
    };
    const delayMs = 2000 + Math.floor(Math.random() * 3600);
    const idx = bot.currentIndex;
    bot.botTimer = setTimeout(() => {
      if (this.ended || bot.done || bot.currentIndex !== idx) return;
      const isCorrect = Math.random() < accuracyByLevel[this.level];
      const choiceId =
        q.inputMode === "text"
          ? isCorrect
            ? q.word.reading
            : "__wrong__"
          : isCorrect
            ? q.correctId
            : q.choices.find((c) => c.id !== q.correctId)?.id ?? q.correctId;
      this.handleAnswer(bot, idx, choiceId);
    }, delayMs);
  }

  private handleAnswer(player: MatchPlayer, i: number, choiceId: string | null): void {
    if (this.ended || player.done || this.startedAt === 0) return;
    if (i !== player.currentIndex) return;

    if (player.questionTimer) {
      clearTimeout(player.questionTimer);
      player.questionTimer = null;
    }

    const q = this.questions[i];
    const opp = this.getOpponent(player);
    const limit = q.timeLimitMs || QUESTION_TIME_MS;
    const elapsed = Math.max(0, Date.now() - player.questionStartedAt);
    const speedRatio = Math.max(0, Math.min(1, 1 - elapsed / limit));
    const isCorrect =
      q.inputMode === "text"
        ? isTextAnswerCorrect(q.word, choiceId)
        : choiceId !== null && choiceId === q.correctId;

    player.review.push({
      i: q.i,
      kind: q.kind,
      kanji: q.word.kanji,
      reading: q.word.reading,
      romaji: q.word.romaji,
      meaningVi: q.word.meaningVi,
      pos: q.word.pos,
      correct: isCorrect,
    });

    let damage = 0;
    if (isCorrect) {
      player.correctCount += 1;
      player.combo += 1;
      const baseDmg = 0.10 + speedRatio * 0.08 + Math.min(player.combo - 1, 5) * 0.015;
      const typeBonus = q.inputMode === "text" ? 1.15 : 1.0;
      damage = Number((baseDmg * typeBonus).toFixed(3));
      opp.hp = Math.max(0, Number((opp.hp - damage).toFixed(3)));
    } else {
      player.combo = 0;
      damage = 0.04;
      player.hp = Math.max(0, Number((player.hp - damage).toFixed(3)));
    }

    if (!player.isBot) {
      sendJson(player.ws, {
        t: "reveal",
        i: q.i,
        correctId: q.correctId,
        correctLabel: q.correctLabel,
        chosen: choiceId,
        correct: isCorrect,
        word: {
          kanji: q.word.kanji,
          reading: q.word.reading,
          romaji: q.word.romaji,
          meaningVi: q.word.meaningVi,
          pos: q.word.pos,
        },
      });
    }

    // Broadcast HP update
    const hitByMe = isCorrect;
    sendJson(player.ws, {
      t: "hit",
      hp: { me: player.hp, opp: opp.hp },
      by: hitByMe ? "me" : "opp",
      damage,
      combo: hitByMe ? player.combo : opp.combo,
    });
    sendJson(opp.ws, {
      t: "hit",
      hp: { me: opp.hp, opp: player.hp },
      by: hitByMe ? "opp" : "me",
      damage,
      combo: hitByMe ? player.combo : opp.combo,
    });

    // Check K.O.
    if (opp.hp <= 0 || player.hp <= 0) {
      const winner = opp.hp <= 0 ? player : opp;
      this.finishMatch("ko", winner);
      return;
    }

    player.currentIndex += 1;
    if (player.currentIndex >= this.questions.length) {
      player.done = true;
      this.checkBothDone();
      return;
    }

    player.nextTimer = setTimeout(() => {
      this.deliverNextQuestion(player);
    }, player.isBot ? 450 : REVEAL_DELAY_MS);
  }

  private checkBothDone(): void {
    if (this.ended) return;
    const [p1, p2] = this.players;
    if (p1.done && p2.done) {
      if (Math.abs(p1.hp - p2.hp) < 0.001) {
        this.finishMatch("hp", null);
      } else {
        this.finishMatch("hp", p1.hp > p2.hp ? p1 : p2);
      }
    }
  }

  private handleForfeit(leaver: MatchPlayer): void {
    if (this.ended) return;
    const winner = this.getOpponent(leaver);
    this.finishMatch("opponent_left", winner);
  }

  private finishMatch(reason: "ko" | "hp" | "opponent_left", winner: MatchPlayer | null): void {
    if (this.ended) return;
    this.ended = true;
    this.clearTimers();

    const elapsedMs = this.startedAt > 0 ? Date.now() - this.startedAt : 0;

    for (const p of this.players) {
      const opp = this.getOpponent(p);
      const result: "won" | "lost" | "draw" =
        winner === null ? "draw" : winner === p ? "won" : "lost";

      if (!p.isBot) {
        sendJson(p.ws, {
          t: "end",
          result,
          reason,
          correct: p.correctCount,
          total: this.questions.length,
          elapsedMs,
          hpMe: p.hp,
          hpOpp: opp.hp,
          isBotMatch: opp.isBot,
          review: p.review,
        });

        const saved = recordMatchOutcome({
          userId: p.userId,
          fighter: p.fighter,
          result,
          isBotMatch: opp.isBot,
        });

        sendJson(p.ws, {
          t: "saved",
          ...saved,
        });
      }
    }

    this.cleanupTimer = setTimeout(() => {
      activeMatches.delete(this.id);
    }, 30_000);
  }

  private clearTimers(): void {
    if (this.countdownTimer) clearTimeout(this.countdownTimer);
    for (const p of this.players) {
      if (p.questionTimer) clearTimeout(p.questionTimer);
      if (p.nextTimer) clearTimeout(p.nextTimer);
      if (p.disconnectTimer) clearTimeout(p.disconnectTimer);
      if (p.botTimer) clearTimeout(p.botTimer);
    }
  }
}

const activeMatches = new Map<string, ActiveMatch>();

/* ===========================
   LOBBY MATCHMAKING
   =========================== */

interface QueuedEntry {
  ws: WebSocket;
  userId: string;
  name: string;
  fighter: FighterId;
  level: JlptLevel;
  botFallbackTimer: NodeJS.Timeout;
}

const lobbyQueues: Record<JlptLevel, QueuedEntry[]> = {
  N5: [],
  N4: [],
  N3: [],
  N2: [],
  N1: [],
};

function removeFromQueue(entry: QueuedEntry): void {
  clearTimeout(entry.botFallbackTimer);
  const q = lobbyQueues[entry.level];
  const idx = q.indexOf(entry);
  if (idx >= 0) q.splice(idx, 1);
}

function startBotMatch(entry: QueuedEntry): void {
  removeFromQueue(entry);
  if (entry.ws.readyState !== WebSocket.OPEN) return;

  const botNames = BOT_NAMES[entry.level];
  const botName = botNames[Math.floor(Math.random() * botNames.length)];
  const botFighters = VALID_FIGHTERS.filter((f) => f !== entry.fighter);
  const botFighter = botFighters[Math.floor(Math.random() * botFighters.length)];

  const match = new ActiveMatch(
    entry.level,
    { userId: entry.userId, name: entry.name, fighter: entry.fighter, isBot: false },
    { userId: `bot_${Date.now()}`, name: botName, fighter: botFighter, isBot: true }
  );
  activeMatches.set(match.id, match);
  sendJson(entry.ws, { t: "match", matchId: match.id, seat: "p1" });
}

function handleLobbyConnection(ws: WebSocket, level: JlptLevel): void {
  let entry: QueuedEntry | null = null;

  ws.on("message", (raw) => {
    const msg = safeParse(raw.toString());
    if (!msg) return;

    if (msg.t === "ping") {
      sendJson(ws, { t: "pong" });
      return;
    }

    if (msg.t === "play-bot" && entry) {
      startBotMatch(entry);
      entry = null;
      return;
    }

    if (msg.t === "leave") {
      if (entry) {
        removeFromQueue(entry);
        entry = null;
      }
      ws.close(1000, "leave");
      return;
    }

    if (msg.t === "hello" && !entry) {
      const ticket = verifyTicket(msg.ticket);
      if (!ticket) {
        sendJson(ws, { t: "error", code: "invalid_ticket", message: "Phiên không hợp lệ." });
        ws.close();
        return;
      }

      const fighter = parseFighter(msg.fighter);
      const queue = lobbyQueues[level];

      // Check if another distinct player is waiting
      const opponentIdx = queue.findIndex(
        (q) => q.ws.readyState === WebSocket.OPEN && q.userId !== ticket.userId
      );

      if (opponentIdx >= 0) {
        const opp = queue[opponentIdx];
        removeFromQueue(opp);

        const match = new ActiveMatch(
          level,
          { userId: opp.userId, name: opp.name, fighter: opp.fighter, isBot: false },
          { userId: ticket.userId, name: ticket.name, fighter, isBot: false }
        );
        activeMatches.set(match.id, match);

        sendJson(opp.ws, { t: "match", matchId: match.id, seat: "p1" });
        sendJson(ws, { t: "match", matchId: match.id, seat: "p2" });
        return;
      }

      const newEntry: QueuedEntry = {
        ws,
        userId: ticket.userId,
        name: ticket.name,
        fighter,
        level,
        botFallbackTimer: setTimeout(() => {
          startBotMatch(newEntry);
        }, LOBBY_BOT_FALLBACK_MS),
      };
      entry = newEntry;
      queue.push(newEntry);
      sendJson(ws, { t: "queued", level });
    }
  });

  ws.on("close", () => {
    if (entry) {
      removeFromQueue(entry);
      entry = null;
    }
  });
}

/* ===========================
   PRIVATE ROOMS (/room/:code)
   =========================== */

interface RoomMember {
  seat: "host" | "guest";
  userId: string;
  name: string;
  fighter: FighterId;
  ready: boolean;
  ws: WebSocket;
}

interface PrivateRoom {
  code: string;
  level: JlptLevel;
  members: RoomMember[];
}

const privateRooms = new Map<string, PrivateRoom>();

function broadcastRoom(room: PrivateRoom): void {
  const players = room.members.map((m) => ({
    seat: m.seat,
    name: m.name,
    fighter: m.fighter,
    ready: m.ready,
    isHost: m.seat === "host",
  }));
  for (const m of room.members) {
    sendJson(m.ws, {
      t: "room",
      code: room.code,
      level: room.level,
      mySeat: m.seat,
      players,
    });
  }
}

function handleRoomConnection(ws: WebSocket, code: string): void {
  const normalizedCode = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  let member: RoomMember | null = null;
  let roomRef: PrivateRoom | null = null;

  ws.on("message", (raw) => {
    const msg = safeParse(raw.toString());
    if (!msg) return;

    if (msg.t === "ping") {
      sendJson(ws, { t: "pong" });
      return;
    }

    if (msg.t === "room-hello" && !member) {
      const ticket = verifyTicket(msg.ticket);
      if (!ticket) {
        sendJson(ws, { t: "error", code: "login_required", message: "Vui lòng đăng nhập." });
        ws.close();
        return;
      }

      let room = privateRooms.get(normalizedCode);
      if (!room) {
        room = {
          code: normalizedCode,
          level: parseLevel(msg.create?.level),
          members: [],
        };
        privateRooms.set(normalizedCode, room);
      }

      // Prune only closed sockets (allows testing 2 tabs in the same browser too)
      room.members = room.members.filter(
        (m) => m.ws.readyState === WebSocket.OPEN && m.ws !== ws
      );

      if (room.members.length >= 2) {
        sendJson(ws, { t: "error", code: "room_full", message: "Phòng đã đủ 2 người." });
        ws.close();
        return;
      }

      const seat: "host" | "guest" = room.members.some((m) => m.seat === "host")
        ? "guest"
        : "host";

      member = {
        seat,
        userId: ticket.userId,
        name: ticket.name,
        fighter: parseFighter(msg.fighter),
        ready: false,
        ws,
      };
      room.members.push(member);
      roomRef = room;
      broadcastRoom(room);
      return;
    }

    if (!member || !roomRef) return;

    if (msg.t === "room-fighter") {
      member.fighter = parseFighter(msg.fighter);
      broadcastRoom(roomRef);
      return;
    }

    if (msg.t === "room-level" && member.seat === "host") {
      roomRef.level = parseLevel(msg.level);
      // Reset ready when level changes
      for (const m of roomRef.members) m.ready = false;
      broadcastRoom(roomRef);
      return;
    }

    if (msg.t === "room-ready") {
      member.ready = Boolean(msg.ready);
      broadcastRoom(roomRef);

      if (roomRef.members.length === 2 && roomRef.members.every((m) => m.ready)) {
        const [m1, m2] = roomRef.members;
        const match = new ActiveMatch(
          roomRef.level,
          { userId: m1.userId, name: m1.name, fighter: m1.fighter, isBot: false },
          { userId: m2.userId, name: m2.name, fighter: m2.fighter, isBot: false }
        );
        activeMatches.set(match.id, match);

        // Reset ready for future rematches in same room and sync clients
        m1.ready = false;
        m2.ready = false;
        broadcastRoom(roomRef);

        sendJson(m1.ws, { t: "match", matchId: match.id, seat: "p1" });
        sendJson(m2.ws, { t: "match", matchId: match.id, seat: "p2" });
      }
      return;
    }

    if (msg.t === "leave") {
      ws.close(1000, "leave");
    }
  });

  ws.on("close", () => {
    if (!roomRef || !member) return;
    roomRef.members = roomRef.members.filter((m) => m !== member);
    if (roomRef.members.length === 0) {
      privateRooms.delete(roomRef.code);
    } else {
      // Promote remaining player to host
      roomRef.members[0].seat = "host";
      roomRef.members[0].ready = false;
      broadcastRoom(roomRef);
    }
    member = null;
    roomRef = null;
  });
}

/* ===========================
   HTTP + WEBSOCKET SERVER
   =========================== */

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 64_000) reject(new Error("Payload too large"));
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/api/v1/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, matches: activeMatches.size, rooms: privateRooms.size }));
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/v1/battle/session") {
    try {
      const raw = await readBody(req);
      const body = raw ? JSON.parse(raw) : {};
      const result = upsertUserAndIssueTicket({
        userId: body.userId,
        name: body.name,
        fighter: body.fighter,
      });
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ data: result }));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Invalid request body" }));
    }
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/v1/battle/ranking") {
    const userId = url.searchParams.get("userId") || undefined;
    const data = getLeaderboard(userId);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ data }));
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});

const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  if (pathname === "/lobby") {
    const level = parseLevel(url.searchParams.get("level"));
    wss.handleUpgrade(req, socket, head, (ws) => {
      handleLobbyConnection(ws, level);
    });
    return;
  }

  const roomMatch = pathname.match(/^\/room\/([A-Za-z0-9]{4,8})$/);
  if (roomMatch) {
    wss.handleUpgrade(req, socket, head, (ws) => {
      handleRoomConnection(ws, roomMatch[1]);
    });
    return;
  }

  const matchRoute = pathname.match(/^\/match\/([A-Za-z0-9_\-]+)$/);
  if (matchRoute) {
    const matchId = matchRoute[1];
    wss.handleUpgrade(req, socket, head, (ws) => {
      const match = activeMatches.get(matchId);
      if (!match) {
        sendJson(ws, { t: "error", code: "match_not_found", message: "Trận đấu không tồn tại." });
        ws.close();
        return;
      }
      ws.once("message", (raw) => {
        const msg = safeParse(raw.toString());
        if (msg && msg.t === "join") {
          match.attachSocket(msg.seat, ws);
        } else {
          sendJson(ws, { t: "error", code: "join_required" });
          ws.close();
        }
      });
    });
    return;
  }

  socket.destroy();
});

server.listen(PORT, () => {
  console.log(`[Nihongo Battle WS] Listening on http://localhost:${PORT}`);
});
