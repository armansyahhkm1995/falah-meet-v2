"use client";

import { useState } from "react";
import { CalendarDays, Check, Copy, Link2, Plus } from "lucide-react";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Video as videoLight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useCopyRoomLink } from "@/hooks/useMeetingRoom";
import { buildRoomLink } from "@/lib/meeting";

const buildGoogleCalendarUrl = (roomLink: string) => {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Rapat Vmeet",
    details: `Gabung rapat Vmeet melalui tautan berikut:\n${roomLink}`,
    location: roomLink,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

type NewMeetingMenuProps = {
  isPending: boolean;
  onCreateInstant: () => void;
  onCreateForLater: () => Promise<string>;
  onStartRoom: (code: string) => void;
};

/// Tombol "Rapat baru" dengan menu pilihan rapat instan atau buat tautan untuk nanti.
export function NewMeetingMenu({ isPending, onCreateInstant, onCreateForLater, onStartRoom }: NewMeetingMenuProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [laterRoomCode, setLaterRoomCode] = useState<string | null>(null);

  const handleSelectInstant = () => {
    setIsMenuOpen(false);
    onCreateInstant();
  };

  const handleSelectLater = async () => {
    setIsMenuOpen(false);
    const code = await onCreateForLater();
    setLaterRoomCode(code);
  };

  const handleSelectCalendar = async () => {
    setIsMenuOpen(false);
    const code = await onCreateForLater();
    const calendarUrl = buildGoogleCalendarUrl(buildRoomLink(code));
    window.open(calendarUrl, "_blank", "noopener,noreferrer");
  };

  const handleStartLaterRoom = () => {
    if (!laterRoomCode) return;
    const targetCode = laterRoomCode;
    setLaterRoomCode(null);
    onStartRoom(targetCode);
  };

  return (
    <>
      <Popover open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              size="lg"
              disabled={isPending}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              className="h-11 gap-2 rounded-full px-5"
            >
              <AnimatedIcon icon={videoLight} size={20} isHovered={isHovered} color="#ffffff" />
              {isPending ? "Membuat..." : "Rapat baru"}
            </Button>
          }
        />
        <PopoverContent align="start" sideOffset={8} className="w-72 gap-1 rounded-2xl border-sky-100 p-2 shadow-xl shadow-sky-900/10">
          <Button
            type="button"
            variant="ghost"
            disabled={isPending}
            onClick={handleSelectLater}
            className="h-10 w-full justify-start gap-3 rounded-xl px-3 text-slate-700 hover:bg-sky-50 hover:text-primary"
          >
            <Link2 aria-hidden className="size-4 text-primary" />
            Buat rapat untuk nanti
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={isPending}
            onClick={handleSelectInstant}
            className="h-10 w-full justify-start gap-3 rounded-xl px-3 text-slate-700 hover:bg-sky-50 hover:text-primary"
          >
            <Plus aria-hidden className="size-4 text-primary" />
            Mulai rapat instan
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={isPending}
            onClick={handleSelectCalendar}
            className="h-10 w-full justify-start gap-3 rounded-xl px-3 text-slate-700 hover:bg-sky-50 hover:text-primary"
          >
            <CalendarDays aria-hidden className="size-4 text-primary" />
            Jadwalkan di Kalender
          </Button>
        </PopoverContent>
      </Popover>

      {laterRoomCode && (
        <LaterMeetingDialog
          roomCode={laterRoomCode}
          onClose={() => setLaterRoomCode(null)}
          onStartRoom={handleStartLaterRoom}
        />
      )}
    </>
  );
}

type LaterMeetingDialogProps = {
  roomCode: string;
  onClose: () => void;
  onStartRoom: () => void;
};

function LaterMeetingDialog({ roomCode, onClose, onStartRoom }: LaterMeetingDialogProps) {
  const { isCopied, copyRoomLink } = useCopyRoomLink(roomCode);
  const roomLink = buildRoomLink(roomCode);

  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="flex flex-col gap-4 rounded-3xl p-6 sm:max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-xl font-semibold text-slate-800">Berikut tautan rapat Anda</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Salin tautan ini dan kirimkan ke orang yang ingin Anda ajak rapat. Simpan agar dapat digunakan nanti.
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-w-0 items-center gap-2 rounded-2xl border border-sky-100 bg-sky-50/60 py-1.5 pr-1.5 pl-4">
          <span className="min-w-0 flex-1 truncate font-mono text-sm text-slate-700">{roomLink}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={isCopied ? "Tautan rapat tersalin" : "Salin tautan rapat"}
            onClick={copyRoomLink}
            className="shrink-0 rounded-xl text-slate-600 hover:bg-white hover:text-primary"
          >
            {isCopied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
          </Button>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose} className="rounded-full">
            Tutup
          </Button>
          <Button type="button" onClick={onStartRoom} className="rounded-full px-5">
            Mulai sekarang
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
