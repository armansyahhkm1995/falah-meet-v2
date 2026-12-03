"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PollItem } from "@/hooks/useMeetingActivities";
import type { RoomIdentity } from "@/hooks/useRoomIdentity";
import { cn } from "@/lib/utils";

type PollOverlayProps = {
  polls: PollItem[];
  identity: RoomIdentity;
  onVote: (pollId: string, optionId: string) => void;
  onClose: (pollId: string) => void;
};

/// Polling aktif tampil di panggung semua peserta. Peserta memilih jawaban; admin melihat hasil
/// langsung dan menutup polling. Peserta bisa menyembunyikan kartu (Lewati) tanpa menjawab.
export function PollOverlay({ polls, identity, onVote, onClose }: PollOverlayProps) {
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const activePoll = polls.find((poll) => !poll.isClosed && !skippedIds.includes(poll.id));
  if (!activePoll) return null;

  const totalVotes = activePoll.options.reduce((sum, option) => sum + option.voterIds.length, 0);
  const hasVoted = activePoll.options.some((option) => option.voterIds.includes(identity.id));
  const showResults = identity.isAdmin || hasVoted;

  return (
    <div className="absolute inset-0 z-20 grid place-items-center overflow-y-auto rounded-3xl bg-white/70 p-4 backdrop-blur-[2px]">
      <section
        role="dialog"
        aria-label="Polling"
        className="vmeet-panel-in w-full max-w-lg rounded-2xl border border-sky-100 bg-white p-5 shadow-[0_10px_30px_-12px_rgb(31_122_224/0.3)]"
      >
        <p className="text-xs font-medium text-muted-foreground">Polling oleh {activePoll.createdByName}</p>
        <h2 className="mt-1 text-lg font-semibold text-primary">{activePoll.question}</h2>

        <ul className="mt-4 flex flex-col gap-3">
          {activePoll.options.map((option) => {
            const voteCount = option.voterIds.length;
            const percent = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
            const isSelected = option.voterIds.includes(identity.id);

            if (identity.isAdmin) {
              return (
                <li key={option.id}>
                  <ResultBar label={option.text} count={voteCount} percent={percent} />
                </li>
              );
            }

            return (
              <li key={option.id}>
                <button
                  type="button"
                  onClick={() => onVote(activePoll.id, option.id)}
                  className={cn(
                    "relative flex w-full cursor-pointer items-center justify-between overflow-hidden rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors",
                    isSelected ? "border-primary/50 bg-sky-50 font-medium text-primary" : "border-sky-100 hover:bg-sky-50/60",
                  )}
                >
                  {showResults && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 left-0 bg-sky-100/70 transition-all"
                      style={{ width: `${percent}%` }}
                    />
                  )}
                  <span className="relative flex items-center gap-1.5">
                    {isSelected && <Check aria-hidden className="size-4 shrink-0" />}
                    {option.text}
                  </span>
                  {showResults && (
                    <span className="relative ml-2 shrink-0 text-xs text-muted-foreground tabular-nums">
                      {voteCount} ({percent}%)
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">{totalVotes} suara</span>
          {identity.isAdmin ? (
            <Button type="button" onClick={() => onClose(activePoll.id)} className="h-10 rounded-full bg-red-100 px-6 text-red-600 hover:bg-red-200">
              Tutup polling
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setSkippedIds((current) => [...current, activePoll.id])}
              className="h-9 rounded-full px-4 text-muted-foreground"
            >
              {hasVoted ? "Sembunyikan" : "Lewati"}
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}

function ResultBar({ label, count, percent }: { label: string; count: number; percent: number }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="min-w-0 truncate">{label}</span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {count} ({percent}%)
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
