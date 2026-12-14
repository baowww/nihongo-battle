export type JlptLevel = "N5" | "N4" | "N3" | "N2" | "N1";

export type FighterId = "samurai" | "ninja" | "onmyoji" | "ronin";

export type QuestionKind =
  | "ja-vi"
  | "vi-ja"
  | "reading"
  | "fill-blank"
  | "type-reading"
  | "listening";

export interface VocabItem {
  id: string;
  level: JlptLevel;
  kanji: string;
  reading: string;
  romaji: string;
  meaningVi: string;
  pos: string;
}

export interface QuestionChoice {
  id: string;
  label: string;
  sublabel?: string;
}

export interface QuestionPayload {
  i: number;
  total: number;
  kind: QuestionKind;
  inputMode?: "choice" | "text";
  prompt: string;
  subprompt?: string;
  hint?: string;
  placeholder?: string;
  speakText?: string;
  choices: QuestionChoice[];
  timeLimitMs: number;
}

export interface RevealPayload {
  i: number;
  correctId: string;
  correctLabel?: string;
  chosen: string | null;
  correct: boolean;
  word: {
    kanji: string;
    reading: string;
    romaji: string;
    meaningVi: string;
    pos: string;
  };
}

export interface ReviewItem {
  i: number;
  kind: QuestionKind;
  kanji: string;
  reading: string;
  romaji: string;
  meaningVi: string;
  pos: string;
  correct: boolean;
}

export interface MatchPlayerSummary {
  name: string;
  fighter: FighterId;
  hp: number;
  combo: number;
  done: boolean;
  isBot: boolean;
}

export interface MatchStatePayload {
  t: "state";
  matchId: string;
  level: JlptLevel;
  total: number;
  countdownMs: number;
  me: MatchPlayerSummary;
  opp: MatchPlayerSummary;
  oppAway: boolean;
}

export interface MatchEndPayload {
  t: "end";
  result: "won" | "lost" | "draw";
  reason: "ko" | "hp" | "opponent_left";
  correct: number;
  total: number;
  elapsedMs: number;
  hpMe: number;
  hpOpp: number;
  isBotMatch: boolean;
  review: ReviewItem[];
}

export interface SavedPayload {
  t: "saved";
  pointsGained: number;
  totalPoints: number;
  rank: number | null;
  totalPlayers: number;
  botCapReached: boolean;
  dailyBotPoints: number;
  dailyBotCap: number;
  streak: number;
}

export interface RoomPlayerInfo {
  seat: string;
  name: string;
  fighter: FighterId;
  ready: boolean;
  isHost: boolean;
}

export interface RoomStatePayload {
  t: "room";
  code: string;
  level: JlptLevel;
  mySeat: string;
  players: RoomPlayerInfo[];
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  fighter: FighterId;
  points: number;
  wins: number;
  matches: number;
  streak: number;
  rank: number;
}

export interface UserProfile {
  id: string;
  name: string;
  fighter: FighterId;
  points: number;
  wins: number;
  matches: number;
  streak: number;
  dailyBotPoints: number;
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
  me: (LeaderboardEntry & { dailyBotPoints: number }) | null;
  dailyBotCap: number;
  rules: {
    questionsPerMatch: number;
    secondsPerQuestion: number;
    humanWinPoints: number;
    botWinPoints: number;
    dailyBotCap: number;
  };
}

export type ServerMessage =
  | { t: "queued"; level: JlptLevel }
  | { t: "match"; matchId: string; seat: string }
  | MatchStatePayload
  | ({ t: "q" } & QuestionPayload)
  | ({ t: "reveal" } & RevealPayload)
  | { t: "hit"; hp: { me: number; opp: number }; by: "me" | "opp"; damage: number; combo: number }
  | { t: "opp"; away: boolean }
  | { t: "bot" }
  | MatchEndPayload
  | SavedPayload
  | RoomStatePayload
  | { t: "pong" }
  | { t: "error"; code: string; message?: string };

export type ClientMessage =
  | { t: "hello"; ticket: string; fighter: FighterId }
  | { t: "play-bot" }
  | { t: "join"; seat: string }
  | { t: "answer"; i: number; choiceId: string }
  | { t: "room-hello"; ticket: string; fighter: FighterId; create?: { level: JlptLevel } }
  | { t: "room-ready"; ready: boolean }
  | { t: "room-level"; level: JlptLevel }
  | { t: "room-fighter"; fighter: FighterId }
  | { t: "ping" }
  | { t: "leave" };
