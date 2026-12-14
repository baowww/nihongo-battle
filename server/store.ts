import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { FighterId, LeaderboardEntry, LeaderboardResponse, UserProfile } from "../src/lib/types";

export const QUESTIONS_PER_MATCH = 15;
export const SECONDS_PER_QUESTION = 10;
export const HUMAN_WIN_POINTS = 30;
export const BOT_WIN_POINTS = 10;
export const DAILY_BOT_CAP = 50;

interface StoredUser extends UserProfile {
  dailyBotDate: string;
  updatedAt: number;
}

interface StoreData {
  monthKey: string;
  users: Record<string, StoredUser>;
}

interface TicketRecord {
  userId: string;
  name: string;
  fighter: FighterId;
  expiresAt: number;
}

const DATA_DIR = path.join(process.cwd(), "server", "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

const tickets = new Map<string, TicketRecord>();

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function currentMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

function createInitialStore(): StoreData {
  const monthKey = currentMonthKey();
  const today = todayKey();
  const seedUsers: StoredUser[] = [
    {
      id: "seed_kenji",
      name: "Kenji_N2",
      fighter: "samurai",
      points: 240,
      wins: 9,
      matches: 12,
      streak: 4,
      dailyBotDate: today,
      dailyBotPoints: 20,
      updatedAt: Date.now() - 3600_000,
    },
    {
      id: "seed_sakura",
      name: "SakuraChan",
      fighter: "onmyoji",
      points: 180,
      wins: 7,
      matches: 10,
      streak: 2,
      dailyBotDate: today,
      dailyBotPoints: 10,
      updatedAt: Date.now() - 7200_000,
    },
    {
      id: "seed_minh",
      name: "MinhSenpai",
      fighter: "ninja",
      points: 120,
      wins: 5,
      matches: 8,
      streak: 3,
      dailyBotDate: today,
      dailyBotPoints: 30,
      updatedAt: Date.now() - 10800_000,
    },
    {
      id: "seed_hana",
      name: "HanaJLPT",
      fighter: "ronin",
      points: 90,
      wins: 4,
      matches: 7,
      streak: 1,
      dailyBotDate: today,
      dailyBotPoints: 10,
      updatedAt: Date.now() - 14400_000,
    },
  ];
  const users: Record<string, StoredUser> = {};
  for (const u of seedUsers) users[u.id] = u;
  return { monthKey, users };
}

function loadStore(): StoreData {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      const init = createInitialStore();
      saveStore(init);
      return init;
    }
    const raw = fs.readFileSync(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as StoreData;
    const mk = currentMonthKey();
    if (parsed.monthKey !== mk) {
      // Monthly leaderboard reset
      for (const u of Object.values(parsed.users)) {
        u.points = 0;
        u.wins = 0;
        u.matches = 0;
      }
      parsed.monthKey = mk;
      saveStore(parsed);
    }
    return parsed;
  } catch {
    const init = createInitialStore();
    saveStore(init);
    return init;
  }
}

function saveStore(data: StoreData): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
}

function sanitizeFighter(f?: string): FighterId {
  if (f === "samurai" || f === "ninja" || f === "onmyoji" || f === "ronin") {
    return f;
  }
  return "samurai";
}

function sanitizeName(name?: string): string {
  const cleaned = (name ?? "").trim().replace(/\s+/g, " ").slice(0, 20);
  return cleaned || `Ronin_${Math.floor(100 + Math.random() * 900)}`;
}

export function upsertUserAndIssueTicket(input: {
  userId?: string;
  name?: string;
  fighter?: string;
}): { ticket: string; user: UserProfile } {
  const store = loadStore();
  const today = todayKey();
  const id =
    input.userId && /^[a-zA-Z0-9_\-]{4,48}$/.test(input.userId)
      ? input.userId
      : `u_${crypto.randomBytes(6).toString("hex")}`;

  const existing = store.users[id];
  const name = input.name ? sanitizeName(input.name) : existing?.name ?? sanitizeName();
  const fighter = input.fighter ? sanitizeFighter(input.fighter) : existing?.fighter ?? "samurai";

  const user: StoredUser = existing
    ? {
        ...existing,
        name,
        fighter,
        dailyBotPoints: existing.dailyBotDate === today ? existing.dailyBotPoints : 0,
        dailyBotDate: today,
        updatedAt: Date.now(),
      }
    : {
        id,
        name,
        fighter,
        points: 0,
        wins: 0,
        matches: 0,
        streak: 0,
        dailyBotDate: today,
        dailyBotPoints: 0,
        updatedAt: Date.now(),
      };

  store.users[id] = user;
  saveStore(store);

  const ticket = crypto.randomBytes(18).toString("base64url");
  tickets.set(ticket, {
    userId: user.id,
    name: user.name,
    fighter: user.fighter,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });

  // Prune expired tickets
  const now = Date.now();
  for (const [k, v] of tickets.entries()) {
    if (v.expiresAt < now) tickets.delete(k);
  }

  return {
    ticket,
    user: {
      id: user.id,
      name: user.name,
      fighter: user.fighter,
      points: user.points,
      wins: user.wins,
      matches: user.matches,
      streak: user.streak,
      dailyBotPoints: user.dailyBotPoints,
    },
  };
}

