"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import {
  useChat,
  useDataChannel,
  useLocalParticipant,
  useMediaDeviceSelect,
  useParticipantAttribute,
  usePersistentUserChoices,
  useTrackToggle,
} from "@livekit/components-react";
import { LocalVideoTrack, Track, type Participant } from "livekit-client";
import { isMediaSupported } from "@/hooks/useMediaPreview";
import {
  ATTRIBUTE_TRUE,
  HAND_RAISED_ATTRIBUTE,
  REACTION_EMOJIS,
  REACTION_TOPIC,
  buildRoomLink,
  getSavedVideoQuality,
  getVideoResolution,
  saveVideoQuality,
  MEETING_PANEL,
  type MeetingPanel,
  type ReactionEmoji,
  type VideoQuality,
} from "@/lib/meeting";

const MOBILE_MEDIA_QUERY = "(max-width: 767px)";
const COPY_FEEDBACK_MS = 2000;

const subscribeToMobileQuery = (onChange: () => void) => {
  const mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
};

/// true di layar < 768px. Ruang rapat hanya dirender di client, jadi nilai server tidak dipakai.
export function useIsMobile() {
  return useSyncExternalStore(
    subscribeToMobileQuery,
    () => window.matchMedia(MOBILE_MEDIA_QUERY).matches,
    () => false,
  );
}

export function useCopyRoomLink(roomCode: string) {
  const [isCopied, setIsCopied] = useState(false);

  const copyRoomLink = async () => {
    await navigator.clipboard.writeText(buildRoomLink(roomCode));
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), COPY_FEEDBACK_MS);
  };

  return { isCopied, copyRoomLink };
}

export function useIsHandRaised(participant?: Participant) {
  return useParticipantAttribute(HAND_RAISED_ATTRIBUTE, { participant }) === ATTRIBUTE_TRUE;
}

/// Status angkat tangan disimpan di atribut peserta, sehingga peserta yang baru masuk juga melihatnya.
export function useRaiseHand() {
  const { localParticipant } = useLocalParticipant();
  const isHandRaised = useIsHandRaised(localParticipant);

  const toggleHand = () =>
    localParticipant.setAttributes({ [HAND_RAISED_ATTRIBUTE]: isHandRaised ? "" : ATTRIBUTE_TRUE });

  return { isHandRaised, toggleHand };
}

export type FloatingReaction = { id: string; emoji: ReactionEmoji; senderName: string };

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();
const isReactionEmoji = (value: string): value is ReactionEmoji => REACTION_EMOJIS.some((emoji) => emoji === value);

/// Emotikon dikirim lewat data channel LiveKit (tidak disimpan). Item hilang sendiri setelah
/// animasinya selesai (`removeReaction` dipanggil dari onAnimationEnd).
export function useMeetingReactions() {
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  // Bukan crypto.randomUUID: fungsi itu tidak ada di http://<IP> (uji LAN).
  const reactionCounterRef = useRef(0);

  const addReaction = (emoji: ReactionEmoji, senderName: string) => {
    reactionCounterRef.current += 1;
    const reactionId = String(reactionCounterRef.current);
    setReactions((current) => [...current, { id: reactionId, emoji, senderName }]);
  };

  const { send } = useDataChannel(REACTION_TOPIC, (message) => {
    const emoji = textDecoder.decode(message.payload);
    if (isReactionEmoji(emoji)) addReaction(emoji, message.from?.name || "Peserta");
  });

  const sendReaction = async (emoji: ReactionEmoji) => {
    addReaction(emoji, "Kamu");
    await send(textEncoder.encode(emoji), { reliable: false, topic: REACTION_TOPIC });
  };

  const removeReaction = (reactionId: string) =>
    setReactions((current) => current.filter((reaction) => reaction.id !== reactionId));

  return { reactions, sendReaction, removeReaction };
}

/// Kualitas kamera sendiri. Diterapkan langsung ke kamera yang sedang menyala dan dipakai lagi saat
/// bergabung (lihat `videoCaptureDefaults` di RoomView).
export function useVideoQuality() {
  const [videoQuality, setVideoQuality] = useState<VideoQuality>(getSavedVideoQuality);
  const { cameraTrack: cameraPublication } = useLocalParticipant();

  const changeVideoQuality = async (quality: VideoQuality) => {
    setVideoQuality(quality);
    saveVideoQuality(quality);
    const cameraTrack = cameraPublication?.videoTrack;
    if (!(cameraTrack instanceof LocalVideoTrack)) return;
    const { deviceId } = cameraTrack.mediaStreamTrack.getSettings();
    await cameraTrack.restartTrack({ resolution: getVideoResolution(quality), deviceId });
  };

  return { videoQuality, changeVideoQuality };
}

export type DeviceSource = typeof Track.Source.Microphone | typeof Track.Source.Camera;

const DEVICE_KIND: Record<DeviceSource, MediaDeviceKind> = {
  [Track.Source.Microphone]: "audioinput",
  [Track.Source.Camera]: "videoinput",
};

/// Nyala/mati mikrofon atau kamera + pilihan perangkatnya. Pilihan perangkat disimpan LiveKit di
/// localStorage sehingga dipakai lagi di layar pra-gabung.
export function useDeviceControl(source: DeviceSource) {
  const { enabled: isEnabled, pending: isPending, toggle } = useTrackToggle({ source });
  const { devices, activeDeviceId, setActiveMediaDevice } = useMediaDeviceSelect({ kind: DEVICE_KIND[source] });
  const { saveAudioInputDeviceId, saveVideoInputDeviceId } = usePersistentUserChoices({ preventSave: false });

  const selectDevice = async (deviceId: string) => {
    await setActiveMediaDevice(deviceId);
    if (source === Track.Source.Microphone) saveAudioInputDeviceId(deviceId);
    else saveVideoInputDeviceId(deviceId);
  };

  return {
    isEnabled,
    isPending,
    isSupported: isMediaSupported(),
    devices,
    activeDeviceId,
    toggleDevice: () => toggle(),
    selectDevice,
  };
}

// HP umumnya tidak punya getDisplayMedia, jadi tombol presentasi disembunyikan di sana.
const canShareScreen = () => typeof navigator !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia;

export function useScreenShare() {
  const { enabled: isSharing, pending: isPending, toggle } = useTrackToggle({
    source: Track.Source.ScreenShare,
    captureOptions: { audio: true },
  });
  return { isSharing, isPending, isSupported: canShareScreen(), toggleScreenShare: () => toggle() };
}

/// Panel samping + chat. Chat disimpan di sini (komponen yang selalu terpasang) agar riwayatnya
/// tidak hilang saat panel ditutup, dan agar jumlah pesan belum dibaca bisa dihitung.
export function useMeetingPanels() {
  const [activePanel, setActivePanel] = useState<MeetingPanel | null>(null);
  const [seenMessageCount, setSeenMessageCount] = useState(0);
  const chat = useChat();

  const isChatOpen = activePanel === MEETING_PANEL.CHAT;
  const unreadMessageCount = isChatOpen ? 0 : chat.chatMessages.length - seenMessageCount;

  const openPanel = (panel: MeetingPanel | null) => {
    if (isChatOpen || panel === MEETING_PANEL.CHAT) setSeenMessageCount(chat.chatMessages.length);
    setActivePanel(panel);
  };

  const togglePanel = (panel: MeetingPanel) => openPanel(activePanel === panel ? null : panel);

  return { activePanel, togglePanel, closePanel: () => openPanel(null), unreadMessageCount, chat };
}
