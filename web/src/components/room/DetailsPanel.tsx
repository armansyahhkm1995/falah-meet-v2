"use client";

import { Check, Copy, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCopyRoomLink } from "@/hooks/useMeetingRoom";
import { buildRoomLink } from "@/lib/meeting";

/// Panel informasi bergabung dan keamanan rapat di sisi kanan panggung.
export function DetailsPanel({ roomCode }: { roomCode: string }) {
  const { isCopied, copyRoomLink } = useCopyRoomLink(roomCode);
  const roomLink = typeof window !== "undefined" ? buildRoomLink(roomCode) : `/${roomCode}`;

  return (
    <div className="flex flex-col gap-5 overflow-y-auto px-5 py-4">
      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Informasi bergabung</h3>
        <p className="rounded-2xl border border-sky-100 bg-sky-50/60 px-3.5 py-2.5 font-mono text-xs break-all text-slate-700">
          {roomLink}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={copyRoomLink}
          className="h-10 justify-center gap-2 rounded-full border-sky-200 text-primary hover:bg-sky-50"
        >
          {isCopied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
          {isCopied ? "Informasi tersalin" : "Salin informasi bergabung"}
        </Button>
      </section>

      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-100 bg-sky-50/40 p-3.5 text-xs leading-relaxed text-slate-600">
        <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>Panggilan dienkripsi melalui WebRTC dan hanya dapat diakses menggunakan autentikasi internal Vmeet.</p>
      </div>
    </div>
  );
}
