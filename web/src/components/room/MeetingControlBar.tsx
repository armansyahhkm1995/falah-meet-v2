"use client";

import { useState, type ReactNode } from "react";
import {
  Captions,
  Hand,
  Info,
  LayoutGrid,
  Maximize2,
  MessageSquareText,
  Minimize2,
  MonitorUp,
  MoreVertical,
  PhoneOff,
  Settings,
  Shapes,
  Smile,
  Users,
} from "lucide-react";
import { Track } from "livekit-client";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ControlButton } from "@/components/room/ControlButton";
import { DeviceControl } from "@/components/room/DeviceControl";
import { RoomCodeField } from "@/components/room/RoomCodeField";
import { useLiveClock } from "@/hooks/useLiveClock";
import { useScreenShare } from "@/hooks/useMeetingRoom";
import { cn } from "@/lib/utils";
import {
  MEETING_LAYOUT_LABELS,
  MEETING_PANEL,
  REACTION_EMOJIS,
  type MeetingLayout,
  type MeetingPanel,
  type ReactionEmoji,
} from "@/lib/meeting";

type MeetingControlBarProps = {
  roomCode: string;
  activePanel: MeetingPanel | null;
  layout: MeetingLayout;
  participantCount: number;
  unreadMessageCount: number;
  isHandRaised: boolean;
  isCaptionsEnabled: boolean;
  onTogglePanel: (panel: MeetingPanel) => void;
  onCycleLayout: () => void;
  onToggleHand: () => void;
  onToggleCaptions: () => void;
  onSendReaction: (emoji: ReactionEmoji) => void;
  onLeave: () => void;
};

const MAX_BADGE_COUNT = 99;
const formatBadgeCount = (count: number) => (count > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : String(count));

