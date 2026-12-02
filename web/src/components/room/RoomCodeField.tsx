"use client";

import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCopyRoomLink } from "@/hooks/useMeetingRoom";

type RoomCodeFieldProps = {
  roomCode: string;
  isCompact?: boolean;
};

/// Kode ruangan + tombol salin tautan rapat.
export function RoomCodeField({ roomCode, isCompact = false }: RoomCodeFieldProps) {
  const { isCopied, copyRoomLink } = useCopyRoomLink(roomCode);

  return (
    <div className="flex flex-col gap-1">
      {!isCompact && <span className="text-xs font-medium text-muted-foreground">Kode ruangan</span>}
      <div className="flex items-center gap-1.5">
        <span className="rounded-xl border border-sky-100 bg-sky-50/60 px-3 py-1.5 font-mono text-sm tracking-wide text-slate-800">
          {roomCode}
        </span>
        <Button
          variant="outline"
          size="icon"
          aria-label={isCopied ? "Tautan rapat tersalin" : "Salin tautan rapat"}
          onClick={copyRoomLink}
          className="rounded-xl border-sky-100 text-slate-600 hover:bg-sky-50"
        >
          {isCopied ? <Check className="text-emerald-600" /> : <Copy />}
        </Button>
        {isCopied && (
          <span role="status" className="text-xs text-emerald-600">
            Tersalin
          </span>
        )}
      </div>
    </div>
  );
}
