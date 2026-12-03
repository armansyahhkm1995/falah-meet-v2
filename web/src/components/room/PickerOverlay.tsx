"use client";

import { useEffect, useState } from "react";
import { PartyPopper, Shuffle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PickState } from "@/hooks/useMeetingActivities";
import type { RoomIdentity } from "@/hooks/useRoomIdentity";

const SPIN_INTERVAL_MS = 90;
const SPIN_DURATION_MS = 2600;

type PickerOverlayProps = {
  pick: PickState | null;
  identity: RoomIdentity;
  onClose: () => void;
  onPickAgain: () => void;
};

/// Hasil "Pilih peserta acak" tampil di layar semua peserta: nama berputar lalu berhenti di yang
/// terpilih. Yang terpilih melihat "Kamu terpilih"; yang lain melihat siapa yang terpilih.
export function PickerOverlay({ pick, identity, onClose, onPickAgain }: PickerOverlayProps) {
  const [hiddenPickId, setHiddenPickId] = useState<string | null>(null);
  if (!pick || hiddenPickId === pick.id) return null;

  return (
    <div className="absolute inset-0 z-30 grid place-items-center overflow-y-auto rounded-3xl bg-white/70 p-4 backdrop-blur-[2px]">
      <PickerCard
        key={pick.id}
        pick={pick}
        identity={identity}
        onClose={() => (identity.isAdmin ? onClose() : setHiddenPickId(pick.id))}
        onPickAgain={onPickAgain}
      />
    </div>
  );
}

function PickerCard({ pick, identity, onClose, onPickAgain }: { pick: PickState; identity: RoomIdentity; onClose: () => void; onPickAgain: () => void }) {
  const [index, setIndex] = useState(0);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    const tick = setInterval(() => setIndex((current) => (current + 1) % pick.candidates.length), SPIN_INTERVAL_MS);
    const finish = setTimeout(() => {
      clearInterval(tick);
      setIsDone(true);
    }, SPIN_DURATION_MS);
    return () => {
      clearInterval(tick);
      clearTimeout(finish);
    };
  }, [pick.candidates.length]);

  const isWinner = pick.winner.id === identity.id;
  const shownName = isDone ? pick.winner.name : pick.candidates[index]?.name;

  return (
    <section
      role="dialog"
      aria-label="Pilih peserta acak"
      className="vmeet-panel-in relative w-full max-w-md rounded-2xl border border-sky-100 bg-white p-6 text-center shadow-[0_10px_30px_-12px_rgb(31_122_224/0.3)]"
    >
      <Button type="button" variant="ghost" size="icon-xs" aria-label="Tutup" onClick={onClose} className="absolute top-3 right-3 rounded-full text-slate-500">
        <X />
      </Button>

      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-sky-100 text-primary">
        {isDone ? <PartyPopper aria-hidden className="size-6" /> : <Shuffle aria-hidden className="size-6" />}
      </span>
      <p className="mt-3 text-sm text-muted-foreground">
        {isDone ? (isWinner ? "Selamat!" : "Peserta terpilih") : `${pick.startedByName} sedang memilih peserta acak...`}
      </p>
      <p aria-live="polite" className="mt-2 min-h-12 text-3xl font-semibold text-primary">
        {shownName}
      </p>
      {isDone && (
        <p className="mt-1 text-base font-medium text-slate-800">{isWinner ? "Kamu terpilih!" : `${pick.winner.name} terpilih`}</p>
      )}

      {isDone && identity.isAdmin && (
        <div className="mt-5 flex justify-center gap-2">
          <Button type="button" variant="outline" onClick={onPickAgain} className="h-10 gap-1.5 rounded-full px-5">
            <Shuffle className="size-4" />
            Pilih lagi
          </Button>
          <Button type="button" onClick={onClose} className="h-10 rounded-full px-6">
            Selesai
          </Button>
        </div>
      )}
    </section>
  );
}