export function verifyTicket(ticket: string | undefined): TicketRecord | null {
  if (!ticket) return null;
  const rec = tickets.get(ticket);
  if (!rec) return null;
  if (rec.expiresAt < Date.now()) {
    tickets.delete(ticket);
    return null;
  }
  return rec;
}

export function recordMatchOutcome(input: {
  userId: string;
  fighter: FighterId;
  result: "won" | "lost" | "draw";
  isBotMatch: boolean;
}): {
  pointsGained: number;
  totalPoints: number;
  rank: number | null;
  totalPlayers: number;
  botCapReached: boolean;
  dailyBotPoints: number;
  dailyBotCap: number;
  streak: number;
} {
  const store = loadStore();
  const today = todayKey();
  let user = store.users[input.userId];
  if (!user) {
    user = {
      id: input.userId,
      name: "Người chơi",
      fighter: input.fighter,
      points: 0,
      wins: 0,
      matches: 0,
      streak: 0,
      dailyBotDate: today,
      dailyBotPoints: 0,
      updatedAt: Date.now(),
    };
  }

  if (user.dailyBotDate !== today) {
    user.dailyBotDate = today;
    user.dailyBotPoints = 0;
  }

  user.fighter = input.fighter;
  user.matches += 1;

  let pointsGained = 0;
  let botCapReached = false;

  if (input.result === "won") {
    user.wins += 1;
    user.streak += 1;
    if (input.isBotMatch) {
      const remaining = Math.max(0, DAILY_BOT_CAP - user.dailyBotPoints);
      if (remaining <= 0) {
        botCapReached = true;
        pointsGained = 0;
      } else {
        pointsGained = Math.min(BOT_WIN_POINTS, remaining);
        user.dailyBotPoints += pointsGained;
        if (user.dailyBotPoints >= DAILY_BOT_CAP) {
          botCapReached = true;
        }
      }
    } else {
      pointsGained = HUMAN_WIN_POINTS;
    }
    user.points += pointsGained;
  } else if (input.result === "lost") {
    user.streak = 0;
  }

  user.updatedAt = Date.now();
  store.users[user.id] = user;
  saveStore(store);

  const ranked = getRankedUsers(store);
  const rankIdx = ranked.findIndex((u) => u.id === user.id);

  return {
    pointsGained,
    totalPoints: user.points,
    rank: rankIdx >= 0 ? rankIdx + 1 : null,
    totalPlayers: ranked.length,
    botCapReached,
    dailyBotPoints: user.dailyBotPoints,
    dailyBotCap: DAILY_BOT_CAP,
    streak: user.streak,
  };
}

function getRankedUsers(store: StoreData): LeaderboardEntry[] {
  return Object.values(store.users)
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return a.matches - b.matches;
    })
    .map((u, idx) => ({
      id: u.id,
      name: u.name,
      fighter: u.fighter,
      points: u.points,
      wins: u.wins,
      matches: u.matches,
      streak: u.streak,
      rank: idx + 1,
    }));
}

export function getLeaderboard(userId?: string): LeaderboardResponse {
  const store = loadStore();
  const today = todayKey();
  const ranked = getRankedUsers(store);
  const meEntry = userId ? ranked.find((u) => u.id === userId) ?? null : null;
  const meRaw = userId ? store.users[userId] : undefined;
  const dailyBotPoints =
    meRaw && meRaw.dailyBotDate === today ? meRaw.dailyBotPoints : 0;

  return {
    entries: ranked.slice(0, 20),
    me: meEntry ? { ...meEntry, dailyBotPoints } : null,
    dailyBotCap: DAILY_BOT_CAP,
    rules: {
      questionsPerMatch: QUESTIONS_PER_MATCH,
      secondsPerQuestion: SECONDS_PER_QUESTION,
      humanWinPoints: HUMAN_WIN_POINTS,
      botWinPoints: BOT_WIN_POINTS,
      dailyBotCap: DAILY_BOT_CAP,
    },
  };
}
