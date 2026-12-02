"use client";

import { isTrackReference, useTracks } from "@livekit/components-react";
import { Track } from "livekit-client";
import { ParticipantCard } from "@/components/room/ParticipantCard";
import { MEETING_LAYOUT, type MeetingLayout } from "@/lib/meeting";
import { cn } from "@/lib/utils";

const TRACK_SOURCES = [
  { source: Track.Source.Camera, withPlaceholder: true },
  { source: Track.Source.ScreenShare, withPlaceholder: false },
];

/// Jumlah kolom grid mengikuti jumlah peserta (mobile lebih sedikit kolom).
const getGridClassName = (participantCount: number) => {
  if (participantCount <= 1) return "grid-cols-1";
  if (participantCount === 2) return "grid-cols-1 sm:grid-cols-2";
  if (participantCount <= 4) return "grid-cols-2";
  if (participantCount <= 9) return "grid-cols-2 md:grid-cols-3";
  return "grid-cols-3 md:grid-cols-4";
};

type MeetingStageProps = {
  layout: MeetingLayout;
  pinnedIdentity: string | null;
  onTogglePin: (identity: string) => void;
};

/// Panggung rapat: grid kamera, mode sorotan/bilah samping, atau presentasi besar saat berbagi layar.
export function MeetingStage({ layout, pinnedIdentity, onTogglePin }: MeetingStageProps) {
  const trackRefs = useTracks(TRACK_SOURCES, { onlySubscribed: false });
  const screenShareTrack = trackRefs.find((trackRef) => isTrackReference(trackRef) && trackRef.source === Track.Source.ScreenShare);
  const cameraTracks = trackRefs.filter((trackRef) => trackRef.source === Track.Source.Camera);

  if (screenShareTrack) {
    return (
      <div className="flex size-full min-h-0 flex-col gap-3 md:flex-row">
        <ParticipantCard trackRef={screenShareTrack} className="min-h-0 flex-1" />
        <div className="flex shrink-0 gap-3 overflow-auto md:w-56 md:flex-col">
          {cameraTracks.map((trackRef) => (
            <ParticipantCard
              key={`${trackRef.participant.identity}-camera`}
              trackRef={trackRef}
              className="aspect-video w-40 shrink-0 md:w-full"
            />
          ))}
        </div>
      </div>
    );
  }

  const pinnedTrack = pinnedIdentity
    ? cameraTracks.find((trackRef) => trackRef.participant.identity === pinnedIdentity)
    : undefined;

  if (pinnedTrack || layout === MEETING_LAYOUT.SPOTLIGHT || (layout === MEETING_LAYOUT.SIDEBAR && cameraTracks.length > 1)) {
    const primaryTrack = pinnedTrack ?? cameraTracks[0];
    if (!primaryTrack) return null;

    const secondaryTracks = cameraTracks.filter((trackRef) => trackRef.participant.identity !== primaryTrack.participant.identity);
    const shouldShowSidebar = secondaryTracks.length > 0 && (layout === MEETING_LAYOUT.SIDEBAR || Boolean(pinnedTrack));

    return (
      <div className="flex size-full min-h-0 flex-col gap-3 md:flex-row">
        <ParticipantCard
          trackRef={primaryTrack}
          isPinned={pinnedIdentity === primaryTrack.participant.identity}
          onTogglePin={() => onTogglePin(primaryTrack.participant.identity)}
          className="min-h-0 flex-1"
        />
        {shouldShowSidebar && (
          <div className="flex shrink-0 gap-3 overflow-auto md:w-56 md:flex-col">
            {secondaryTracks.map((trackRef) => (
              <ParticipantCard
                key={`${trackRef.participant.identity}-camera`}
                trackRef={trackRef}
                isPinned={false}
                onTogglePin={() => onTogglePin(trackRef.participant.identity)}
                className="aspect-video w-40 shrink-0 md:w-full"
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn("grid size-full min-h-0 auto-rows-fr gap-3 overflow-auto", getGridClassName(cameraTracks.length))}>
      {cameraTracks.map((trackRef) => (
        <ParticipantCard
          key={`${trackRef.participant.identity}-camera`}
          trackRef={trackRef}
          isPinned={pinnedIdentity === trackRef.participant.identity}
          onTogglePin={() => onTogglePin(trackRef.participant.identity)}
        />
      ))}
    </div>
  );
}
