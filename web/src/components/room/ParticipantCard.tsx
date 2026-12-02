"use client";

import { Hand, MicOff, Pin, PinOff } from "lucide-react";
import { VideoTrack, isTrackReference, useIsMuted, useIsSpeaking, type TrackReferenceOrPlaceholder } from "@livekit/components-react";
import { Track } from "livekit-client";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useIsHandRaised } from "@/hooks/useMeetingRoom";
import { getParticipantPicture } from "@/lib/meeting";
import { cn } from "@/lib/utils";

type ParticipantCardProps = {
  trackRef: TrackReferenceOrPlaceholder;
  isPinned?: boolean;
  onTogglePin?: () => void;
  className?: string;
};

/// Satu kartu peserta di panggung rapat. Kamera mati -> avatar inisial + nama di tengah.
export function ParticipantCard({ trackRef, isPinned = false, onTogglePin, className }: ParticipantCardProps) {
  const { participant } = trackRef;
  const isSpeaking = useIsSpeaking(participant);
  const isMicrophoneMuted = useIsMuted({ participant, source: Track.Source.Microphone });
  const isVideoMuted = useIsMuted(trackRef);
  const isHandRaised = useIsHandRaised(participant);
  const isScreenShare = trackRef.source === Track.Source.ScreenShare;
  const hasVideo = isTrackReference(trackRef) && !isVideoMuted;
  const displayName = participant.name || participant.identity;
  const picture = getParticipantPicture(participant.metadata);
  const nameLabel = isScreenShare ? `Presentasi ${displayName}` : participant.isLocal ? `${displayName} (Kamu)` : displayName;

  return (
    <figure
      aria-label={nameLabel}
      className={cn(
        "group relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-3xl border border-sky-100 bg-linear-to-b from-[#e3f1fd] to-white shadow-[0_10px_30px_-14px_rgb(31_122_224/0.3)] transition-shadow",
        isScreenShare && "bg-slate-900 from-slate-900 to-slate-900",
        isSpeaking && !isScreenShare && "ring-3 ring-sky-400 ring-offset-2 ring-offset-transparent",
        className,
      )}
    >
      {hasVideo ? (
        <VideoTrack
          trackRef={trackRef}
          className={cn("size-full", isScreenShare ? "object-contain" : "object-cover", participant.isLocal && !isScreenShare && "-scale-x-100")}
        />
      ) : (
        <div className="flex flex-col items-center gap-3 px-4 text-center">
          <UserAvatar
            name={displayName}
            picture={picture}
            className={cn("size-16 shadow-(--falah-shadow) md:size-20", isSpeaking && "animate-pulse")}
            fallbackClassName="text-xl md:text-2xl"
          />
          <figcaption className="max-w-full truncate font-medium text-slate-700">{nameLabel}</figcaption>
        </div>
      )}

      {isHandRaised && (
        <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800 shadow-sm">
          <Hand className="size-3.5" /> Angkat tangan
        </span>
      )}

      {onTogglePin && !isScreenShare && (
        <Button
          type="button"
          variant="secondary"
          size="xs"
          aria-label={isPinned ? `Lepas sematan ${displayName}` : `Sematkan ${displayName}`}
          onClick={onTogglePin}
          className={cn(
            "absolute top-3 right-3 gap-1 rounded-full bg-white/90 px-2.5 text-slate-700 shadow-sm backdrop-blur transition-opacity",
            isPinned ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
          )}
        >
          {isPinned ? <PinOff className="size-3" /> : <Pin className="size-3" />}
          {isPinned ? "Lepas" : "Sematkan"}
        </Button>
      )}

      <span className="absolute bottom-3 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm backdrop-blur">
        {isMicrophoneMuted && <MicOff aria-label="Mikrofon mati" className="size-3.5 shrink-0 text-red-500" />}
        {hasVideo && <span className="truncate">{nameLabel}</span>}
        {!hasVideo && !isMicrophoneMuted && <span className="size-2 rounded-full bg-emerald-500" aria-label="Mikrofon menyala" />}
      </span>
    </figure>
  );
}
