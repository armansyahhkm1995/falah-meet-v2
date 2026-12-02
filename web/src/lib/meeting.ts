import { VideoPresets, type VideoResolution } from "livekit-client";

/// Panel samping di ruang rapat. Satu panel terbuka pada satu waktu.
export const MEETING_PANEL = {
  DETAILS: "details",
  PARTICIPANTS: "participants",
  CHAT: "chat",
  ACTIVITIES: "activities",
  SETTINGS: "settings",
} as const;
export type MeetingPanel = (typeof MEETING_PANEL)[keyof typeof MEETING_PANEL];

export const MEETING_PANEL_TITLES: Record<MeetingPanel, string> = {
  details: "Detail rapat",
  participants: "Peserta",
  chat: "Percakapan",
  activities: "Aktivitas",
  settings: "Pengaturan",
};

export const MEETING_LAYOUT = {
  AUTO: "auto",
  SPOTLIGHT: "spotlight",
  SIDEBAR: "sidebar",
} as const;
export type MeetingLayout = (typeof MEETING_LAYOUT)[keyof typeof MEETING_LAYOUT];

export const MEETING_LAYOUT_LABELS: Record<MeetingLayout, string> = {
  auto: "Otomatis",
  spotlight: "Sorotan",
  sidebar: "Bilah samping",
};

export const MEETING_LAYOUT_ORDER: MeetingLayout[] = [
  MEETING_LAYOUT.AUTO,
  MEETING_LAYOUT.SPOTLIGHT,
  MEETING_LAYOUT.SIDEBAR,
];

export const REACTION_EMOJIS = ["👍", "👏", "😂", "😮", "❤️", "🎉"] as const;
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];
export const REACTION_TOPIC = "vmeet-reaction";

export const HAND_RAISED_ATTRIBUTE = "handRaised";
export const ATTRIBUTE_TRUE = "true";

/// Kualitas video yang dikirim kamera sendiri. Disimpan agar dipakai lagi saat bergabung.
export const VIDEO_QUALITY = {
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
} as const;
export type VideoQuality = (typeof VIDEO_QUALITY)[keyof typeof VIDEO_QUALITY];

export const VIDEO_QUALITY_OPTIONS: { id: VideoQuality; label: string; description: string; resolution: VideoResolution }[] = [
  { id: "high", label: "Tinggi", description: "720p, butuh koneksi stabil", resolution: VideoPresets.h720.resolution },
  { id: "medium", label: "Sedang", description: "360p, seimbang", resolution: VideoPresets.h360.resolution },
  { id: "low", label: "Rendah", description: "180p, hemat kuota", resolution: VideoPresets.h180.resolution },
];

const VIDEO_QUALITY_STORAGE_KEY = "vmeet-video-quality";

const isVideoQuality = (value: unknown): value is VideoQuality =>
  VIDEO_QUALITY_OPTIONS.some((option) => option.id === value);

export const getSavedVideoQuality = (): VideoQuality => {
  const savedValue = localStorage.getItem(VIDEO_QUALITY_STORAGE_KEY);
  return isVideoQuality(savedValue) ? savedValue : VIDEO_QUALITY.HIGH;
};

export const saveVideoQuality = (quality: VideoQuality) => localStorage.setItem(VIDEO_QUALITY_STORAGE_KEY, quality);

export const getVideoResolution = (quality: VideoQuality) =>
  VIDEO_QUALITY_OPTIONS.find((option) => option.id === quality)?.resolution ?? VideoPresets.h720.resolution;

/// "Muhammad Faiz Rizky" -> "MF". Nama kosong -> "?".
export const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("") || "?";

export const buildRoomLink = (roomCode: string) => `${window.location.origin}/${roomCode}`;

export const formatChatTime = (timestamp: number) =>
  new Date(timestamp).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

export const getParticipantPicture = (metadata?: string): string | null => {
  if (!metadata) return null;
  try {
    const parsed: unknown = JSON.parse(metadata);
    if (typeof parsed === "object" && parsed !== null && "picture" in parsed && typeof parsed.picture === "string") {
      return parsed.picture;
    }
    return null;
  } catch {
    return null;
  }
};
