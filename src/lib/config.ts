import type { FighterId, JlptLevel } from "./types";

export const API_BASE = (
  process.env.NEXT_PUBLIC_BATTLE_API_URL || "http://localhost:3011"
).replace(/\/+$/, "");

export const WS_BASE = (
  process.env.NEXT_PUBLIC_BATTLE_WS_URL || "ws://localhost:3011"
).replace(/\/+$/, "");

export const STORAGE_KEYS = {
  userId: "nihongo_battle_uid",
  name: "nihongo_battle_name",
  level: "nihongo_battle_level",
  fighter: "nihongo_battle_fighter",
  soundMuted: "nihongo_battle_muted",
  soundVolume: "nihongo_battle_volume",
};

export interface FighterMeta {
  id: FighterId;
  nameVi: string;
  titleJp: string;
  weapon: string;
  attackDesc: string;
  finisherNameVi: string;
  finisherKanji: string;
  accent: string;
  bgTint: string;
}

export const FIGHTERS: FighterMeta[] = [
  {
    id: "samurai",
    nameVi: "Võ sĩ đạo",
    titleJp: "侍",
    weapon: "Katana",
    attackDesc: "Trảm kích huyết kiếm",
    finisherNameVi: "Nhất Kiếm Đoạn Sơn",
    finisherKanji: "一閃・斬",
    accent: "#e63946",
    bgTint: "#fde8ea",
  },
  {
    id: "ninja",
    nameVi: "Nhẫn giả",
    titleJp: "忍",
    weapon: "Kunai & Shuriken",
    attackDesc: "Phi tiêu liên hoàn",
    finisherNameVi: "Ảnh Phân Thân · Loạn Vũ",
    finisherKanji: "影分身・乱舞",
    accent: "#1d3557",
    bgTint: "#e6eef8",
  },
  {
    id: "onmyoji",
    nameVi: "Âm dương sư",
    titleJp: "陰",
    weapon: "Linh phù",
    attackDesc: "Phong ấn ngũ mang & Lôi phù",
    finisherNameVi: "Âm Dương Phong Ấn · Thiên Lôi",
    finisherKanji: "陰陽封印・天雷",
    accent: "#7c3aed",
    bgTint: "#f1e8fe",
  },
  {
    id: "ronin",
    nameVi: "Lãng khách",
    titleJp: "浪",
    weapon: "Odachi",
    attackDesc: "Nguyệt khí phong trảm",
    finisherNameVi: "Nguyệt Lãng Trảm",
    finisherKanji: "月浪斬",
    accent: "#2a9d8f",
    bgTint: "#e5f6f4",
  },
];

export const FIGHTER_MAP: Record<FighterId, FighterMeta> = FIGHTERS.reduce(
  (acc, f) => {
    acc[f.id] = f;
    return acc;
  },
  {} as Record<FighterId, FighterMeta>
);

export interface LevelMeta {
  id: JlptLevel;
  label: string;
  subtitle: string;
  badgeColor: string;
}

export const JLPT_LEVELS: LevelMeta[] = [
  {
    id: "N5",
    label: "JLPT N5",
    subtitle: "Nhập môn · Từ vựng cơ bản",
    badgeColor: "#2a9d8f",
  },
  {
    id: "N4",
    label: "JLPT N4",
    subtitle: "Sơ cấp · Giao tiếp hằng ngày",
    badgeColor: "#3b82f6",
  },
  {
    id: "N3",
    label: "JLPT N3",
    subtitle: "Trung cấp · Đời sống & công việc",
    badgeColor: "#f59e0b",
  },
  {
    id: "N2",
    label: "JLPT N2",
    subtitle: "Trung cao cấp · Tin tức & xã hội",
    badgeColor: "#f97316",
  },
  {
    id: "N1",
    label: "JLPT N1",
    subtitle: "Cao cấp · Học thuật & chuyên sâu",
    badgeColor: "#e63946",
  },
];
