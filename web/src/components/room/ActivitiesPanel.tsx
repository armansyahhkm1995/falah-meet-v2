"use client";

import { useState, type ReactNode } from "react";
import { BarChart3, ChevronLeft, Lock, NotebookPen, PenTool, Shuffle } from "lucide-react";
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
  isAdmin: boolean;
  polls: PollItem[];
  localIdentity: string;
  notesHtml: string;
  isWhiteboardOpen: boolean;
  isPickActive: boolean;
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
/// Admin memulai/mengakhiri semuanya; peserta lain menjawab polling dan ikut menggambar di papan tulis.
export function ActivitiesPanel({
  roomCode,
  isAdmin,
  polls,
  localIdentity,
  notesHtml,
  isWhiteboardOpen,
  isPickActive,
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
              isAdmin={isAdmin}
              onCreatePoll={onCreatePoll}
              onVotePoll={onVotePoll}
              onClosePoll={onClosePoll}
            />
          </ScrollArea>
        ) : (
          <NotesView roomCode={roomCode} html={notesHtml} canEdit={isAdmin} onChange={onUpdateNotes} />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 overflow-y-auto px-5 py-4">
      <p className="text-xs text-muted-foreground">
        {isAdmin
          ? "Kamu admin rapat: kamu yang memulai dan mengakhiri fitur interaktif."
          : "Fitur interaktif dikendalikan admin rapat. Kamu bisa menjawab polling dan ikut menggambar di papan tulis."}
      </p>

      <ToolCard
        icon={<BarChart3 aria-hidden className="size-4" />}
        title="Polling"
        description={isAdmin ? "Buat jajak pendapat cepat untuk peserta rapat." : "Lihat dan jawab polling dari admin."}
        badge={activePollCount > 0 ? `${activePollCount} aktif` : undefined}
        onClick={() => setActiveTab("polling")}
      />

      <ToolCard
        icon={<NotebookPen aria-hidden className="size-4" />}
        title="Berbagi catatan"
        description={isAdmin ? "Tulis catatan rapat dan bagikan ke peserta." : "Lihat catatan yang dibagikan admin."}
        badge={!isNotesEmpty(notesHtml) ? "Ada catatan" : undefined}
        onClick={() => setActiveTab("notes")}
      />

      <ToolCard
        icon={<Shuffle aria-hidden className="size-4" />}
        title="Pilih peserta acak"
        description={isAdmin ? "Pilih satu peserta secara acak. Hasilnya tampil di semua layar." : "Hanya admin yang bisa memulai pemilihan acak."}
        badge={isPickActive ? "Berjalan" : undefined}
        isLocked={!isAdmin}
        onClick={onStartPick}
      />

      <ToolCard
        icon={<PenTool aria-hidden className="size-4" />}
        title="Papan tulis"
        description={
          isAdmin
            ? isWhiteboardOpen
              ? "Klik untuk menutup papan tulis kolaboratif."
              : "Buka papan tulis agar semua peserta bisa menggambar bersama."
            : isWhiteboardOpen
              ? "Papan tulis sedang dibuka admin di panggung."
              : "Hanya admin yang bisa membuka papan tulis."
        }
        badge={isWhiteboardOpen ? "Terbuka" : undefined}
        isLocked={!isAdmin}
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
              Admin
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
