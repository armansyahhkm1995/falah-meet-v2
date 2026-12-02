"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageSquareText, SendHorizontal } from "lucide-react";
import type { ReceivedChatMessage } from "@livekit/components-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatChatTime } from "@/lib/meeting";
import { cn } from "@/lib/utils";

const MAX_MESSAGE_LENGTH = 2000;

type ChatPanelProps = {
  chatMessages: ReceivedChatMessage[];
  isSending: boolean;
  onSend: (message: string) => Promise<unknown>;
};

/// Obrolan grup (data channel LiveKit, tidak disimpan). Pesan sendiri di kanan, orang lain di kiri.
export function ChatPanel({ chatMessages, isSending, onSend }: ChatPanelProps) {
  const [draftMessage, setDraftMessage] = useState("");
  const [isSendFailed, setIsSendFailed] = useState(false);
  const listEndRef = useRef<HTMLDivElement>(null);
  const trimmedMessage = draftMessage.trim();

  // Sinkronisasi DOM: gulir ke pesan terbaru setiap ada pesan baru.
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ block: "end" });
  }, [chatMessages.length]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trimmedMessage || isSending) return;
    try {
      await onSend(trimmedMessage);
      setDraftMessage("");
      setIsSendFailed(false);
    } catch {
      setIsSendFailed(true);
    }
  };

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {chatMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
            <span className="flex size-12 items-center justify-center rounded-full bg-sky-50 text-primary">
              <MessageSquareText className="size-5" />
            </span>
            <p className="font-medium text-slate-700">Belum ada pesan</p>
            <p className="max-w-56">Pesan hanya terlihat oleh peserta selama rapat berlangsung.</p>
          </div>
        ) : (
          <ol aria-label="Pesan" className="flex flex-col gap-3">
            {chatMessages.map((chatMessage, index) => (
              <ChatBubble key={chatMessage.id} chatMessage={chatMessage} isGrouped={isSameSender(chatMessages[index - 1], chatMessage)} />
            ))}
          </ol>
        )}
        <div ref={listEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-1 border-t border-sky-50 px-4 py-3">
        <div className="flex items-center gap-2">
          <Input
            aria-label="Ketik pesan"
            placeholder="Ketik pesan untuk semua orang..."
            value={draftMessage}
            maxLength={MAX_MESSAGE_LENGTH}
            onChange={(event) => setDraftMessage(event.target.value)}
            className="h-11 rounded-full border-sky-100 bg-sky-50/50 px-4"
          />
          <Button type="submit" size="icon-lg" aria-label="Kirim pesan" disabled={!trimmedMessage || isSending} className="size-11 shrink-0 rounded-full">
            <SendHorizontal />
          </Button>
        </div>
        {isSendFailed && <p role="alert" className="px-2 text-xs text-destructive">Pesan gagal terkirim. Coba lagi.</p>}
      </form>
    </>
  );
}

const isSameSender = (previousMessage: ReceivedChatMessage | undefined, chatMessage: ReceivedChatMessage) =>
  !!previousMessage && previousMessage.from?.identity === chatMessage.from?.identity;

function ChatBubble({ chatMessage, isGrouped }: { chatMessage: ReceivedChatMessage; isGrouped: boolean }) {
  const isOwnMessage = !!chatMessage.from?.isLocal;
  const senderName = chatMessage.from?.name || chatMessage.from?.identity || "Peserta";

  return (
    <li className={cn("flex flex-col gap-1", isOwnMessage ? "items-end" : "items-start", isGrouped && "-mt-2")}>
      {!isGrouped && (
        <span className="flex items-baseline gap-2 px-1 text-xs">
          <span className={cn("font-semibold", isOwnMessage ? "text-primary" : "text-slate-700")}>{isOwnMessage ? "Kamu" : senderName}</span>
          <time className="text-muted-foreground">{formatChatTime(chatMessage.timestamp)}</time>
        </span>
      )}
      <p
        className={cn(
          "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm break-words whitespace-pre-wrap",
          isOwnMessage ? "rounded-tr-md bg-(image:--falah-gradient) text-white" : "rounded-tl-md bg-slate-100 text-slate-800",
        )}
      >
        {chatMessage.message}
      </p>
    </li>
  );
}
