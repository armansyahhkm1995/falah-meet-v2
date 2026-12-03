"use client";

import { useState, type ReactNode } from "react";
import { BarChart3, ChevronLeft, Disc, Lock, NotebookPen, PenTool, Shuffle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { NotesView } from "@/components/room/NotesView";
import { PollingView } from "@/components/room/PollingView";
import { type PollItem } from "@/hooks/useMeetingActivities";
import { isNotesEmpty } from "@/lib/notes";
import { cn } from "@/lib/utils";

type ActivityTab = "menu" | "polling" | "notes";

type ActivitiesPanelProps = {
  roomCode: string;
  isHost: boolean;
  polls: PollItem[];
  localIdentity: string;
  notesHtml: string;
  isWhiteboardOpen: boolean;
  isPickActive: boolean;
  isRecording: boolean;
  recordedBy: string | null;
  onToggleRecording: () => void;
  onCreatePoll: (question: string, options: string[]) => void;
  onVotePoll: (pollId: string, optionId: string) => void;
  onClosePoll: (pollId: string) => void;
  onUpdateNotes: (html: string) => void;
  onStartPick: () => void;
  onToggleWhiteboard: () => void;
};

const TAB_TITLES: Record<Exclude<ActivityTab, "menu">, string> = {
  polling: "Polling",
  notes: "Berbagi catatan",
};

/// Panel Aktivitas: Polling, Berbagi catatan, Pilih peserta acak, dan Papan tulis.
/// Host memulai/mengakhiri semuanya; peserta lain menjawab polling dan ikut menggambar di papan tulis.
export function ActivitiesPanel({
  roomCode,
  isHost,
  polls,
  localIdentity,
  notesHtml,
  isWhiteboardOpen,
  isPickActive,
  isRecording,
  recordedBy,
  onToggleRecording,
  onCreatePoll,
  onVotePoll,
  onClosePoll,
  onUpdateNotes,
  onStartPick,
  onToggleWhiteboard,
}: ActivitiesPanelProps) {
  const [activeTab, setActiveTab] = useState<ActivityTab>("menu");
  const activePollCount = polls.filter((poll) => !poll.isClosed).length;

  if (activeTab !== "menu") {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-sky-50 px-4 py-2.5">
          <Button type="button" variant="ghost" size="icon-xs" aria-label="Kembali ke Aktivitas" onClick={() => setActiveTab("menu")} className="rounded-full">
            <ChevronLeft className="size-4" />
          </Button>
          <span className="text-sm font-medium text-slate-800">{TAB_TITLES[activeTab]}</span>
        </div>
        {activeTab === "polling" ? (
          <ScrollArea className="min-h-0 flex-1">
            <PollingView
              polls={polls}
              localIdentity={localIdentity}
              isHost={isHost}
              onCreatePoll={onCreatePoll}
              onVotePoll={onVotePoll}
              onClosePoll={onClosePoll}
            />
          </ScrollArea>
        ) : (
          <NotesView roomCode={roomCode} html={notesHtml} canEdit={isHost} onChange={onUpdateNotes} />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 overflow-y-auto px-5 py-4">
      <p className="text-xs text-muted-foreground">
        {isHost
          ? "Kamu pembuat rapat: hanya kamu yang bisa memakai tool rapat."
          : "Tool rapat dikendalikan pembuat rapat. Kamu bisa menjawab polling dan ikut menggambar di papan tulis."}
      </p>

      <div className="flex items-center gap-3 rounded-2xl border border-sky-100 bg-sky-50/40 p-3.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-500">
          <Disc aria-hidden className={cn("size-4", isRecording && "animate-pulse")} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-medium text-slate-800">Rekam rapat</h3>
          <p id="recording-notice" role="status" className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {isRecording
              ? isHost
                ? "Rekaman sedang berlangsung. Hasilnya muncul di Setelan, tab Rekaman."
                : `Rapat ini sedang direkam${recordedBy ? ` oleh ${recordedBy}` : ""}.`
              : isHost
                ? "Siap merekam. Hasilnya muncul di Setelan, tab Rekaman."
                : "Hanya pembuat rapat yang bisa merekam."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isRecording}
          aria-label="Rekam rapat"
          aria-describedby="recording-notice"
          disabled={!isHost}
          onClick={onToggleRecording}
          className={cn(
            "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50",
            isRecording ? "bg-red-500" : "bg-slate-200",
          )}
        >
          <span aria-hidden className={cn("inline-block size-5 rounded-full bg-white shadow-xs transition-transform", isRecording ? "translate-x-5" : "translate-x-0.5")} />
        </button>
      </div>

      <ToolCard
        icon={<BarChart3 aria-hidden className="size-4" />}
        title="Polling"
        description={isHost ? "Buat jajak pendapat cepat untuk peserta rapat." : "Lihat dan jawab polling dari pembuat rapat."}
        badge={activePollCount > 0 ? `${activePollCount} aktif` : undefined}
        onClick={() => setActiveTab("polling")}
      />

      <ToolCard
        icon={<NotebookPen aria-hidden className="size-4" />}
        title="Berbagi catatan"
        description={isHost ? "Tulis catatan rapat dan bagikan ke peserta." : "Lihat catatan yang dibagikan pembuat rapat."}
        badge={!isNotesEmpty(notesHtml) ? "Ada catatan" : undefined}
        onClick={() => setActiveTab("notes")}
      />

      <ToolCard
        icon={<Shuffle aria-hidden className="size-4" />}
        title="Pilih peserta acak"
        description={isHost ? "Pilih satu peserta secara acak. Hasilnya tampil di semua layar." : "Hanya pembuat rapat yang bisa memulai pemilihan acak."}
        badge={isPickActive ? "Berjalan" : undefined}
        isLocked={!isHost}
        onClick={onStartPick}
      />

      <ToolCard
        icon={<PenTool aria-hidden className="size-4" />}
        title="Papan tulis"
        description={
          isHost
            ? isWhiteboardOpen
              ? "Klik untuk menutup papan tulis kolaboratif."
              : "Buka papan tulis agar semua peserta bisa menggambar bersama."
            : isWhiteboardOpen
              ? "Papan tulis sedang dibuka pembuat rapat di panggung."
              : "Hanya pembuat rapat yang bisa membuka papan tulis."
        }
        badge={isWhiteboardOpen ? "Terbuka" : undefined}
        isLocked={!isHost}
        onClick={onToggleWhiteboard}
      />
    </div>
  );
}

type ToolCardProps = {
  icon: ReactNode;
  title: string;
  description: string;
  badge?: string;
  isLocked?: boolean;
  onClick: () => void;
};

function ToolCard({ icon, title, description, badge, isLocked = false, onClick }: ToolCardProps) {
  return (
    <button
      type="button"
      disabled={isLocked}
      onClick={onClick}
      className={cn(
        "flex items-start gap-3 rounded-2xl border border-sky-100 bg-sky-50/40 p-3.5 text-left transition-colors",
        isLocked ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-sky-50",
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-xs">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-slate-800">{title}</h3>
          {isLocked ? (
            <Badge variant="secondary" className="gap-1 rounded-full bg-slate-100 text-[0.65rem] text-slate-600">
              <Lock aria-hidden className="size-3" />
              Host
            </Badge>
          ) : (
            badge && (
              <Badge variant="secondary" className="rounded-full bg-sky-100 text-[0.65rem] text-primary">
                {badge}
              </Badge>
            )
          )}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </button>
  );
}
