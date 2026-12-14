"use client";

import React from "react";
import type { FighterId } from "@/lib/types";

export type FighterAnimState = "idle" | "attack" | "hit" | "ko";

interface FighterAvatarProps {
  fighter: FighterId;
  facing?: "right" | "left";
  animState?: FighterAnimState;
  size?: number;
  className?: string;
}

export function FighterAvatar({
  fighter,
  facing = "right",
  animState = "idle",
  size = 128,
  className = "",
}: FighterAvatarProps) {
  const animClass =
    animState === "attack"
      ? facing === "right"
        ? "anim-slash-right"
        : "anim-slash-left"
      : animState === "hit"
        ? "anim-hit"
        : animState === "ko"
          ? "anim-ko"
          : "anim-idle";

  return (
    <div
      className={`inline-flex items-center justify-center select-none ${animClass} ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        className={facing === "left" ? "-scale-x-100" : ""}
        aria-hidden="true"
      >
        {/* Ground shadow */}
        <ellipse cx="60" cy="109" rx="34" ry="7" fill="rgba(24,24,27,0.18)" />

        {fighter === "samurai" && (
          <g stroke="#18181b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            {/* Cape */}
            <path d="M36 58 L22 96 L48 92 Z" fill="#9b2226" />
            {/* Body armor */}
            <rect x="38" y="56" width="44" height="40" rx="10" fill="#e63946" />
            <path d="M38 72 H82 M38 82 H82" stroke="#18181b" strokeWidth="2.5" />
            <rect x="52" y="58" width="16" height="36" fill="#1d3557" />
            {/* Head */}
            <circle cx="60" cy="40" r="18" fill="#ffe5d9" />
            {/* Eyes */}
            <path d="M53 40 L57 42 M67 40 L63 42" stroke="#18181b" strokeWidth="3" />
            {/* Kabuto helmet */}
            <path d="M36 38 C36 20 84 20 84 38 L88 45 L32 45 Z" fill="#1d3557" />
            {/* Golden crest */}
            <path d="M60 24 L45 10 L56 22 L60 12 L64 22 L75 10 L60 24 Z" fill="#f4a261" />
            {/* Katana */}
            <path d="M78 72 L112 34" stroke="#e5e7eb" strokeWidth="5" />
            <path d="M78 72 L112 34" stroke="#18181b" strokeWidth="2" />
            <rect x="72" y="70" width="12" height="5" rx="2" fill="#f4a261" transform="rotate(-42 78 72)" />
          </g>
        )}

        {fighter === "ninja" && (
          <g stroke="#18181b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            {/* Flowing scarf */}
            <path d="M40 56 C22 54 14 66 10 74 C22 76 32 70 42 66 Z" fill="#e63946" />
            {/* Suit */}
            <rect x="40" y="56" width="40" height="42" rx="12" fill="#1d3557" />
            <path d="M40 74 H80" stroke="#e63946" strokeWidth="5" />
            {/* Head & hood */}
            <circle cx="60" cy="38" r="19" fill="#1d3557" />
            {/* Face opening */}
            <rect x="45" y="31" width="30" height="12" rx="6" fill="#ffe5d9" />
            {/* Sharp eyes */}
            <circle cx="54" cy="37" r="2.2" fill="#18181b" stroke="none" />
            <circle cx="68" cy="37" r="2.2" fill="#18181b" stroke="none" />
            {/* Headband plate */}
            <rect x="48" y="22" width="24" height="6" rx="2" fill="#cbd5e1" />
            {/* Kunai */}
            <path d="M84 68 L110 58 L98 78 Z" fill="#cbd5e1" />
            <circle cx="80" cy="72" r="4" fill="none" stroke="#18181b" strokeWidth="3" />
          </g>
        )}

        {fighter === "onmyoji" && (
          <g stroke="#18181b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            {/* Robe */}
            <path d="M36 98 L44 56 H76 L86 98 Z" fill="#f8fafc" />
            <path d="M48 56 L60 74 L72 56" fill="#7c3aed" />
            <rect x="43" y="74" width="34" height="7" fill="#7c3aed" />
            {/* Head */}
            <circle cx="60" cy="40" r="17" fill="#ffe5d9" />
            {/* Calm eyes */}
            <path d="M52 40 Q55 37 58 40 M64 40 Q67 37 70 40" fill="none" stroke="#18181b" strokeWidth="2.5" />
            {/* Eboshi tall hat */}
            <path d="M44 30 C44 10 74 8 76 30 Z" fill="#18181b" />
            <path d="M44 28 H76" stroke="#f4a261" strokeWidth="3" />
            {/* Floating Ofuda talisman */}
            <g transform="translate(86, 46) rotate(12)">
              <rect x="0" y="0" width="20" height="32" rx="3" fill="#fef08a" />
              <path d="M10 6 V26 M5 12 H15 M6 20 H14" stroke="#e63946" strokeWidth="2.2" />
            </g>
          </g>
        )}

        {fighter === "ronin" && (
          <g stroke="#18181b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            {/* Haori coat */}
            <path d="M34 98 L42 56 H78 L86 98 Z" fill="#2a9d8f" />
            <path d="M52 56 V98 M68 56 V98" stroke="#18181b" strokeWidth="2.5" />
            <rect x="42" y="76" width="36" height="6" fill="#e9c46a" />
            {/* Head */}
            <circle cx="60" cy="44" r="16" fill="#ffe5d9" />
            {/* Eyes under hat */}
            <circle cx="55" cy="46" r="2" fill="#18181b" stroke="none" />
            <circle cx="67" cy="46" r="2" fill="#18181b" stroke="none" />
            {/* Wide Kasa straw hat */}
            <path d="M18 39 L60 16 L102 39 Z" fill="#e9c46a" />
            <path d="M18 39 Q60 46 102 39" fill="none" stroke="#18181b" strokeWidth="3" />
            {/* Odachi sword */}
            <path d="M78 76 L114 48" stroke="#e5e7eb" strokeWidth="5" />
            <path d="M78 76 L114 48" stroke="#18181b" strokeWidth="2" />
          </g>
        )}
      </svg>
    </div>
  );
}
