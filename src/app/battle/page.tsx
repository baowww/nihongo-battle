"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  Check,
  Edit3,
  Info,
  Loader2,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { BattleArena, type ArenaPhase } from "@/components/BattleArena";
import { FighterAvatar, type FighterAnimState } from "@/components/FighterAvatar";
import { LeaderboardPanel } from "@/components/LeaderboardPanel";
import type { ActiveWeaponEffect } from "@/components/WeaponEffects";
import {
  fetchBattleTicket,
  fetchLeaderboard,
  generateRoomCode,
  LobbyMatchClient,
  type LinkState,
} from "@/lib/battleClient";
import { FIGHTERS, JLPT_LEVELS, STORAGE_KEYS } from "@/lib/config";
import { sound } from "@/lib/sound";
import type {
  FighterId,
  JlptLevel,
  LeaderboardResponse,
  MatchEndPayload,
  QuestionPayload,
  RevealPayload,
  SavedPayload,
  ServerMessage,
} from "@/lib/types";

export default function BattleLobbyPage() {
  const router = useRouter();

  // Profile & Preferences
  const [userId, setUserId] = useState<string>("");
  const [name, setName] = useState<string>("Samurai_VN");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [level, setLevel] = useState<JlptLevel>("N5");
  const [fighter, setFighter] = useState<FighterId>("samurai");
  const [muted, setMuted] = useState(false);
  const [joinCode, setJoinCode] = useState("");

  // Leaderboard & Toast
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null);
  const [lbLoading, setLbLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Battle State
  const [view, setView] = useState<"lobby" | "searching" | "arena">("lobby");
  const [arenaPhase, setArenaPhase] = useState<ArenaPhase>("countdown");
  const [linkState, setLinkState] = useState<LinkState>("idle");
  const [countdown, setCountdown] = useState(3);
  const [meHp, setMeHp] = useState(1);
  const [meCombo, setMeCombo] = useState(0);
  const [oppName, setOppName] = useState("Đối thủ");
  const [oppFighter, setOppFighter] = useState<FighterId>("ninja");
  const [oppHp, setOppHp] = useState(1);
  const [oppIsBot, setOppIsBot] = useState(false);
  const [oppAway, setOppAway] = useState(false);
  const [meAnim, setMeAnim] = useState<FighterAnimState>("idle");
  const [oppAnim, setOppAnim] = useState<FighterAnimState>("idle");
  const [weaponEffect, setWeaponEffect] = useState<ActiveWeaponEffect | null>(null);
  const [damagePop, setDamagePop] = useState<{
    target: "me" | "opp";
    amount: number;
    id: number;
  } | null>(null);
  const [question, setQuestion] = useState<QuestionPayload | null>(null);
  const [reveal, setReveal] = useState<RevealPayload | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [endData, setEndData] = useState<MatchEndPayload | null>(null);
  const [savedData, setSavedData] = useState<SavedPayload | null>(null);

  const clientRef = useRef<LobbyMatchClient | null>(null);
  const koTimerRef = useRef<number | null>(null);
  const popCounterRef = useRef(0);
  const questionTotalRef = useRef(15);
  const meFighterRef = useRef<FighterId>("samurai");
  const oppFighterRef = useRef<FighterId>("ninja");

  const refreshLeaderboard = useCallback(async (uid?: string) => {
    setLbLoading(true);
    const data = await fetchLeaderboard(uid);
    if (data) setLeaderboard(data);
    setLbLoading(false);
  }, []);

  // Init profile from localStorage & sync with server
  useEffect(() => {
    const savedUid = window.localStorage.getItem(STORAGE_KEYS.userId) || "";
    const savedName =
      window.localStorage.getItem(STORAGE_KEYS.name) ||
      `Ronin_${Math.floor(100 + Math.random() * 900)}`;
    const savedLevel = (window.localStorage.getItem(STORAGE_KEYS.level) as JlptLevel) || "N5";
    const savedFighter =
      (window.localStorage.getItem(STORAGE_KEYS.fighter) as FighterId) || "samurai";

    setName(savedName);
    setNameDraft(savedName);
    setLevel(savedLevel);
    setFighter(savedFighter);
    setMuted(sound.isMuted());

    fetchBattleTicket({
      userId: savedUid || undefined,
      name: savedName,
      fighter: savedFighter,
    }).then((res) => {
      if (res) {
        setUserId(res.user.id);
        setName(res.user.name);
        setNameDraft(res.user.name);
        window.localStorage.setItem(STORAGE_KEYS.userId, res.user.id);
        window.localStorage.setItem(STORAGE_KEYS.name, res.user.name);
        refreshLeaderboard(res.user.id);
      } else {
        refreshLeaderboard(savedUid || undefined);
      }
    });
  }, [refreshLeaderboard]);

  // Countdown ticker
  useEffect(() => {
    if (view !== "arena" || arenaPhase !== "countdown" || countdown <= 0) return;
    sound.playCountdown(false);
    const t = window.setTimeout(() => {
      setCountdown((c) => {
        if (c <= 1) sound.playCountdown(true);
        return c - 1;
      });
    }, 800);
    return () => window.clearTimeout(t);
  }, [view, arenaPhase, countdown]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clientRef.current?.close();
      if (koTimerRef.current) window.clearTimeout(koTimerRef.current);
    };
  }, []);

  const triggerAnim = useCallback((who: "me" | "opp", state: FighterAnimState, duration = 450) => {
    if (who === "me") {
      setMeAnim(state);
      if (state !== "ko") {
        window.setTimeout(() => setMeAnim((cur) => (cur === state ? "idle" : cur)), duration);
      }
    } else {
      setOppAnim(state);
      if (state !== "ko") {
        window.setTimeout(() => setOppAnim((cur) => (cur === state ? "idle" : cur)), duration);
      }
    }
  }, []);

  const handleServerMessage = useCallback(
    (msg: ServerMessage) => {
      switch (msg.t) {
        case "queued":
          setView("searching");
          return;
        case "bot":
          setOppIsBot(true);
          return;
        case "state":
          setView("arena");
          setMeHp(msg.me.hp);
          setMeCombo(msg.me.combo);
          setOppName(msg.opp.name);
          setOppFighter(msg.opp.fighter);
          meFighterRef.current = msg.me.fighter;
          oppFighterRef.current = msg.opp.fighter;
          setOppHp(msg.opp.hp);
          setOppIsBot(msg.opp.isBot);
          setOppAway(msg.oppAway);
          if (msg.countdownMs > 0) {
            setCountdown(Math.max(1, Math.ceil(msg.countdownMs / 800)));
            setArenaPhase("countdown");
          } else {
            setArenaPhase(msg.me.done ? "waiting" : "playing");
          }
          return;
        case "q":
          questionTotalRef.current = msg.total;
          setQuestion(msg);
          setReveal(null);
          setSelectedChoice(null);
          setArenaPhase("playing");
          return;
        case "reveal":
          setReveal(msg);
          if (msg.i + 1 >= questionTotalRef.current) {
            window.setTimeout(() => {
              setArenaPhase((p) => (p === "playing" ? "waiting" : p));
            }, 800);
          }
          return;
        case "hit": {
          setMeHp(msg.hp.me);
          setOppHp(msg.hp.opp);
          const popId = ++popCounterRef.current;
          if (msg.by === "me") {
            setMeCombo(msg.combo);
            sound.playWeaponHit(meFighterRef.current, msg.combo);
            triggerAnim("me", "attack");
            triggerAnim("opp", "hit");
            setWeaponEffect({
              id: popId,
              fighter: meFighterRef.current,
              direction: "right",
              combo: msg.combo,
            });
            setDamagePop({ target: "opp", amount: msg.damage, id: popId });
          } else {
            setMeCombo(0);
            sound.playWeaponHit(oppFighterRef.current, msg.combo);
            triggerAnim("opp", "attack");
            triggerAnim("me", "hit");
            setWeaponEffect({
              id: popId,
              fighter: oppFighterRef.current,
              direction: "left",
              combo: msg.combo,
            });
            setDamagePop({ target: "me", amount: msg.damage, id: popId });
          }
          window.setTimeout(() => {
            setWeaponEffect((cur) => (cur?.id === popId ? null : cur));
          }, 580);
          return;
        }
        case "opp":
          setOppAway(msg.away);
          return;
        case "end":
          setEndData(msg);
          setMeHp(msg.hpMe);
          setOppHp(msg.hpOpp);
          if (msg.reason === "ko") {
            const winnerFighter =
              msg.result === "won" ? meFighterRef.current : oppFighterRef.current;
            sound.playFinisher(winnerFighter);
            if (msg.result === "won") setOppAnim("ko");
            if (msg.result === "lost") setMeAnim("ko");
          }
          setArenaPhase("ko");
          koTimerRef.current = window.setTimeout(() => {
            if (msg.result === "won") sound.playVictory();
            else if (msg.result === "lost") sound.playDefeat();
            setArenaPhase("finished");
          }, 1700);
          return;
        case "saved":
          setSavedData(msg);
          refreshLeaderboard(userId || undefined);
          return;
        case "error":
          setNotice(msg.message || `Lỗi: ${msg.code}`);
          clientRef.current?.close();
          clientRef.current = null;
          setView("lobby");
          return;
      }
    },
    [refreshLeaderboard, triggerAnim, userId]
  );

  const startQuickMatch = useCallback(() => {
    sound.playClick();
    setNotice(null);
    window.localStorage.setItem(STORAGE_KEYS.level, level);
    window.localStorage.setItem(STORAGE_KEYS.fighter, fighter);

    clientRef.current?.close();
    if (koTimerRef.current) window.clearTimeout(koTimerRef.current);

    setQuestion(null);
    setReveal(null);
    setSelectedChoice(null);
    setEndData(null);
    setSavedData(null);
    setMeHp(1);
    setOppHp(1);
    setMeCombo(0);
    setOppIsBot(false);
    setOppAway(false);
    setMeAnim("idle");
    setOppAnim("idle");
    setWeaponEffect(null);
    setDamagePop(null);
    setView("searching");

    const client = new LobbyMatchClient(handleServerMessage, setLinkState);
    clientRef.current = client;
    client.startLobby({ userId: userId || undefined, name, level, fighter });
  }, [fighter, handleServerMessage, level, name, userId]);

  const handleCreateRoom = () => {
    sound.playClick();
    window.localStorage.setItem(STORAGE_KEYS.level, level);
    window.localStorage.setItem(STORAGE_KEYS.fighter, fighter);
    const code = generateRoomCode();
    router.push(`/battle/room/${code}?new=1&level=${level}`);
  };

  const handleSaveName = async () => {
    const trimmed = nameDraft.trim().slice(0, 20);
    if (!trimmed) {
      setEditingName(false);
      return;
    }
    setName(trimmed);
    setEditingName(false);
    window.localStorage.setItem(STORAGE_KEYS.name, trimmed);
    const res = await fetchBattleTicket({
      userId: userId || undefined,
      name: trimmed,
      fighter,
    });
    if (res) {
      setUserId(res.user.id);
      window.localStorage.setItem(STORAGE_KEYS.userId, res.user.id);
      refreshLeaderboard(res.user.id);
    }
  };

  const handleExitArena = () => {
    sound.playClick();
    clientRef.current?.close();
    clientRef.current = null;
    if (koTimerRef.current) window.clearTimeout(koTimerRef.current);
    setView("lobby");
    refreshLeaderboard(userId || undefined);
  };

  const handleAnswer = (choiceId: string) => {
    if (!question || selectedChoice || reveal) return;
    setSelectedChoice(choiceId);
    clientRef.current?.sendAnswer(question.i, choiceId);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.setMuted(next);
  };

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* Header Navbar */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#18181b] bg-[#e63946] text-white shadow-[3px_3px_0_#18181b]">
              <Swords className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight sm:text-2xl">
                Nihongo Battle{" "}
                <span className="font-jp text-base font-bold text-[#e63946]">日本語バトル</span>
              </h1>
              <p className="text-xs font-semibold text-[#52525b]">
                Đấu trí từ vựng tiếng Nhật 1v1 theo trình độ JLPT N5–N1
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Editable Nickname */}
            {editingName ? (
              <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#18181b] bg-white px-2 py-1">
                <input
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSaveName()}
                  maxLength={20}
                  autoFocus
                  className="w-32 bg-transparent text-sm font-bold outline-none"
                  placeholder="Tên hiển thị..."
                />
                <button
                  type="button"
                  onClick={handleSaveName}
                  className="rounded-lg bg-[#2a9d8f] p-1 text-white"
                  title="Lưu tên"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setNameDraft(name);
                  setEditingName(true);
                }}
                className="neo-btn inline-flex items-center gap-1.5 bg-white px-3 py-1.5 text-sm"
                title="Đổi tên hiển thị"
              >
                <span>{name}</span>
                <Edit3 className="h-3.5 w-3.5 text-[#52525b]" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleMute}
              className="neo-btn bg-white p-2"
              title={muted ? "Bật âm thanh" : "Tắt âm thanh"}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {notice && (
          <div className="mb-4 flex items-center justify-between rounded-xl border-2 border-[#18181b] bg-[#fee2e2] px-4 py-3 text-sm font-bold text-[#991b1b]">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs underline"
            >
              Đóng
            </button>
          </div>
        )}

        {/* ARENA VIEW */}
        {view === "arena" && (
          <BattleArena
            phase={arenaPhase}
            level={level}
            countdown={countdown}
            linkState={linkState}
            meName={name}
            meFighter={fighter}
            meHp={meHp}
            meCombo={meCombo}
            oppName={oppName}
            oppFighter={oppFighter}
            oppHp={oppHp}
            oppIsBot={oppIsBot}
            oppAway={oppAway}
            meAnim={meAnim}
            oppAnim={oppAnim}
            weaponEffect={weaponEffect}
            damagePop={damagePop}
            question={question}
            reveal={reveal}
            selectedChoice={selectedChoice}
            endData={endData}
            savedData={savedData}
            onAnswer={handleAnswer}
            onPlayAgain={startQuickMatch}
            onExit={handleExitArena}
          />
        )}

        {/* SEARCHING VIEW */}
        {view === "searching" && (
          <div className="mx-auto max-w-lg">
            <div className="neo-card p-8 text-center">
              <div className="mx-auto flex justify-center">
                <FighterAvatar fighter={fighter} facing="right" animState="idle" size={120} />
              </div>
              <div className="mt-2 inline-flex items-center gap-2 rounded-full border-2 border-[#18181b] bg-[#fde68a] px-4 py-1 text-xs font-extrabold">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tìm đối thủ JLPT {level}...
              </div>
              <p className="mt-3 text-sm text-[#52525b]">
                Hệ thống đang ghép người chơi cùng trình độ. Nếu sau 5 giây chưa có người tìm cùng,
                bạn sẽ tự động đấu với máy!
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => clientRef.current?.playBotNow()}
                  className="neo-btn inline-flex items-center gap-2 bg-[#1d3557] px-5 py-2.5 text-sm text-white"
                >
                  <Bot className="h-4 w-4" /> Đấu với máy ngay
                </button>
                <button
                  type="button"
                  onClick={handleExitArena}
                  className="neo-btn bg-white px-5 py-2.5 text-sm"
                >
                  Hủy tìm trận
                </button>
              </div>
            </div>
          </div>
        )}

        {/* LOBBY VIEW */}
        {view === "lobby" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Main Setup */}
            <div className="space-y-6 lg:col-span-8">
              <div className="neo-card p-5 sm:p-6">
                {/* 1. Level Picker */}
                <h2 className="text-lg font-extrabold">1. Chọn trình độ JLPT</h2>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  {JLPT_LEVELS.map((lv) => {
                    const active = lv.id === level;
                    return (
                      <button
                        key={lv.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setLevel(lv.id);
                        }}
                        className={`neo-btn flex flex-col items-start p-3 text-left ${
                          active ? "bg-[#1d3557] text-white" : "bg-white text-[#18181b]"
                        }`}
                      >
                        <span className="text-base font-black">{lv.label}</span>
                        <span
                          className={`mt-0.5 text-[11px] font-medium leading-tight ${
                            active ? "text-white/80" : "text-[#52525b]"
                          }`}
                        >
                          {lv.subtitle.split("·")[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* 2. Fighter Picker */}
                <h2 className="mt-6 text-lg font-extrabold">2. Chọn võ sĩ ra trận</h2>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {FIGHTERS.map((f) => {
                    const active = f.id === fighter;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setFighter(f.id);
                        }}
                        className={`neo-btn flex flex-col items-center overflow-hidden p-0 ${
                          active
                            ? "ring-4 ring-[#e63946]/35"
                            : "bg-white hover:bg-[#fffdf7]"
                        }`}
                        style={{ backgroundColor: active ? f.bgTint : undefined }}
                      >
                        <div className="flex w-full justify-center py-2">
                          <FighterAvatar fighter={f.id} facing="right" animState="idle" size={92} />
                        </div>
                        <div className="w-full border-t-2 border-[#18181b] bg-white px-2 py-2 text-center">
                          <div className="text-sm font-extrabold">{f.nameVi}</div>
                          <div className="text-[11px] font-semibold text-[#52525b]">
                            <span className="font-jp">{f.titleJp}</span> · {f.weapon}
                          </div>
                          <div
                            className="mt-1 truncate rounded px-1.5 py-0.5 text-[10px] font-extrabold text-white"
                            style={{ backgroundColor: f.accent }}
                            title={`奥義: ${f.finisherNameVi}`}
                          >
                            奥義: {f.finisherNameVi}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* 3. Action Buttons */}
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={startQuickMatch}
                    className="neo-btn inline-flex flex-1 items-center justify-center gap-2 bg-[#e63946] px-6 py-3.5 text-lg text-white"
                  >
                    <Swords className="h-5 w-5" /> Tìm đối thủ ngay
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateRoom}
                    className="neo-btn inline-flex flex-1 items-center justify-center gap-2 bg-[#f4a261] px-6 py-3.5 text-lg text-[#18181b]"
                  >
                    <Users className="h-5 w-5" /> Tạo phòng mời bạn
                  </button>
                </div>

                {/* Join Room by Code */}
                <div className="mt-4 flex flex-col gap-2 rounded-xl border-2 border-[#18181b] bg-[#fdf0d5] p-3 sm:flex-row sm:items-center">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-[#52525b]">
                    Có mã phòng từ bạn bè?
                  </span>
                  <div className="flex flex-1 gap-2">
                    <input
                      value={joinCode}
                      onChange={(e) =>
                        setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && joinCode.length >= 4) {
                          router.push(`/battle/room/${joinCode}`);
                        }
                      }}
                      placeholder="Nhập mã 6 ký tự (VD: K7M9P2)"
                      className="flex-1 rounded-lg border-2 border-[#18181b] bg-white px-3 py-1.5 text-sm font-bold uppercase tracking-wider outline-none"
                    />
                    <button
                      type="button"
                      disabled={joinCode.length < 4}
                      onClick={() => {
                        sound.playClick();
                        router.push(`/battle/room/${joinCode}`);
                      }}
                      className="neo-btn bg-[#1d3557] px-4 py-1.5 text-sm text-white"
                    >
                      Vào phòng
                    </button>
                  </div>
                </div>
              </div>

              {/* Rules Card */}
              <div className="neo-card p-5">
                <div className="flex items-center gap-2">
                  <Info className="h-5 w-5 text-[#1d3557]" />
                  <h2 className="text-base font-extrabold">Luật đấu trí</h2>
                </div>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[#3f3f46]">
                  <li>
                    Mỗi trận gồm <strong>15 câu</strong> (10–14 giây/câu) — trộn{" "}
                    <strong>6 dạng đa dạng</strong>: <strong>JP → VI</strong>,{" "}
                    <strong>VI → JP</strong>, <strong>Đọc Kanji</strong>,{" "}
                    <strong>Điền vào chỗ trống</strong>, <strong>Gõ đáp án (Hiragana/Romaji +15% sát thương)</strong>{" "}
                    và <strong>Nghe phát âm</strong>.
                  </li>
                  <li>
                    Trả lời đúng để tung đòn chém đối thủ: <strong>càng nhanh + combo càng cao</strong>
                    , sát thương càng lớn. Sai hoặc hết giờ bị mất máu nhẹ và mất chuỗi combo.
                  </li>
                  <li>
                    Ai cạn máu trước bị <strong>K.O.</strong>; hết 15 câu chưa ai gục thì ai còn
                    nhiều máu hơn thắng.
                  </li>
                  <li>
                    <strong>Xếp hạng tháng:</strong> Thắng người thật <strong>+30 điểm</strong>,
                    thắng máy <strong>+10 điểm</strong> (tối đa 50 điểm/ngày từ máy). Thua hoặc hòa{" "}
                    <strong>không bị trừ điểm</strong>.
                  </li>
                </ul>
              </div>
            </div>

            {/* Right Sidebar: Leaderboard */}
            <div className="lg:col-span-4">
              <LeaderboardPanel data={leaderboard} loading={lbLoading} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
