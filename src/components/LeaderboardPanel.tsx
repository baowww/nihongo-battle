"use client";

import React from "react";
import { Crown, Flame, Trophy } from "lucide-react";
import { FIGHTER_MAP } from "@/lib/config";
import type { LeaderboardResponse } from "@/lib/types";

interface LeaderboardPanelProps {
  data: LeaderboardResponse | null;
  loading?: boolean;
}

export function LeaderboardPanel({ data, loading }: LeaderboardPanelProps) {
  const entries = data?.entries ?? [];
  const me = data?.me ?? null;
  const botCap = data?.dailyBotCap ?? 50;
  const botUsed = me?.dailyBotPoints ?? 0;
  const botPct = Math.min(100, Math.round((botUsed / botCap) * 100));

  return (
    <div className="neo-card p-5">
      <div className="flex items-center justify-between gap-2 border-b-2 border-[#18181b] pb-3">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-[#e63946]" />
          <h2 className="text-lg font-extrabold tracking-tight">Bảng xếp hạng tháng</h2>
        </div>
        <span className="rounded-full border-2 border-[#18181b] bg-[#fde68a] px-2.5 py-0.5 text-xs font-bold">
          Top 20
        </span>
      </div>

      {/* Daily Bot Cap Indicator */}
      {me && (
        <div className="mt-3 rounded-xl border-2 border-[#18181b] bg-[#fdf0d5] p-3">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Điểm thắng máy hôm nay</span>
            <span className="tabular-nums">
              {botUsed} / {botCap} điểm
            </span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full border border-[#18181b] bg-white">
            <div
              className="h-full bg-[#2a9d8f] transition-all"
              style={{ width: `${botPct}%` }}
            />
          </div>
          <p className="mt-1 text-[11px] text-[#52525b]">
            {botUsed >= botCap
              ? "Đã đạt giới hạn điểm từ máy hôm nay — đấu người thật (+30đ) để leo hạng tiếp!"
              : "Thắng người thật +30đ · Thắng máy +10đ · Thua/hòa không mất điểm."}
          </p>
        </div>
      )}

      {loading ? (
        <div className="py-8 text-center text-sm font-medium text-[#52525b]">
          Đang tải bảng xếp hạng...
        </div>
      ) : entries.length === 0 ? (
        <div className="py-8 text-center text-sm text-[#52525b]">
          Chưa có trận đấu nào trong tháng này.
        </div>
      ) : (
        <ul className="mt-3 space-y-2 max-h-[420px] overflow-y-auto pr-1">
          {entries.map((entry) => {
            const isMe = me?.id === entry.id;
            const fighter = FIGHTER_MAP[entry.fighter] ?? FIGHTER_MAP.samurai;
            const rankBadge =
              entry.rank === 1
                ? "bg-[#facc15]"
                : entry.rank === 2
                  ? "bg-[#e5e7eb]"
                  : entry.rank === 3
                    ? "bg-[#fdba74]"
                    : "bg-white";

            return (
              <li
                key={entry.id}
                className={`flex items-center justify-between gap-3 rounded-xl border-2 border-[#18181b] px-3 py-2 ${
                  isMe ? "bg-[#fde8ea] shadow-[2px_2px_0_#18181b]" : "bg-white"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#18181b] text-xs font-extrabold ${rankBadge}`}
                  >
                    {entry.rank === 1 ? <Crown className="h-4 w-4" /> : entry.rank}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold">{entry.name}</span>
                      {isMe && (
                        <span className="rounded bg-[#e63946] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Bạn
                        </span>
                      )}
                      <span
                        className="font-jp rounded px-1 text-[10px] font-bold text-white"
                        style={{ backgroundColor: fighter.accent }}
                      >
                        {fighter.titleJp}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#52525b]">
                      <span>
                        {entry.wins} thắng · {entry.matches} trận
                      </span>
                      {entry.streak >= 2 && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-[#ea580c]">
                          <Flame className="h-3 w-3" />
                          {entry.streak}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-extrabold tabular-nums text-[#18181b]">
                    {entry.points}đ
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
