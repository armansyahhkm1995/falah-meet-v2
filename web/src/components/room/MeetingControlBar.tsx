"use client";

import { useState, type ReactNode } from "react";
import {
  Captions,
  Gauge,
  Hand,
  LayoutGrid,
  Maximize2,
  MessageSquareText,
  Minimize2,
  MonitorUp,
  MoreVertical,
  PhoneOff,
  Shapes,
  Smile,
  Users,
  type LucideIcon,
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

  // Safari iPhone tidak punya layar penuh untuk halaman.
  const canFullscreen = typeof document !== "undefined" && document.fullscreenEnabled;

  const openPanelFromMenu = (panel: MeetingPanel) => {
    setIsMoreMenuOpen(false);
    onTogglePanel(panel);
  };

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
    <footer className="flex shrink-0 items-center justify-evenly rounded-3xl border border-sky-100 bg-white/95 px-1 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_10px_30px_-12px_rgb(31_122_224/0.25)] backdrop-blur sm:justify-center sm:gap-3 md:px-4 md:py-3 xl:grid xl:grid-cols-[1fr_auto_1fr]">
      <div className="hidden items-center gap-3 xl:flex">
        <span className="text-sm font-medium text-slate-600 tabular-nums">{timeLabel}</span>
        <span aria-hidden className="h-5 w-px bg-sky-200" />
        <RoomCodeField roomCode={roomCode} isCompact />
      </div>

      <div role="toolbar" aria-label="Kontrol rapat" className="contents sm:flex sm:items-center sm:gap-1.5 md:gap-2">
        <DeviceControl source={Track.Source.Microphone} />
        <DeviceControl source={Track.Source.Camera} />
        <ControlButton
          label={isCaptionsEnabled ? "Matikan teks" : "Aktifkan teks"}
          tone={isCaptionsEnabled ? "active" : "neutral"}
          aria-pressed={isCaptionsEnabled}
          onClick={onToggleCaptions}
          className="hidden lg:inline-flex"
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
          className="hidden lg:inline-flex"
        >
          <MonitorUp />
        </ControlButton>
        <Popover>
          <PopoverTrigger render={<ControlButton label="Kirim emotikon" className="hidden sm:inline-flex" />}>
            <Smile />
          </PopoverTrigger>
          <PopoverContent side="top" sideOffset={12} className="w-auto flex-row gap-1 rounded-full p-1.5">
            <ReactionPicker onSendReaction={onSendReaction} />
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
          <PopoverContent side="top" sideOffset={12} className="w-[min(20rem,calc(100vw-1.5rem))] gap-1 rounded-2xl border-sky-100 p-2 shadow-xl shadow-sky-900/10 lg:w-60">
            <div className="flex justify-between border-b border-sky-50 pb-2 sm:hidden">
              <ReactionPicker onSendReaction={onSendReaction} />
            </div>
            <div className="grid grid-cols-3 gap-1.5 py-1 lg:hidden">
              <MenuTile icon={Shapes} label="Aktivitas" className="sm:hidden" onClick={() => openPanelFromMenu(MEETING_PANEL.ACTIVITIES)} />
              <MenuTile icon={Users} label="Peserta" className="sm:hidden" onClick={() => openPanelFromMenu(MEETING_PANEL.PARTICIPANTS)} />
              <MenuTile
                icon={Captions}
                label="Teks"
                isActive={isCaptionsEnabled}
                onClick={() => {
                  setIsMoreMenuOpen(false);
                  onToggleCaptions();
                }}
              />
              {canShareScreen && (
                <MenuTile
                  icon={MonitorUp}
                  label="Presentasi"
                  isActive={isSharing}
                  onClick={() => {
                    setIsMoreMenuOpen(false);
                    void toggleScreenShare();
                  }}
                />
              )}
              <MenuTile icon={Gauge} label="Kualitas video" onClick={() => openPanelFromMenu(MEETING_PANEL.SETTINGS)} />
            </div>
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
            {canFullscreen && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleToggleFullscreen}
              className="h-10 w-full justify-start gap-3 rounded-xl px-3 text-slate-700 hover:bg-sky-50 hover:text-primary"
            >
              {isFullscreen ? <Minimize2 aria-hidden className="size-4 text-primary" /> : <Maximize2 aria-hidden className="size-4 text-primary" />}
              {isFullscreen ? "Keluar layar penuh" : "Layar penuh"}
            </Button>
            )}
          </PopoverContent>
        </Popover>
        <ControlButton label="Keluar dari rapat" tone="danger" onClick={onLeave} className="md:w-16">
          <PhoneOff />
        </ControlButton>
      </div>

      <div role="toolbar" aria-label="Alat rapat" className="contents sm:flex sm:items-center sm:gap-1.5 md:gap-2 xl:justify-end">
        <PanelButton panel={MEETING_PANEL.PARTICIPANTS} label="Peserta" className="hidden sm:flex" count={participantCount} activePanel={activePanel} onTogglePanel={onTogglePanel}>
          <Users />
        </PanelButton>
        <PanelButton panel={MEETING_PANEL.CHAT} label="Percakapan" count={unreadMessageCount} activePanel={activePanel} onTogglePanel={onTogglePanel} isCountHighlighted>
          <MessageSquareText />
        </PanelButton>
        <PanelButton panel={MEETING_PANEL.ACTIVITIES} label="Aktivitas" className="hidden sm:flex" count={0} activePanel={activePanel} onTogglePanel={onTogglePanel}>
          <Shapes />
        </PanelButton>
        <PanelButton panel={MEETING_PANEL.SETTINGS} label="Kualitas video" className="hidden lg:flex" count={0} activePanel={activePanel} onTogglePanel={onTogglePanel}>
          <Gauge />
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
  className?: string;
  onTogglePanel: (panel: MeetingPanel) => void;
  children: ReactNode;
};