/// Bar bawah ruang rapat: jam & kode ruangan (kiri), kontrol media (tengah), alat rapat (kanan).
export function MeetingControlBar({
  roomCode,
  activePanel,
  layout,
  participantCount,
  unreadMessageCount,
  isHandRaised,
  isCaptionsEnabled,
  onTogglePanel,
  onCycleLayout,
  onToggleHand,
  onToggleCaptions,
  onSendReaction,
  onLeave,
}: MeetingControlBarProps) {
  const { isSharing, isPending: isScreenSharePending, isSupported: canShareScreen, toggleScreenShare } = useScreenShare();
  const { timeLabel } = useLiveClock();
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(() => typeof document !== "undefined" && Boolean(document.fullscreenElement));

  const handleToggleFullscreen = async () => {
    setIsMoreMenuOpen(false);
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      setIsFullscreen(true);
      return;
    }
    await document.exitFullscreen();
    setIsFullscreen(false);
  };

  return (
    <footer className="flex items-center justify-center gap-3 rounded-3xl border border-sky-100 bg-white/95 px-2 py-2 shadow-[0_10px_30px_-12px_rgb(31_122_224/0.25)] backdrop-blur md:grid md:grid-cols-[1fr_auto_1fr] md:px-4 md:py-3">
      <div className="hidden items-center gap-3 md:flex">
        <span className="text-sm font-medium text-slate-600 tabular-nums">{timeLabel}</span>
        <span aria-hidden className="h-5 w-px bg-sky-200" />
        <RoomCodeField roomCode={roomCode} isCompact />
      </div>

      <div role="toolbar" aria-label="Kontrol rapat" className="flex items-center gap-1 md:gap-2">
        <DeviceControl source={Track.Source.Microphone} />
        <DeviceControl source={Track.Source.Camera} />
        <ControlButton
          label={isCaptionsEnabled ? "Matikan teks" : "Aktifkan teks"}
          tone={isCaptionsEnabled ? "active" : "neutral"}
          aria-pressed={isCaptionsEnabled}
          onClick={onToggleCaptions}
        >
          <Captions />
        </ControlButton>
        <ControlButton
          label={
            !canShareScreen
              ? "Berbagi layar butuh HTTPS atau localhost"
              : isSharing
                ? "Hentikan presentasi"
                : "Presentasikan layar"
          }
          tone={isSharing ? "active" : "neutral"}
          aria-pressed={isSharing}
          disabled={isScreenSharePending || !canShareScreen}
          onClick={toggleScreenShare}
        >
          <MonitorUp />
        </ControlButton>
        <Popover>
          <PopoverTrigger render={<ControlButton label="Kirim emotikon" />}>
            <Smile />
          </PopoverTrigger>
          <PopoverContent side="top" sideOffset={12} className="w-auto flex-row gap-1 rounded-full p-1.5">
            {REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={`Kirim ${emoji}`}
                onClick={() => onSendReaction(emoji)}
                className="flex size-10 cursor-pointer items-center justify-center rounded-full text-2xl transition-transform hover:scale-125 hover:bg-sky-50"
              >
                {emoji}
              </button>
            ))}
          </PopoverContent>
        </Popover>
        <ControlButton
          label={isHandRaised ? "Turunkan tangan" : "Angkat tangan"}
          tone={isHandRaised ? "active" : "neutral"}
          aria-pressed={isHandRaised}
          onClick={onToggleHand}
          className={isHandRaised ? "bg-amber-100 text-amber-700 hover:bg-amber-200 hover:text-amber-800" : undefined}
        >
          <Hand />
        </ControlButton>
        <Popover open={isMoreMenuOpen} onOpenChange={setIsMoreMenuOpen}>
          <PopoverTrigger render={<ControlButton label="Opsi lainnya" />}>
            <MoreVertical />
          </PopoverTrigger>
          <PopoverContent side="top" sideOffset={12} className="w-60 gap-1 rounded-2xl border-sky-100 p-2 shadow-xl shadow-sky-900/10">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                onCycleLayout();
                setIsMoreMenuOpen(false);
              }}
              className="h-10 w-full justify-start gap-3 rounded-xl px-3 text-slate-700 hover:bg-sky-50 hover:text-primary"
            >
              <LayoutGrid aria-hidden className="size-4 text-primary" />
              Tata letak: {MEETING_LAYOUT_LABELS[layout]}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={handleToggleFullscreen}
              className="h-10 w-full justify-start gap-3 rounded-xl px-3 text-slate-700 hover:bg-sky-50 hover:text-primary"
            >
              {isFullscreen ? <Minimize2 aria-hidden className="size-4 text-primary" /> : <Maximize2 aria-hidden className="size-4 text-primary" />}
              {isFullscreen ? "Keluar layar penuh" : "Layar penuh"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                onTogglePanel(MEETING_PANEL.SETTINGS);
                setIsMoreMenuOpen(false);
              }}
              className="h-10 w-full justify-start gap-3 rounded-xl px-3 text-slate-700 hover:bg-sky-50 hover:text-primary"
            >
              <Settings aria-hidden className="size-4 text-primary" />
              Pengaturan
            </Button>
          </PopoverContent>
        </Popover>
        <ControlButton label="Keluar dari rapat" tone="danger" onClick={onLeave} className="md:w-16">
          <PhoneOff />
        </ControlButton>
      </div>

      <div role="toolbar" aria-label="Alat rapat" className="flex items-center gap-1 md:justify-end md:gap-2">
        <PanelButton panel={MEETING_PANEL.DETAILS} label="Detail rapat" count={0} activePanel={activePanel} onTogglePanel={onTogglePanel}>
          <Info />
        </PanelButton>
        <PanelButton panel={MEETING_PANEL.PARTICIPANTS} label="Peserta" count={participantCount} activePanel={activePanel} onTogglePanel={onTogglePanel}>
          <Users />
        </PanelButton>
        <PanelButton panel={MEETING_PANEL.CHAT} label="Percakapan" count={unreadMessageCount} activePanel={activePanel} onTogglePanel={onTogglePanel} isCountHighlighted>
          <MessageSquareText />
        </PanelButton>
        <PanelButton panel={MEETING_PANEL.ACTIVITIES} label="Aktivitas" count={0} activePanel={activePanel} onTogglePanel={onTogglePanel}>
          <Shapes />
        </PanelButton>
        <PanelButton panel={MEETING_PANEL.SETTINGS} label="Pengaturan" count={0} activePanel={activePanel} onTogglePanel={onTogglePanel}>
          <Settings />
        </PanelButton>
      </div>
    </footer>
  );
}

type PanelButtonProps = {
  panel: MeetingPanel;
  label: string;
  count: number;
  activePanel: MeetingPanel | null;
  isCountHighlighted?: boolean;
  onTogglePanel: (panel: MeetingPanel) => void;
  children: ReactNode;
};

function PanelButton({ panel, label, count, activePanel, isCountHighlighted = false, onTogglePanel, children }: PanelButtonProps) {
  const isOpen = activePanel === panel;
  return (
    <span className="relative">
      <ControlButton
        label={label}
        tone={isOpen ? "active" : "neutral"}
        aria-pressed={isOpen}
        onClick={() => onTogglePanel(panel)}
        className="md:rounded-2xl"
      >
        {children}
      </ControlButton>
      {count > 0 && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[0.65rem] font-semibold text-white ring-2 ring-white",
            isCountHighlighted ? "bg-red-500" : "bg-primary",
          )}
        >
          {formatBadgeCount(count)}
        </span>
      )}
    </span>
  );
}
