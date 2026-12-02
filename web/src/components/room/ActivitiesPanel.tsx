"use client";

import { useState } from "react";
import { BarChart3, ChevronLeft, HelpCircle, PenTool } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PollingView } from "@/components/room/PollingView";
import { QAView } from "@/components/room/QAView";
import { type PollItem, type QuestionItem } from "@/hooks/useMeetingActivities";

type ActivityTab = "menu" | "polling" | "qa";

type ActivitiesPanelProps = {
  polls: PollItem[];
  questions: QuestionItem[];
  localIdentity: string;
  isWhiteboardOpen: boolean;
  onCreatePoll: (question: string, options: string[]) => void;
  onVotePoll: (pollId: string, optionId: string) => void;
  onClosePoll: (pollId: string) => void;
  onAskQuestion: (text: string) => void;
  onToggleUpvote: (questionId: string) => void;
  onToggleAnswered: (questionId: string) => void;
  onToggleWhiteboard: () => void;
};

/// Panel Aktivitas di ruang rapat: Polling, Tanya jawab (Q&A), dan Papan tulis (Fitcomp Excalidraw).
export function ActivitiesPanel({
  polls,
  questions,
  localIdentity,
  isWhiteboardOpen,
  onCreatePoll,
  onVotePoll,
  onClosePoll,
  onAskQuestion,
  onToggleUpvote,
  onToggleAnswered,
  onToggleWhiteboard,
}: ActivitiesPanelProps) {
  const [activeTab, setActiveTab] = useState<ActivityTab>("menu");
  const activePollCount = polls.filter((poll) => !poll.isClosed).length;
  const openQuestionCount = questions.filter((question) => !question.isAnswered).length;

  if (activeTab !== "menu") {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-sky-50 px-4 py-2.5">
          <Button type="button" variant="ghost" size="icon-xs" aria-label="Kembali ke Aktivitas" onClick={() => setActiveTab("menu")} className="rounded-full">
            <ChevronLeft className="size-4" />
          </Button>
          <span className="text-sm font-medium text-slate-800">{activeTab === "polling" ? "Polling" : "Tanya jawab"}</span>
        </div>
        <ScrollArea className="min-h-0 flex-1">
          {activeTab === "polling" ? (
            <PollingView
              polls={polls}
              localIdentity={localIdentity}
              onCreatePoll={onCreatePoll}
              onVotePoll={onVotePoll}
              onClosePoll={onClosePoll}
            />
          ) : (
            <QAView
              questions={questions}
              localIdentity={localIdentity}
              onAskQuestion={onAskQuestion}
              onToggleUpvote={onToggleUpvote}
              onToggleAnswered={onToggleAnswered}
            />
          )}
        </ScrollArea>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 overflow-y-auto px-5 py-4">
      <p className="text-xs text-muted-foreground">Fitur interaktif untuk memandu jalannya rapat.</p>

      <button
        type="button"
        onClick={() => setActiveTab("polling")}
        className="flex cursor-pointer items-start gap-3 rounded-2xl border border-sky-100 bg-sky-50/40 p-3.5 text-left transition-colors hover:bg-sky-50"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-xs">
          <BarChart3 aria-hidden className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium text-slate-800">Polling</h3>
            {activePollCount > 0 && (
              <Badge variant="secondary" className="rounded-full bg-sky-100 text-[0.65rem] text-primary">
                {activePollCount} aktif
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Buat jajak pendapat cepat untuk peserta rapat.</p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => setActiveTab("qa")}
        className="flex cursor-pointer items-start gap-3 rounded-2xl border border-sky-100 bg-sky-50/40 p-3.5 text-left transition-colors hover:bg-sky-50"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-xs">
          <HelpCircle aria-hidden className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium text-slate-800">Tanya jawab</h3>
            {openQuestionCount > 0 && (
              <Badge variant="secondary" className="rounded-full bg-sky-100 text-[0.65rem] text-primary">
                {openQuestionCount} baru
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Kumpulkan dan jawab pertanyaan peserta secara teratur.</p>
        </div>
      </button>

      <button
        type="button"
        onClick={onToggleWhiteboard}
        className="flex cursor-pointer items-start gap-3 rounded-2xl border border-sky-100 bg-sky-50/40 p-3.5 text-left transition-colors hover:bg-sky-50"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-xs">
          <PenTool aria-hidden className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium text-slate-800">Papan tulis</h3>
            {isWhiteboardOpen && (
              <Badge variant="secondary" className="rounded-full bg-sky-100 text-[0.65rem] text-primary">
                Terbuka
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {isWhiteboardOpen ? "Klik untuk menutup papan tulis kolaboratif." : "Kolaborasi visual bersama tim di papan tulis."}
          </p>
        </div>
      </button>
    </div>
  );
}
