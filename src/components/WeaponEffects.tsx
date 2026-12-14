"use client";

import React from "react";
import { FIGHTER_MAP } from "@/lib/config";
import type { FighterId } from "@/lib/types";

export interface ActiveWeaponEffect {
  id: number;
  fighter: FighterId;
  direction: "right" | "left"; // right = me -> opp, left = opp -> me
  combo: number;
}

export function WeaponEffectOverlay({ effect }: { effect: ActiveWeaponEffect | null }) {
  if (!effect) return null;

  const { id, fighter, direction, combo } = effect;
  const isRight = direction === "right";
  const isSuper = combo >= 3;

  // Target side positioning (impact VFX appear on the target)
  const targetPos = isRight ? "right-4 sm:right-14" : "left-4 sm:left-14";

  return (
    <div key={id} className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {/* SAMURAI: Katana Crimson Arc / Cross Slash */}
      {fighter === "samurai" && (
        <div
          className={`anim-katana-slash absolute top-1/2 -translate-y-1/2 ${targetPos}`}
        >
          <svg width="130" height="130" viewBox="0 0 130 130">
            <defs>
              <linearGradient id={`katana-${id}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="45%" stopColor="#ef4444" />
                <stop offset="100%" stopColor="#991b1b" />
              </linearGradient>
            </defs>
            {/* Primary diagonal slash */}
            <path
              d={isRight ? "M16 108 Q68 58 118 14 Q78 72 28 118 Z" : "M114 108 Q62 58 12 14 Q52 72 102 118 Z"}
              fill={`url(#katana-${id})`}
              stroke="#18181b"
              strokeWidth="2.5"
            />
            {/* High-combo X cross slash */}
            {isSuper && (
              <path
                d={isRight ? "M18 20 Q68 62 114 110 Q60 72 12 30 Z" : "M112 20 Q62 62 16 110 Q70 72 118 30 Z"}
                fill="#fde047"
                stroke="#18181b"
                strokeWidth="2"
                opacity="0.92"
              />
            )}
            {/* Sparks */}
            <circle cx="92" cy="36" r="4" fill="#fef08a" />
            <circle cx="38" cy="90" r="3.5" fill="#fef08a" />
            <circle cx="104" cy="64" r="3" fill="#fca5a5" />
          </svg>
        </div>
      )}

      {/* NINJA: Flying Spinning Shuriken (+ volley on high combo) */}
      {fighter === "ninja" && (
        <>
          <div
            className={`absolute top-1/2 ${isRight ? "anim-proj-right" : "anim-proj-left"}`}
          >
            <svg width="56" height="56" viewBox="0 0 60 60">
              <path
                d="M30 2 L38 22 L58 30 L38 38 L30 58 L22 38 L2 30 L22 22 Z"
                fill="#1d3557"
                stroke="#18181b"
                strokeWidth="3"
              />
              <circle cx="30" cy="30" r="7" fill="#38bdf8" stroke="#18181b" strokeWidth="2.5" />
            </svg>
          </div>
          {isSuper && (
            <>
              <div
                className={`absolute top-[30%] ${isRight ? "anim-proj-right" : "anim-proj-left"}`}
                style={{ animationDelay: "60ms" }}
              >
                <svg width="42" height="42" viewBox="0 0 60 60">
                  <path
                    d="M30 2 L38 22 L58 30 L38 38 L30 58 L22 38 L2 30 L22 22 Z"
                    fill="#38bdf8"
                    stroke="#18181b"
                    strokeWidth="3"
                  />
                  <circle cx="30" cy="30" r="6" fill="#fff" />
                </svg>
              </div>
              <div
                className={`absolute top-[70%] ${isRight ? "anim-proj-right" : "anim-proj-left"}`}
                style={{ animationDelay: "110ms" }}
              >
                <svg width="42" height="42" viewBox="0 0 60 60">
                  <path
                    d="M30 2 L38 22 L58 30 L38 38 L30 58 L22 38 L2 30 L22 22 Z"
                    fill="#38bdf8"
                    stroke="#18181b"
                    strokeWidth="3"
                  />
                  <circle cx="30" cy="30" r="6" fill="#fff" />
                </svg>
              </div>
            </>
          )}
        </>
      )}

      {/* ONMYOJI: Seimei Pentagram Seal + Purple Lightning */}
      {fighter === "onmyoji" && (
        <div className={`absolute inset-y-0 flex items-center ${targetPos}`}>
          <div className="anim-seal-burst relative">
            <svg width="128" height="128" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r="52"
                fill="rgba(124, 58, 237, 0.2)"
                stroke="#7c3aed"
                strokeWidth="4"
                strokeDasharray="10 6"
              />
              {/* 5-point Seimei Star */}
              <polygon
                points="64,14 78,98 18,46 110,46 50,98"
                fill="none"
                stroke="#fef08a"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <polygon
                points="64,14 78,98 18,46 110,46 50,98"
                fill="none"
                stroke="#7c3aed"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          {isSuper && (
            <svg
              width="72"
              height="150"
              viewBox="0 0 72 150"
              className="anim-lightning-drop absolute -top-2 left-1/2 -translate-x-1/2"
            >
              <path
                d="M42 0 L18 62 L38 62 L14 146 L58 56 L36 56 Z"
                fill="#fef08a"
                stroke="#7c3aed"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      )}

      {/* RONIN: Sweeping Emerald Odachi Crescent Wind Wave */}
      {fighter === "ronin" && (
        <>
          <div
            className={`absolute top-1/2 ${isRight ? "anim-wave-right" : "anim-wave-left"}`}
          >
            <svg width="96" height="120" viewBox="0 0 96 120">
              <defs>
                <linearGradient id={`ronin-${id}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#99f6e4" stopOpacity="0.2" />
                  <stop offset="55%" stopColor="#2a9d8f" />
                  <stop offset="100%" stopColor="#ecfeff" />
                </linearGradient>
              </defs>
              <path
                d="M16 10 C64 26 84 60 16 110 C48 76 52 44 16 10 Z"
                fill={`url(#ronin-${id})`}
                stroke="#18181b"
                strokeWidth="2.5"
              />
              <path
                d="M34 26 C64 40 72 60 34 94"
                fill="none"
                stroke="#fef08a"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </div>
          {isSuper && (
            <div
              className={`absolute top-1/2 ${isRight ? "anim-wave-right" : "anim-wave-left"}`}
              style={{ animationDelay: "90ms" }}
            >
              <svg width="84" height="106" viewBox="0 0 96 120">
                <path
                  d="M16 10 C64 26 84 60 16 110 C48 76 52 44 16 10 Z"
                  fill="#5eead4"
                  stroke="#18181b"
                  strokeWidth="2.5"
                  opacity="0.85"
                />
              </svg>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ============================
   ULTIMATE K.O. FINISHER OVERLAY
   ============================ */

interface FinisherOverlayProps {
  fighter: FighterId;
  winnerName: string;
}

export function FinisherOverlay({ fighter, winnerName }: FinisherOverlayProps) {
  const meta = FIGHTER_MAP[fighter] ?? FIGHTER_MAP.samurai;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden rounded-xl">
      {/* Dark dramatic backdrop */}
      <div
        className="absolute inset-0 opacity-90"
        style={{
          background: `radial-gradient(circle at center, ${meta.accent}55 0%, #09090b 85%)`,
        }}
      />

      {/* Ultimate Weapon Visual Beam */}
      <div className="anim-finisher-beam absolute inset-0 flex items-center justify-center">
        {fighter === "samurai" && (
          <svg className="h-full w-full" viewBox="0 0 600 200" preserveAspectRatio="none">
            <path d="M0 190 L600 10 L600 42 L0 200 Z" fill="#fef08a" />
            <path d="M0 172 L600 0 L600 22 L0 192 Z" fill="#ef4444" />
            <path d="M0 184 L600 18" stroke="#ffffff" strokeWidth="5" />
          </svg>
        )}
        {fighter === "ninja" && (
          <svg className="h-full w-full" viewBox="0 0 600 200" preserveAspectRatio="none">
            <path d="M0 40 L600 150 M0 100 L600 100 M0 160 L600 50" stroke="#38bdf8" strokeWidth="6" strokeDasharray="24 12" />
            <path d="M80 20 L520 180 M520 20 L80 180" stroke="#f8fafc" strokeWidth="4" />
          </svg>
        )}
        {fighter === "onmyoji" && (
          <svg className="h-full w-full" viewBox="0 0 600 200">
            <circle cx="300" cy="100" r="85" fill="none" stroke="#c084fc" strokeWidth="4" strokeDasharray="12 6" />
            <polygon points="300,20 326,162 216,74 384,74 274,162" fill="none" stroke="#fef08a" strokeWidth="5" />
            <path d="M160 0 L130 95 L165 95 L125 200 M450 0 L420 95 L455 95 L415 200" stroke="#fef08a" strokeWidth="7" fill="none" />
          </svg>
        )}
        {fighter === "ronin" && (
          <svg className="h-full w-full" viewBox="0 0 600 200" preserveAspectRatio="none">
            <path d="M60 190 Q300 -10 540 190 Q300 40 60 190 Z" fill="#2dd4bf" opacity="0.85" />
            <path d="M100 180 Q300 15 500 180" stroke="#fef08a" strokeWidth="6" fill="none" />
          </svg>
        )}
      </div>

      {/* Anime Cut-in Banner */}
      <div className="anim-finisher-cutin relative z-10 flex flex-col items-center px-4 text-center">
        <span
          className="font-jp rounded-full border-2 border-white px-3 py-0.5 text-xs font-black tracking-widest text-white shadow-md"
          style={{ backgroundColor: meta.accent }}
        >
          奥義 · CHIÊU KẾT LIỄU · K.O.!
        </span>
        <div className="font-jp mt-1.5 text-2xl sm:text-4xl font-black tracking-wider text-[#fef08a] drop-shadow-[3px_3px_0_#18181b]">
          {meta.finisherKanji}
        </div>
        <div className="mt-0.5 text-base sm:text-xl font-black uppercase tracking-wide text-white drop-shadow-[2px_2px_0_#18181b]">
          {meta.finisherNameVi}
        </div>
        <div className="mt-1 text-xs font-bold text-white/85">
          {winnerName} ({meta.nameVi})
        </div>
      </div>
    </div>
  );
}
