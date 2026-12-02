"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Send, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type QuestionItem } from "@/hooks/useMeetingActivities";
import { cn } from "@/lib/utils";

type QAViewProps = {
  questions: QuestionItem[];
  localIdentity: string;
  onAskQuestion: (text: string) => void;
  onToggleUpvote: (questionId: string) => void;
  onToggleAnswered: (questionId: string) => void;
};

/// Tampilan Tanya Jawab (Q&A) di panel Aktivitas: ajukan pertanyaan, dukung, dan tandai terjawab.
export function QAView({ questions, localIdentity, onAskQuestion, onToggleUpvote, onToggleAnswered }: QAViewProps) {
  const [questionText, setQuestionText] = useState("");

  const sortedQuestions = [...questions].sort((a, b) => {
    if (a.isAnswered !== b.isAnswered) return a.isAnswered ? 1 : -1;
    return b.upvoterIds.length - a.upvoterIds.length;
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!questionText.trim()) return;
    onAskQuestion(questionText);
    setQuestionText("");
  };

  return (
    <div className="flex flex-col gap-4 px-4 py-3">
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <Input
          aria-label="Ajukan pertanyaan"
          placeholder="Ajukan pertanyaan..."
          value={questionText}
          onChange={(event) => setQuestionText(event.target.value)}
          className="h-9 rounded-full bg-sky-50/40 px-3.5 text-xs"
        />
        <Button type="submit" size="icon-sm" aria-label="Kirim pertanyaan" disabled={!questionText.trim()} className="shrink-0 rounded-full">
          <Send className="size-3.5" />
        </Button>
      </form>

      {sortedQuestions.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">Belum ada pertanyaan. Ajukan pertanyaan untuk memulai Q&A.</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {sortedQuestions.map((question) => {
            const hasUpvoted = question.upvoterIds.includes(localIdentity);
            return (
              <article
                key={question.id}
                className={cn(
                  "flex flex-col gap-2 rounded-2xl border p-3 transition-colors",
                  question.isAnswered ? "border-emerald-200 bg-emerald-50/40" : "border-sky-100 bg-white",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs leading-relaxed text-slate-800">{question.text}</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    aria-label="Dukung pertanyaan"
                    aria-pressed={hasUpvoted}
                    onClick={() => onToggleUpvote(question.id)}
                    className={cn(
                      "h-7 shrink-0 gap-1 rounded-full px-2 text-xs tabular-nums",
                      hasUpvoted ? "bg-sky-100 text-primary" : "text-slate-500 hover:bg-sky-50",
                    )}
                  >
                    <ThumbsUp className="size-3" />
                    {question.upvoterIds.length}
                  </Button>
                </div>

                <div className="flex items-center justify-between text-[0.7rem] text-muted-foreground">
                  <span className="truncate">{question.authorName}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => onToggleAnswered(question.id)}
                    className={cn(
                      "h-6 gap-1 rounded-full px-2 text-[0.7rem]",
                      question.isAnswered ? "text-emerald-700 hover:bg-emerald-100" : "text-slate-500 hover:bg-sky-50",
                    )}
                  >
                    <CheckCircle2 className="size-3" />
                    {question.isAnswered ? "Terjawab" : "Tandai terjawab"}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
