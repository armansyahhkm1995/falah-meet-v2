"use client";

import { Check } from "lucide-react";
import { RoomCodeField } from "@/components/room/RoomCodeField";
import { useVideoQuality } from "@/hooks/useMeetingRoom";
import { VIDEO_QUALITY_OPTIONS } from "@/lib/meeting";
import { cn } from "@/lib/utils";

/// Pengaturan rapat: kode ruangan (untuk mobile, karena bar bawah tidak memuatnya) dan kualitas video.
export function SettingsPanel({ roomCode }: { roomCode: string }) {
  const { videoQuality, changeVideoQuality } = useVideoQuality();

  return (
    <div className="flex flex-col gap-6 overflow-y-auto px-5 py-4">
      <div className="md:hidden">
        <RoomCodeField roomCode={roomCode} />
      </div>

      <section aria-labelledby="video-quality-heading" className="flex flex-col gap-2">
        <div>
          <h3 id="video-quality-heading" className="text-sm font-semibold text-primary">Kualitas video</h3>
          <p className="text-xs text-muted-foreground">Kualitas kamera yang kamu kirim ke peserta lain.</p>
        </div>
        <div role="radiogroup" aria-labelledby="video-quality-heading" className="flex flex-col gap-2">
          {VIDEO_QUALITY_OPTIONS.map((option) => {
            const isSelected = option.id === videoQuality;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => changeVideoQuality(option.id)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors",
                  isSelected ? "border-primary/40 bg-primary/5" : "border-sky-100 hover:bg-sky-50",
                )}
              >
                <span className="flex-1">
                  <span className={cn("block text-sm font-medium", isSelected ? "text-primary" : "text-slate-800")}>{option.label}</span>
                  <span className="text-xs text-muted-foreground">{option.description}</span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "flex size-5 items-center justify-center rounded-full border",
                    isSelected ? "border-transparent bg-(image:--falah-gradient) text-white" : "border-slate-300",
                  )}
                >
                  {isSelected && <Check className="size-3" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
