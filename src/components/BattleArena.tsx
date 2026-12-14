"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Flame,
  Keyboard,
  LogOut,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  XCircle,
} from "lucide-react";
import { FIGHTER_MAP } from "@/lib/config";
import type { LinkState } from "@/lib/battleClient";
import { sound } from "@/lib/sound";
import type {
  FighterId,
  JlptLevel,
  MatchEndPayload,
  QuestionPayload,
  RevealPayload,
  SavedPayload,
} from "@/lib/types";
import { FighterAvatar, type FighterAnimState } from "./FighterAvatar";
import {
  FinisherOverlay,
  WeaponEffectOverlay,
  type ActiveWeaponEffect,
} from "./WeaponEffects";

export type ArenaPhase = "countdown" | "playing" | "waiting" | "ko" | "finished";

interface BattleArenaProps {
  phase: ArenaPhase;
  level: JlptLevel;
  countdown: number;
  linkState: LinkState;
  meName: string;
  meFighter: FighterId;
  meHp: number;
  meCombo: number;
  oppName: string;
  oppFighter: FighterId;
  oppHp: number;
  oppIsBot: boolean;
  oppAway: boolean;
  meAnim: FighterAnimState;
  oppAnim: FighterAnimState;
  weaponEffect?: ActiveWeaponEffect | null;
  damagePop: { target: "me" | "opp"; amount: number; id: number } | null;
  question: QuestionPayload | null;
  reveal: RevealPayload | null;
  selectedChoice: string | null;
  endData: MatchEndPayload | null;
  savedData: SavedPayload | null;
  onAnswer: (choiceId: string) => void;
  onPlayAgain: () => void;
  onExit: () => void;
  playAgainLabel?: string;
}

function formatDuration(ms: number): string {
  const sec = ms / 1000;
  const mins = Math.floor(sec / 60);
  const rem = sec - mins * 60;
  return `${mins}:${rem < 10 ? "0" : ""}${rem.toFixed(1)}`;
}

const KIND_LABELS: Record<QuestionPayload["kind"], string> = {
  "ja-vi": "JP → VI · Chọn nghĩa tiếng Việt",
  "vi-ja": "VI → JP · Chọn từ tiếng Nhật",
  reading: "Đọc Kanji · Chọn Hiragana",
  "fill-blank": "Điền vào chỗ trống · Ngữ cảnh",
  "type-reading": "Gõ đáp án · Hiragana / Romaji (+15% ST)",
  listening: "Nghe phát âm · Chọn nghĩa đúng",
};

