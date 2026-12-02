"use client";

import type { FloatingReaction } from "@/hooks/useMeetingRoom";

type ReactionOverlayProps = { reactions: FloatingReaction[]; onReactionEnd: (reactionId: string) => void };

/// Emotikon melayang naik di pojok kiri bawah panggung, lalu hilang setelah animasinya selesai.
export function ReactionOverlay({ reactions, onReactionEnd }: ReactionOverlayProps) {
  return (
    <div aria-live="polite" className="pointer-events-none absolute inset-y-0 left-4 w-40 overflow-hidden">
      {reactions.map((reaction) => (
        <div
          key={reaction.id}
          onAnimationEnd={() => onReactionEnd(reaction.id)}
          className="vmeet-reaction-float absolute bottom-4 left-0 flex flex-col items-center gap-1"
        >
          <span className="text-4xl drop-shadow-sm">{reaction.emoji}</span>
          <span className="max-w-36 truncate rounded-full bg-white/90 px-2 py-0.5 text-xs font-medium text-slate-700 shadow-sm">
            {reaction.senderName}
          </span>
        </div>
      ))}
    </div>
  );
}