function PanelButton({ panel, label, count, activePanel, isCountHighlighted = false, className, onTogglePanel, children }: PanelButtonProps) {
  const isOpen = activePanel === panel;
  return (
    <span className={cn("relative flex", className)}>
      <ControlButton
        label={label}
        tone={isOpen ? "active" : "neutral"}
        aria-pressed={isOpen}
        onClick={() => onTogglePanel(panel)}
        className="md:rounded-2xl"
      >
        {children}
      </ControlButton>
      <CountBadge count={count} isHighlighted={isCountHighlighted} />
    </span>
  );
}

function CountBadge({ count, isHighlighted = false }: { count: number; isHighlighted?: boolean }) {
  if (count <= 0) return null;
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[0.65rem] font-semibold text-white ring-2 ring-white",
        isHighlighted ? "bg-red-500" : "bg-primary",
      )}
    >
      {formatBadgeCount(count)}
    </span>
  );
}

function ReactionPicker({ onSendReaction }: { onSendReaction: (emoji: ReactionEmoji) => void }) {
  return REACTION_EMOJIS.map((emoji) => (
    <button
      key={emoji}
      type="button"
      aria-label={`Kirim ${emoji}`}
      onClick={() => onSendReaction(emoji)}
      className="flex size-10 min-w-0 cursor-pointer items-center justify-center rounded-full text-2xl transition-transform hover:scale-125 hover:bg-sky-50"
    >
      {emoji}
    </button>
  ));
}

type MenuTileProps = { icon: LucideIcon; label: string; isActive?: boolean; className?: string; onClick: () => void };

/// Kotak ikon + nama di menu "Opsi lainnya" untuk tombol yang tidak muat di layar sempit.
function MenuTile({ icon: Icon, label, isActive = false, className, onClick }: MenuTileProps) {
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onClick}
      className={cn(
        "relative flex min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-xs font-medium transition-colors",
        isActive ? "bg-primary/10 text-primary" : "bg-sky-50/70 text-slate-700 hover:bg-sky-100",
        className,
      )}
    >
      <Icon aria-hidden className="size-5 text-primary" />
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}