export function BattleArena({
  phase,
  level,
  countdown,
  linkState,
  meName,
  meFighter,
  meHp,
  meCombo,
  oppName,
  oppFighter,
  oppHp,
  oppIsBot,
  oppAway,
  meAnim,
  oppAnim,
  weaponEffect = null,
  damagePop,
  question,
  reveal,
  selectedChoice,
  endData,
  savedData,
  onAnswer,
  onPlayAgain,
  onExit,
  playAgainLabel = "Đấu tiếp",
}: BattleArenaProps) {
  const [muted, setMuted] = useState(false);
  const [timeLeftMs, setTimeLeftMs] = useState(10_000);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [speechSupported, setSpeechSupported] = useState(true);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const speakJapanese = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeechSupported(false);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "ja-JP";
      utter.rate = 0.92;
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeechSupported(false);
    }
  }, []);

  useEffect(() => {
    setMuted(sound.isMuted());
    if (typeof window !== "undefined" && !("speechSynthesis" in window)) {
      setSpeechSupported(false);
    }
  }, []);

  // Reset typed input & auto-focus / auto-speak when new question arrives
  useEffect(() => {
    if (phase !== "playing" || !question) return;
    setTypedAnswer("");
    if (question.inputMode === "text") {
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
    if (question.kind === "listening" && question.speakText) {
      speakJapanese(question.speakText);
    }
  }, [phase, question, speakJapanese]);

  // Question countdown bar
  useEffect(() => {
    if (phase !== "playing" || !question || reveal) return;
    const limit = question.timeLimitMs || 10_000;
    const started = performance.now();
    setTimeLeftMs(limit);

    const timer = window.setInterval(() => {
      const elapsed = performance.now() - started;
      setTimeLeftMs(Math.max(0, limit - elapsed));
    }, 50);

    return () => window.clearInterval(timer);
  }, [phase, question, reveal]);

  // Keyboard shortcuts 1-4 (choice mode) & R (replay listening)
  useEffect(() => {
    if (phase !== "playing" || !question || reveal) return;
    const onKey = (e: KeyboardEvent) => {
      if (question.kind === "listening" && question.speakText && e.key.toLowerCase() === "r") {
        e.preventDefault();
        speakJapanese(question.speakText);
        return;
      }
      if (question.inputMode === "text" || selectedChoice) return;
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      if (idx >= 0 && question.choices[idx]) {
        onAnswer(question.choices[idx].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, question, reveal, selectedChoice, onAnswer, speakJapanese]);

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question || selectedChoice || reveal) return;
    const val = typedAnswer.trim();
    if (!val) return;
    onAnswer(val);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.setMuted(next);
  };

  const mePct = Math.max(0, Math.min(100, Math.round(meHp * 100)));
  const oppPct = Math.max(0, Math.min(100, Math.round(oppHp * 100)));
  const timePct = question
    ? Math.max(0, Math.min(100, (timeLeftMs / (question.timeLimitMs || 10_000)) * 100))
    : 100;

  const meMeta = FIGHTER_MAP[meFighter] ?? FIGHTER_MAP.samurai;
  const oppMeta = FIGHTER_MAP[oppFighter] ?? FIGHTER_MAP.ninja;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-lg border-2 border-[#18181b] bg-[#1d3557] px-3 py-1 text-xs font-extrabold text-white">
            JLPT {level}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#18181b] bg-white px-2.5 py-1 text-xs font-bold">
            {linkState === "online" ? (
              <>
                <Wifi className="h-3.5 w-3.5 text-[#2a9d8f]" /> Trực tuyến
              </>
            ) : linkState === "reconnecting" ? (
              <>
                <WifiOff className="h-3.5 w-3.5 animate-pulse text-[#e63946]" /> Đang nối lại...
              </>
            ) : (
              <span>Trận đấu</span>
            )}
          </span>
          {oppIsBot && (
            <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181b] bg-[#fef08a] px-2.5 py-1 text-xs font-bold">
              <Bot className="h-3.5 w-3.5" /> Đấu với máy
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            className="neo-btn inline-flex items-center gap-1.5 bg-white px-3 py-1.5 text-xs"
            title={muted ? "Bật âm thanh" : "Tắt âm thanh"}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            {muted ? "Đã tắt tiếng" : "Âm thanh"}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="neo-btn inline-flex items-center gap-1.5 bg-white px-3 py-1.5 text-xs text-[#e63946]"
          >
            <LogOut className="h-4 w-4" /> Thoát trận
          </button>
        </div>
      </div>

      {/* Arena Stage + HP Bars */}
      <div className="neo-card relative overflow-hidden p-4 sm:p-5">
        {/* HP Bars Row */}
        <div className="grid grid-cols-2 gap-4">
          {/* Me */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-sm font-extrabold">{meName}</span>
                <span className="rounded bg-[#18181b] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  Bạn
                </span>
              </div>
              <span className="text-xs font-extrabold tabular-nums">{mePct} HP</span>
            </div>
            <div className="mt-1.5 h-4 w-full overflow-hidden rounded-full border-2 border-[#18181b] bg-[#e5e7eb]">
              <div
                className="h-full bg-[#2a9d8f] transition-all duration-300"
                style={{ width: `${mePct}%` }}
              />
            </div>
            <div className="mt-1 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#52525b]">{meMeta.nameVi}</span>
              {meCombo >= 2 && (
                <span
                  key={meCombo}
                  className="anim-combo inline-flex items-center gap-0.5 rounded-full border border-[#18181b] bg-[#f4a261] px-2 py-0.5 text-[11px] font-extrabold text-[#18181b]"
                >
                  <Flame className="h-3 w-3" /> {meCombo}x Combo
                </span>
              )}
            </div>
          </div>

          {/* Opponent */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold tabular-nums">{oppPct} HP</span>
              <div className="flex min-w-0 items-center gap-1.5">
                {oppAway && (
                  <span className="rounded bg-[#fde68a] px-1.5 py-0.5 text-[10px] font-bold text-[#92400e]">
                    Mất mạng...
                  </span>
                )}
                <span className="truncate text-sm font-extrabold">{oppName}</span>
              </div>
            </div>
            <div className="mt-1.5 h-4 w-full overflow-hidden rounded-full border-2 border-[#18181b] bg-[#e5e7eb]">
              <div
                className="ml-auto h-full bg-[#e63946] transition-all duration-300"
                style={{ width: `${oppPct}%` }}
              />
            </div>
            <div className="mt-1 flex items-center justify-end text-xs">
              <span className="font-semibold text-[#52525b]">{oppMeta.nameVi}</span>
            </div>
          </div>
        </div>

        {/* Fighters Stage */}
        <div
          key={phase === "ko" && endData?.reason === "ko" ? "ko-shake" : weaponEffect?.id ? `hit-${weaponEffect.id}` : "stage"}
          className={`relative mt-4 flex h-36 sm:h-44 items-center justify-between rounded-xl border-2 border-[#18181b] bg-gradient-to-b from-[#fef3c7] via-[#fde68a]/50 to-[#e7d3b0] px-4 sm:px-14 ${
            weaponEffect || (phase === "ko" && endData?.reason === "ko") ? "anim-arena-shake" : ""
          }`}
        >
          {/* Decorative Sun */}
          <div className="pointer-events-none absolute left-1/2 top-4 h-20 w-20 -translate-x-1/2 rounded-full bg-[#e63946]/15" />

          {/* Weapon Attack VFX */}
          <WeaponEffectOverlay effect={weaponEffect} />

          {/* K.O. Ultimate Finisher Cut-in */}
          {phase === "ko" && endData?.reason === "ko" && endData.result !== "draw" && (
            <FinisherOverlay
              fighter={endData.result === "won" ? meFighter : oppFighter}
              winnerName={endData.result === "won" ? meName : oppName}
            />
          )}

          {/* Left Fighter (Me) */}
          <div className="relative flex flex-col items-center">
            {damagePop?.target === "me" && (
              <span
                key={damagePop.id}
                className="anim-damage pointer-events-none absolute -top-2 z-10 text-xl font-black text-[#e63946] drop-shadow-[1px_1px_0_#fff]"
              >
                -{Math.round(damagePop.amount * 100)}
              </span>
            )}
            <FighterAvatar fighter={meFighter} facing="right" animState={meAnim} size={118} />
          </div>

          {/* Center VS / Countdown / K.O. */}
          <div className="z-10 flex flex-col items-center justify-center">
            {phase === "countdown" ? (
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#18181b] bg-[#e63946] text-4xl font-black text-white shadow-[4px_4px_0_#18181b]">
                {countdown > 0 ? countdown : "GO!"}
              </div>
            ) : phase === "ko" ? (
              <div className="rounded-xl border-4 border-[#18181b] bg-[#facc15] px-5 py-2 text-3xl font-black tracking-wider text-[#18181b] shadow-[4px_4px_0_#18181b]">
                {endData?.reason === "ko" ? "K.O.!" : "HẾT TRẬN!"}
              </div>
            ) : (
              <span className="font-jp rounded-full border-2 border-[#18181b] bg-white px-3 py-1 text-sm font-black shadow-[2px_2px_0_#18181b]">
                VS
              </span>
            )}
          </div>

          {/* Right Fighter (Opponent) */}
          <div className="relative flex flex-col items-center">
            {damagePop?.target === "opp" && (
              <span
                key={damagePop.id}
                className="anim-damage pointer-events-none absolute -top-2 z-10 text-xl font-black text-[#e63946] drop-shadow-[1px_1px_0_#fff]"
              >
                -{Math.round(damagePop.amount * 100)}
              </span>
            )}
            <FighterAvatar fighter={oppFighter} facing="left" animState={oppAnim} size={118} />
          </div>
        </div>
      </div>

      {/* Playing Question Card */}
      {(phase === "playing" || phase === "countdown") && (
        <div className="neo-card p-5">
          {phase === "countdown" || !question ? (
            <div className="py-12 text-center">
              <p className="text-lg font-extrabold">Chuẩn bị chiến đấu...</p>
              <p className="mt-1 text-sm text-[#52525b]">
                Mẹo: dùng phím số <kbd className="rounded border border-[#18181b] bg-white px-1.5 py-0.5 font-mono text-xs font-bold">1</kbd>{" "}
                <kbd className="rounded border border-[#18181b] bg-white px-1.5 py-0.5 font-mono text-xs font-bold">2</kbd>{" "}
                <kbd className="rounded border border-[#18181b] bg-white px-1.5 py-0.5 font-mono text-xs font-bold">3</kbd>{" "}
                <kbd className="rounded border border-[#18181b] bg-white px-1.5 py-0.5 font-mono text-xs font-bold">4</kbd> để trả lời siêu nhanh!
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-lg border-2 border-[#18181b] bg-[#fdf0d5] px-2.5 py-1 text-xs font-extrabold">
                  Câu {question.i + 1} / {question.total}
                </span>
                <span className="text-xs font-bold text-[#52525b]">
                  {KIND_LABELS[question.kind]}
                </span>
                <span className="text-xs font-extrabold tabular-nums text-[#e63946]">
                  {(timeLeftMs / 1000).toFixed(1)}s
                </span>
              </div>

              {/* Timer progress bar */}
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full border-2 border-[#18181b] bg-white">
                <div
                  className={`h-full transition-all duration-75 ${
                    timePct < 30 ? "bg-[#e63946]" : timePct < 60 ? "bg-[#f4a261]" : "bg-[#2a9d8f]"
                  }`}
                  style={{ width: `${timePct}%` }}
                />
              </div>

              {/* Prompt */}
              <div className="my-5 text-center">
                {question.kind === "listening" && question.speakText ? (
                  <div className="flex flex-col items-center gap-3">
                    <button
                      type="button"
                      onClick={() => speakJapanese(question.speakText!)}
                      className="neo-btn inline-flex items-center gap-2.5 bg-[#1d3557] px-6 py-3.5 text-base text-white"
                    >
                      <Volume2 className="h-6 w-6" /> Nghe phát âm tiếng Nhật (R)
                    </button>
                    {!speechSupported && (
                      <div className="font-jp rounded-lg border-2 border-[#18181b] bg-[#fef3c7] px-4 py-1.5 text-xl font-black">
                        {question.speakText}
                      </div>
                    )}
                  </div>
                ) : question.kind === "fill-blank" ? (
                  <div className="font-jp text-xl sm:text-2xl font-black leading-relaxed text-[#18181b]">
                    {question.prompt.split("＿＿＿").map((part, idx, arr) => (
                      <React.Fragment key={idx}>
                        {part}
                        {idx < arr.length - 1 && (
                          <span className="mx-1 inline-block rounded-lg border-2 border-dashed border-[#e63946] bg-[#fde8ea] px-3 py-0.5 text-[#e63946]">
                            ？
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                ) : (
                  <div className="font-jp text-3xl sm:text-4xl font-black tracking-wide text-[#18181b]">
                    {question.prompt}
                  </div>
                )}

                {question.subprompt && (
                  <p className="mt-2 text-sm font-semibold text-[#52525b]">
                    {question.subprompt}
                  </p>
                )}
                {question.hint && (
                  <p className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#18181b] bg-[#fef3c7] px-3 py-0.5 text-xs font-bold text-[#92400e]">
                    <Keyboard className="h-3.5 w-3.5" /> {question.hint}
                  </p>
                )}
              </div>

              {/* Answer Input: Text typing OR 4 Choices */}
              {question.inputMode === "text" ? (
                <form onSubmit={handleSubmitText} className="mx-auto flex max-w-lg flex-col gap-2.5 sm:flex-row">
                  <input
                    ref={inputRef}
                    type="text"
                    value={typedAnswer}
                    disabled={Boolean(selectedChoice || reveal)}
                    onChange={(e) => setTypedAnswer(e.target.value)}
                    placeholder={question.placeholder || "Gõ Hiragana hoặc Romaji..."}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className={`font-jp flex-1 rounded-xl border-2 border-[#18181b] px-4 py-3.5 text-base font-bold outline-none shadow-[3px_3px_0_#18181b] ${
                      reveal
                        ? reveal.correct
                          ? "bg-[#bbf7d0]"
                          : "bg-[#fecaca]"
                        : "bg-white focus:bg-[#fffdf7]"
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={Boolean(selectedChoice || reveal) || !typedAnswer.trim()}
                    className="neo-btn inline-flex items-center justify-center gap-2 bg-[#e63946] px-6 py-3.5 text-base text-white"
                  >
                    <Send className="h-4 w-4" /> Chém!
                  </button>
                </form>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {question.choices.map((c, idx) => {
                    const isCorrectChoice = reveal && c.id === reveal.correctId;
                    const isWrongChosen =
                      reveal && c.id === reveal.chosen && c.id !== reveal.correctId;
                    const isSelected = selectedChoice === c.id;

                    let bgClass = "bg-white hover:bg-[#fef3c7]";
                    if (isCorrectChoice) {
                      bgClass = "bg-[#bbf7d0] border-[#15803d]";
                    } else if (isWrongChosen) {
                      bgClass = "bg-[#fecaca] border-[#b91c1c]";
                    } else if (isSelected) {
                      bgClass = "bg-[#fde68a]";
                    }

                    return (
                      <button
                        key={c.id}
                        type="button"
                        disabled={Boolean(selectedChoice || reveal)}
                        onClick={() => onAnswer(c.id)}
                        className={`neo-btn flex items-center gap-3 px-4 py-3.5 text-left ${bgClass}`}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#18181b] bg-[#fdf0d5] text-xs font-extrabold">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="font-jp text-base font-bold leading-snug">{c.label}</div>
                          {c.sublabel && (
                            <div className="font-jp text-xs font-medium text-[#52525b]">
                              {c.sublabel}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Reveal Footer */}
              {reveal && (
                <div
                  className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#18181b] px-4 py-2.5 text-sm font-bold ${
                    reveal.correct ? "bg-[#dcfce7]" : "bg-[#fee2e2]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {reveal.correct ? (
                      <CheckCircle2 className="h-5 w-5 text-[#15803d]" />
                    ) : (
                      <XCircle className="h-5 w-5 text-[#b91c1c]" />
                    )}
                    <span className="font-jp">
                      {reveal.word.kanji} ({reveal.word.reading} · {reveal.word.romaji})
                    </span>
                  </div>
                  <span>{reveal.word.meaningVi}</span>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Waiting for Opponent */}
      {phase === "waiting" && (
        <div className="neo-card p-8 text-center">
          <Sparkles className="mx-auto h-10 w-10 animate-spin text-[#e63946]" />
          <h3 className="mt-3 text-xl font-extrabold">Bạn đã hoàn thành toàn bộ câu hỏi!</h3>
          <p className="mt-1 text-sm text-[#52525b]">
            Đang chờ đối thủ hoàn tất lượt của họ...
          </p>
        </div>
      )}

      {/* Finished Result + Word Review */}
      {phase === "finished" && endData && (
        <div className="neo-card p-6 space-y-5">
          <div className="flex flex-col items-center text-center">
            <div
              className={`inline-flex items-center gap-2 rounded-full border-2 border-[#18181b] px-5 py-1.5 text-sm font-black uppercase shadow-[3px_3px_0_#18181b] ${
                endData.result === "won"
                  ? "bg-[#facc15]"
                  : endData.result === "draw"
                    ? "bg-[#e5e7eb]"
                    : "bg-[#fecaca]"
              }`}
            >
              <Trophy className="h-4 w-4" />
              {endData.result === "won"
                ? endData.reason === "ko"
                  ? "CHIẾN THẮNG K.O.!"
                  : endData.reason === "opponent_left"
                    ? "THẮNG (ĐỐI THỦ RỜI TRẬN)"
                    : "CHIẾN THẮNG!"
                : endData.result === "draw"
                  ? "HÒA NHAU!"
                  : endData.reason === "ko"
                    ? "BỊ K.O.!"
                    : "THẤT BẠI"}
            </div>

            {savedData && (
              <div className="mt-3">
                {savedData.pointsGained > 0 ? (
                  <p className="text-xl font-black text-[#2a9d8f]">
                    +{savedData.pointsGained} điểm xếp hạng
                  </p>
                ) : savedData.botCapReached && endData.result === "won" ? (
                  <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#b45309]">
                    <ShieldAlert className="h-4 w-4" /> Đã đủ điểm thắng máy hôm nay (
                    {savedData.dailyBotPoints}/{savedData.dailyBotCap}đ) — đấu người thật để cộng tiếp!
                  </p>
                ) : (
                  <p className="text-sm font-semibold text-[#52525b]">
                    Không mất điểm xếp hạng · Tổng tháng: {savedData.totalPoints}đ
                  </p>
                )}
                {savedData.rank && (
                  <p className="mt-0.5 text-xs font-semibold text-[#52525b]">
                    Hạng hiện tại: #{savedData.rank} / {savedData.totalPlayers} · Chuỗi thắng:{" "}
                    {savedData.streak}
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 grid w-full max-w-md grid-cols-3 gap-3">
              <div className="rounded-xl border-2 border-[#18181b] bg-white p-3">
                <div className="text-xs font-semibold text-[#52525b]">Đúng</div>
                <div className="text-lg font-black tabular-nums">
                  {endData.correct} / {endData.total}
                </div>
              </div>
              <div className="rounded-xl border-2 border-[#18181b] bg-white p-3">
                <div className="text-xs font-semibold text-[#52525b]">Thời gian</div>
                <div className="text-lg font-black tabular-nums">
                  {formatDuration(endData.elapsedMs)}
                </div>
              </div>
              <div className="rounded-xl border-2 border-[#18181b] bg-white p-3">
                <div className="text-xs font-semibold text-[#52525b]">HP còn lại</div>
                <div className="text-lg font-black tabular-nums">{mePct}%</div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onPlayAgain}
                className="neo-btn inline-flex items-center gap-2 bg-[#e63946] px-6 py-3 text-base text-white"
              >
                <RotateCcw className="h-4 w-4" /> {playAgainLabel}
              </button>
              <button
                type="button"
                onClick={onExit}
                className="neo-btn inline-flex items-center gap-2 bg-white px-6 py-3 text-base"
              >
                Về sảnh chính
              </button>
            </div>
          </div>

          {/* Post-match Vocabulary Review */}
          {endData.review.length > 0 && (
            <div className="border-t-2 border-[#18181b] pt-4">
              <h4 className="text-sm font-extrabold uppercase tracking-wide text-[#52525b]">
                Ôn lại từ vựng trong trận ({endData.review.length} từ)
              </h4>
              <div className="mt-3 grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {endData.review.map((item) => (
                  <div
                    key={item.i}
                    className={`flex items-start justify-between gap-2 rounded-xl border-2 border-[#18181b] p-2.5 text-sm ${
                      item.correct ? "bg-[#f0fdf4]" : "bg-[#fef2f2]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-jp font-extrabold">
                        {item.kanji}{" "}
                        <span className="text-xs font-semibold text-[#52525b]">
                          ({item.reading})
                        </span>
                      </div>
                      <div className="text-xs text-[#52525b]">
                        {item.romaji} · {item.meaningVi}
                      </div>
                    </div>
                    {item.correct ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803d]" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-[#b91c1c]" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
