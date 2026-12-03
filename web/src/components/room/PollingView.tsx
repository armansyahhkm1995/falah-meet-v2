"use client";

import { useState, type FormEvent } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type PollItem } from "@/hooks/useMeetingActivities";
import { cn } from "@/lib/utils";

const MAX_OPTIONS = 5;

type PollingViewProps = {
  polls: PollItem[];
  localIdentity: string;
  isHost: boolean;
  onCreatePoll: (question: string, options: string[]) => void;
  onVotePoll: (pollId: string, optionId: string) => void;
  onClosePoll: (pollId: string) => void;
};

/// Tampilan buat polling dan daftar polling aktif di panel Aktivitas.
export function PollingView({ polls, localIdentity, isHost, onCreatePoll, onVotePoll, onClosePoll }: PollingViewProps) {
  const [isCreating, setIsCreating] = useState(false);

  return (
    <div className="flex flex-col gap-4 px-4 py-3">
      {isCreating ? (
        <CreatePollForm
          onCancel={() => setIsCreating(false)}
          onSubmit={(question, options) => {
            onCreatePoll(question, options);
            setIsCreating(false);
          }}
        />
      ) : isHost ? (
        <Button type="button" size="sm" onClick={() => setIsCreating(true)} className="h-9 gap-1.5 rounded-full">
          <Plus className="size-4" />
          Buat polling
        </Button>
      ) : (
        <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-900">Polling dibuat dan ditutup oleh pembuat rapat. Pilih jawabanmu di bawah.</p>
      )}

      {polls.length === 0 && !isCreating ? (
        <p className="py-6 text-center text-xs text-muted-foreground">{isHost ? "Belum ada polling. Buat polling pertama untuk peserta." : "Belum ada polling dari pembuat rapat."}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {polls.map((poll) => (
            <PollCard
              key={poll.id}
              poll={poll}
              localIdentity={localIdentity}
              isHost={isHost}
              onVote={(optionId) => onVotePoll(poll.id, optionId)}
              onClose={() => onClosePoll(poll.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CreatePollForm({
  onCancel,
  onSubmit,
}: {
  onCancel: () => void;
  onSubmit: (question: string, options: string[]) => void;
}) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);

  const cleanOptions = options.map((opt) => opt.trim()).filter(Boolean);
  const canSubmit = question.trim().length > 0 && cleanOptions.length >= 2;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    onSubmit(question, cleanOptions);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-2xl border border-sky-100 bg-sky-50/40 p-3.5">
      <Input
        aria-label="Pertanyaan polling"
        placeholder="Tulis pertanyaan polling..."
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        className="h-9 rounded-xl bg-white"
      />
      <div className="flex flex-col gap-2">
        {options.map((opt, index) => (
          <div key={index} className="flex items-center gap-1.5">
            <Input
              aria-label={`Opsi ${index + 1}`}
              placeholder={`Opsi ${index + 1}`}
              value={opt}
              onChange={(event) =>
                setOptions((current) => current.map((item, idx) => (idx === index ? event.target.value : item)))
              }
              className="h-8 rounded-xl bg-white text-xs"
            />
            {options.length > 2 && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Hapus opsi ${index + 1}`}
                onClick={() => setOptions((current) => current.filter((_, idx) => idx !== index))}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 />
              </Button>
            )}
          </div>
        ))}
        {options.length < MAX_OPTIONS && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setOptions((current) => [...current, ""])}
            className="justify-start gap-1 text-primary"
          >
            <Plus className="size-3.5" />
            Tambah opsi
          </Button>
        )}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel} className="rounded-full">
          Batal
        </Button>
        <Button type="submit" size="sm" disabled={!canSubmit} className="rounded-full px-4">
          Luncurkan
        </Button>
      </div>
    </form>
  );
}

function PollCard({
  poll,
  localIdentity,
  isHost,
  onVote,
  onClose,
}: {
  poll: PollItem;
  localIdentity: string;
  isHost: boolean;
  onVote: (optionId: string) => void;
  onClose: () => void;
}) {
  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.voterIds.length, 0);

  return (
    <article className="flex flex-col gap-2.5 rounded-2xl border border-sky-100 bg-white p-3.5 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-medium text-slate-800">{poll.question}</h3>
        <Badge variant="secondary" className={cn("shrink-0 rounded-full text-[0.65rem]", poll.isClosed ? "bg-slate-100 text-slate-600" : "bg-sky-100 text-primary")}>
          {poll.isClosed ? "Ditutup" : "Aktif"}
        </Badge>
      </div>

      <div className="flex flex-col gap-1.5">
        {poll.options.map((opt) => {
          const voteCount = opt.voterIds.length;
          const percent = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
          const isSelected = opt.voterIds.includes(localIdentity);
          return (
            <button
              key={opt.id}
              type="button"
              disabled={poll.isClosed || isHost}
              onClick={() => onVote(opt.id)}
              className={cn(
                "relative flex w-full cursor-pointer items-center justify-between overflow-hidden rounded-xl border px-3 py-2 text-left text-xs transition-colors disabled:cursor-default",
                isSelected ? "border-primary/50 bg-sky-50/60 font-medium text-primary" : "border-sky-100 hover:bg-sky-50/40",
              )}
            >
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 bg-sky-100/70 transition-all"
                style={{ width: `${percent}%` }}
              />
              <span className="relative flex items-center gap-1.5 truncate">
                {isSelected && <Check className="size-3.5 shrink-0" />}
                <span className="truncate">{opt.text}</span>
              </span>
              <span className="relative ml-2 shrink-0 text-[0.7rem] text-muted-foreground tabular-nums">
                {voteCount} ({percent}%)
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-1 text-[0.7rem] text-muted-foreground">
        <span>{totalVotes} suara · {poll.createdByName}</span>
        {isHost && !poll.isClosed && (
          <Button type="button" variant="ghost" size="xs" onClick={onClose} className="h-6 rounded-full px-2 text-destructive hover:bg-red-50">
            Tutup polling
          </Button>
        )}
      </div>
    </article>
  );
}
