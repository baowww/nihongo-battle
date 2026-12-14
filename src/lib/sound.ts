"use client";

import { STORAGE_KEYS } from "./config";
import type { FighterId } from "./types";

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.55;
  private initialized = false;

  private ensureInit() {
    if (typeof window === "undefined") return;
    if (!this.initialized) {
      this.initialized = true;
      this.muted = window.localStorage.getItem(STORAGE_KEYS.soundMuted) === "1";
      const storedVol = window.localStorage.getItem(STORAGE_KEYS.soundVolume);
      if (storedVol) {
        const parsed = Number(storedVol);
        if (!Number.isNaN(parsed)) this.volume = Math.max(0, Math.min(1, parsed));
      }
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  isMuted(): boolean {
    if (typeof window !== "undefined" && !this.initialized) {
      this.muted = window.localStorage.getItem(STORAGE_KEYS.soundMuted) === "1";
    }
    return this.muted;
  }

  getVolume(): number {
    return this.volume;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEYS.soundMuted, muted ? "1" : "0");
    }
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEYS.soundVolume, String(this.volume));
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = "triangle",
    gainScale = 0.35,
    delay = 0
  ) {
    if (this.muted) return;
    this.ensureInit();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    const peak = Math.max(0.001, this.volume * gainScale);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(520, 620, 0.05, "sine", 0.18);
  }

  playCountdown(go = false) {
    if (go) {
      this.playTone(880, 1175, 0.22, "triangle", 0.35);
    } else {
      this.playTone(440, 440, 0.12, "square", 0.2);
    }
  }

  playSlash(combo = 1) {
    const pitchBoost = Math.min(combo, 6) * 55;
    this.playTone(720 + pitchBoost, 220, 0.14, "sawtooth", 0.26);
    this.playTone(523 + pitchBoost, 784 + pitchBoost, 0.16, "triangle", 0.28, 0.04);
  }

  playWeaponHit(fighter: FighterId, combo = 1) {
    const boost = Math.min(combo, 5) * 45;
    if (fighter === "samurai") {
      // Sharp katana steel slice + metallic ring
      this.playTone(1350 + boost, 260, 0.14, "sawtooth", 0.28);
      this.playTone(980 + boost, 1480 + boost, 0.12, "triangle", 0.22, 0.03);
    } else if (fighter === "ninja") {
      // Fast double shuriken zip
      this.playTone(1100 + boost, 480, 0.08, "sine", 0.26);
      this.playTone(1320 + boost, 520, 0.09, "triangle", 0.26, 0.07);
      if (combo >= 3) {
        this.playTone(1560 + boost, 600, 0.09, "triangle", 0.26, 0.13);
      }
    } else if (fighter === "onmyoji") {
      // Mystical bell chime + arcane thunder crackle
      this.playTone(880 + boost, 1320 + boost, 0.18, "sine", 0.26);
      this.playTone(260, 95, 0.2, "sawtooth", 0.24, 0.06);
    } else {
      // Ronin heavy Odachi crescent wind sweep
      this.playTone(480 + boost, 180, 0.22, "sawtooth", 0.28);
      this.playTone(660 + boost, 990 + boost, 0.18, "triangle", 0.22, 0.05);
    }
  }

  playFinisher(fighter: FighterId) {
    if (fighter === "samurai") {
      // Dramatic iaijutsu draw + thunderous slash
      this.playTone(1600, 320, 0.35, "sawtooth", 0.4);
      this.playTone(220, 65, 0.5, "square", 0.35, 0.1);
      this.playTone(1174, 1760, 0.3, "triangle", 0.3, 0.2);
    } else if (fighter === "ninja") {
      // Rapid shadow flurry
      [0, 0.07, 0.14, 0.21, 0.28].forEach((d, idx) => {
        this.playTone(900 + idx * 140, 320, 0.1, "sawtooth", 0.3, d);
      });
      this.playTone(180, 55, 0.42, "square", 0.36, 0.34);
    } else if (fighter === "onmyoji") {
      // Bell resonance + giant lightning strike
      this.playTone(1046, 1568, 0.25, "sine", 0.34);
      this.playTone(320, 60, 0.55, "sawtooth", 0.42, 0.14);
      this.playTone(640, 120, 0.4, "square", 0.26, 0.2);
    } else {
      // Deep crescent moon gale
      this.playTone(540, 120, 0.45, "sawtooth", 0.4);
      this.playTone(392, 784, 0.35, "triangle", 0.32, 0.12);
      this.playTone(160, 52, 0.48, "square", 0.34, 0.24);
    }
  }

  playHitTaken() {
    this.playTone(210, 85, 0.22, "sawtooth", 0.32);
  }

  playKO() {
    this.playTone(180, 55, 0.45, "sawtooth", 0.45);
    this.playTone(440, 110, 0.35, "square", 0.25, 0.06);
  }

  playVictory() {
    // Japanese pentatonic victory fanfare
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.22, "triangle", 0.32, idx * 0.09);
    });
  }

  playDefeat() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.96, 0.25, "sine", 0.28, idx * 0.12);
    });
  }
}

export const sound = new SoundEngine();
