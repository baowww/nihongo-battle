"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Loader2,
  Swords,
  Users,
} from "lucide-react";
import { BattleArena, type ArenaPhase } from "@/components/BattleArena";
import { FighterAvatar, type FighterAnimState } from "@/components/FighterAvatar";
import type { ActiveWeaponEffect } from "@/components/WeaponEffects";
import { LobbyMatchClient, RoomClient, type LinkState } from "@/lib/battleClient";
import { FIGHTERS, JLPT_LEVELS, STORAGE_KEYS } from "@/lib/config";
import { sound } from "@/lib/sound";
import type {
  FighterId,
  JlptLevel,
  MatchEndPayload,
  QuestionPayload,
  RevealPayload,
  RoomStatePayload,
  SavedPayload,
  ServerMessage,
} from "@/lib/types";

function PrivateRoomContent() {
  const params = useParams<{ code: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const code = (params.code || "").toUpperCase();

  const [name, setName] = useState("Samurai_VN");
  const [fighter, setFighter] = useState<FighterId>("samurai");
  const [roomState, setRoomState] = useState<RoomStatePayload | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Active match state
  const [inMatch, setInMatch] = useState(false);
  const [arenaPhase, setArenaPhase] = useState<ArenaPhase>("countdown");
  const [linkState, setLinkState] = useState<LinkState>("idle");
  const [countdown, setCountdown] = useState(3);
  const [meHp, setMeHp] = useState(1);
  const [meCombo, setMeCombo] = useState(0);
  const [oppName, setOppName] = useState("Đối thủ");
  const [oppFighter, setOppFighter] = useState<FighterId>("ninja");
  const [oppHp, setOppHp] = useState(1);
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

  const roomRef = useRef<RoomClient | null>(null);
  const matchRef = useRef<LobbyMatchClient | null>(null);
  const koTimerRef = useRef<number | null>(null);
  const popIdRef = useRef(0);
  const questionTotalRef = useRef(15);
  const handleMatchMessageRef = useRef<(msg: ServerMessage) => void>(() => {});
  const meFighterRef = useRef<FighterId>("samurai");
  const oppFighterRef = useRef<FighterId>("ninja");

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

  const handleMatchMessage = useCallback(
    (msg: ServerMessage) => {
      switch (msg.t) {
        case "state":
          setInMatch(true);
          setMeHp(msg.me.hp);
          setMeCombo(msg.me.combo);
          setOppName(msg.opp.name);
          setOppFighter(msg.opp.fighter);
          meFighterRef.current = msg.me.fighter;
          oppFighterRef.current = msg.opp.fighter;
          setOppHp(msg.opp.hp);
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
          const popId = ++popIdRef.current;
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
          return;
        case "error":
          setErrorMsg(msg.message || `Lỗi trận đấu: ${msg.code}`);
          setInMatch(false);
          return;
      }
    },
    [triggerAnim]
  );

  useEffect(() => {
    handleMatchMessageRef.current = handleMatchMessage;
  }, [handleMatchMessage]);

  const initialNew = searchParams.get("new") === "1";
  const initialLevelParam = searchParams.get("level");

  // Connect to room on mount (only re-runs when room code changes)
  useEffect(() => {
    const savedUid = window.localStorage.getItem(STORAGE_KEYS.userId) || "";
    const savedName =
      window.localStorage.getItem(STORAGE_KEYS.name) ||
      `Ronin_${Math.floor(100 + Math.random() * 900)}`;
    const savedFighter =
      (window.localStorage.getItem(STORAGE_KEYS.fighter) as FighterId) || "samurai";
    const createLevel = initialNew
      ? ((initialLevelParam as JlptLevel) ||
        (window.localStorage.getItem(STORAGE_KEYS.level) as JlptLevel) ||
        "N5")
      : undefined;

    window.localStorage.setItem(STORAGE_KEYS.name, savedName);
    setName(savedName);
    setFighter(savedFighter);

    const rc = new RoomClient(
      code,
      (state) => {
        setRoomState(state);
        setErrorMsg(null);
      },
      (msg) => {
        if (msg.t === "match") {
          matchRef.current?.close();
          if (koTimerRef.current) window.clearTimeout(koTimerRef.current);
          setQuestion(null);
          setReveal(null);
          setSelectedChoice(null);
          setEndData(null);
          setSavedData(null);
          setMeHp(1);
          setOppHp(1);
          setMeCombo(0);
          setMeAnim("idle");
          setOppAnim("idle");
          setWeaponEffect(null);
          setDamagePop(null);
          setInMatch(true);

          const mc = new LobbyMatchClient(
            (m) => handleMatchMessageRef.current(m),
            setLinkState
          );
          matchRef.current = mc;
          mc.enterMatch(msg.matchId, msg.seat);
        } else if (msg.t === "error") {
          setErrorMsg(msg.message || `Lỗi phòng: ${msg.code}`);
        }
      }
    );
    roomRef.current = rc;
    rc.open({
      userId: savedUid || undefined,
      name: savedName,
      fighter: savedFighter,
      createLevel,
    });

    return () => {
      rc.close();
      matchRef.current?.close();
      if (koTimerRef.current) window.clearTimeout(koTimerRef.current);
    };
  }, [code, initialNew, initialLevelParam]);

  // Countdown ticker
  useEffect(() => {
    if (!inMatch || arenaPhase !== "countdown" || countdown <= 0) return;
    sound.playCountdown(false);
    const t = window.setTimeout(() => {
      setCountdown((c) => {
        if (c <= 1) sound.playCountdown(true);
        return c - 1;
      });
    }, 800);
    return () => window.clearTimeout(t);
  }, [inMatch, arenaPhase, countdown]);

  const myPlayer = roomState?.players.find((p) => p.seat === roomState.mySeat) ?? null;
  const otherPlayer = roomState?.players.find((p) => p.seat !== roomState.mySeat) ?? null;
  const isHost = myPlayer?.isHost ?? false;

  const copyLink = async () => {
    const url = `${window.location.origin}/battle/room/${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        const input = document.createElement("input");
        input.value = url;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {}
    }
  };

  const handleReturnToRoom = () => {
    matchRef.current?.close();
    matchRef.current = null;
    setInMatch(false);
  };

  if (inMatch && roomState) {
    return (
      <div className="min-h-screen px-4 py-6 sm:px-6">
        <BattleArena
          phase={arenaPhase}
          level={roomState.level}
          countdown={countdown}
          linkState={linkState}
          meName={name}
          meFighter={fighter}
          meHp={meHp}
          meCombo={meCombo}
          oppName={oppName}
          oppFighter={oppFighter}
          oppHp={oppHp}
          oppIsBot={false}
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
          onAnswer={(choiceId) => {
            if (!question || selectedChoice || reveal) return;
            setSelectedChoice(choiceId);
            matchRef.current?.sendAnswer(question.i, choiceId);
          }}
          onPlayAgain={handleReturnToRoom}
          onExit={() => router.push("/battle")}
          playAgainLabel="Quay lại phòng đấu"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.push("/battle")}
            className="neo-btn inline-flex items-center gap-1.5 bg-white px-3.5 py-2 text-sm"
          >
            <ArrowLeft className="h-4 w-4" /> Về sảnh chính
          </button>
          <div className="inline-flex items-center gap-2 rounded-xl border-2 border-[#18181b] bg-[#fde68a] px-3.5 py-1.5 text-sm font-black">
            <Users className="h-4 w-4" /> Phòng #{code}
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border-2 border-[#18181b] bg-[#fee2e2] px-4 py-3 text-sm font-bold text-[#991b1b]">
            {errorMsg}
          </div>
        )}

        <div className="neo-card p-6 space-y-6">
          {/* Invite Link */}
          <div className="flex flex-col gap-3 rounded-xl border-2 border-[#18181b] bg-[#fdf0d5] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-lg font-black">Mời bạn bè vào đấu 1v1</h1>
              <p className="text-xs font-medium text-[#52525b]">
                Gửi đường link phòng này cho bạn bè — cả 2 bấm Sẵn sàng là vào trận ngay!
              </p>
            </div>
            <button
              type="button"
              onClick={copyLink}
              className="neo-btn inline-flex shrink-0 items-center justify-center gap-2 bg-[#1d3557] px-4 py-2.5 text-sm text-white"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Đã sao chép!" : "Sao chép link mời"}
            </button>
          </div>

          {/* 2 Player Slots */}
          {!roomState ? (
            <div className="py-10 text-center text-sm font-semibold text-[#52525b]">
              <Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin" />
              Đang kết nối phòng đấu...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Slot 1: Me */}
                <div className="rounded-2xl border-2 border-[#18181b] bg-white p-4 text-center">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-1 rounded bg-[#18181b] px-2 py-0.5 text-white">
                      {isHost && <Crown className="h-3 w-3 text-[#facc15]" />} Bạn
                    </span>
                    <span
                      className={`rounded-full border border-[#18181b] px-2 py-0.5 ${
                        myPlayer?.ready ? "bg-[#bbf7d0] text-[#15803d]" : "bg-[#f4f4f5]"
                      }`}
                    >
                      {myPlayer?.ready ? "Đã sẵn sàng" : "Chưa sẵn sàng"}
                    </span>
                  </div>
                  <div className="my-2 flex justify-center">
                    <FighterAvatar fighter={fighter} facing="right" animState="idle" size={110} />
                  </div>
                  <div className="text-base font-extrabold">{myPlayer?.name ?? name}</div>
                </div>

                {/* Slot 2: Friend */}
                <div className="rounded-2xl border-2 border-dashed border-[#18181b] bg-white/80 p-4 text-center">
                  {otherPlayer ? (
                    <>
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="inline-flex items-center gap-1 rounded bg-[#e63946] px-2 py-0.5 text-white">
                          {otherPlayer.isHost && <Crown className="h-3 w-3 text-[#facc15]" />} Đối
                          thủ
                        </span>
                        <span
                          className={`rounded-full border border-[#18181b] px-2 py-0.5 ${
                            otherPlayer.ready ? "bg-[#bbf7d0] text-[#15803d]" : "bg-[#f4f4f5]"
                          }`}
                        >
                          {otherPlayer.ready ? "Đã sẵn sàng" : "Đang chuẩn bị"}
                        </span>
                      </div>
                      <div className="my-2 flex justify-center">
                        <FighterAvatar
                          fighter={otherPlayer.fighter}
                          facing="left"
                          animState="idle"
                          size={110}
                        />
                      </div>
                      <div className="text-base font-extrabold">{otherPlayer.name}</div>
                    </>
                  ) : (
                    <div className="flex h-full min-h-[168px] flex-col items-center justify-center text-[#52525b]">
                      <Loader2 className="h-7 w-7 animate-spin" />
                      <p className="mt-2 text-sm font-bold">Đang chờ bạn bè vào phòng...</p>
                      <p className="text-xs">Mã phòng: {code}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Level selector (Host controls) */}
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold">
                    Trình độ JLPT {isHost ? "(Chủ phòng chọn)" : "(Do chủ phòng chọn)"}
                  </h2>
                </div>
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {JLPT_LEVELS.map((lv) => {
                    const active = roomState.level === lv.id;
                    return (
                      <button
                        key={lv.id}
                        type="button"
                        disabled={!isHost}
                        onClick={() => roomRef.current?.setLevel(lv.id)}
                        className={`neo-btn py-2 text-sm ${
                          active ? "bg-[#1d3557] text-white" : "bg-white"
                        }`}
                      >
                        {lv.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fighter Switcher */}
              <div>
                <h2 className="text-sm font-extrabold">Đổi nhân vật của bạn</h2>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {FIGHTERS.map((f) => {
                    const active = fighter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setFighter(f.id);
                          window.localStorage.setItem(STORAGE_KEYS.fighter, f.id);
                          roomRef.current?.setFighter(f.id);
                        }}
                        className={`neo-btn py-2 text-xs ${
                          active ? "bg-[#f4a261]" : "bg-white"
                        }`}
                      >
                        {f.nameVi}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ready CTA */}
              <button
                type="button"
                disabled={!otherPlayer}
                onClick={() => roomRef.current?.setReady(!myPlayer?.ready)}
                className={`neo-btn flex w-full items-center justify-center gap-2 py-3.5 text-lg text-white ${
                  myPlayer?.ready ? "bg-[#52525b]" : "bg-[#e63946]"
                }`}
              >
                <Swords className="h-5 w-5" />
                {!otherPlayer
                  ? "Chờ đối thủ vào phòng..."
                  : myPlayer?.ready
                    ? "Hủy sẵn sàng"
                    : "Sẵn sàng chiến đấu!"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PrivateRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm font-bold text-[#52525b]">
          Đang tải phòng đấu...
        </div>
      }
    >
      <PrivateRoomContent />
    </Suspense>
  );
}
