"use client";

import { Hand, Mic, MicOff, Video, VideoOff } from "lucide-react";
import { useParticipants } from "@livekit/components-react";
import type { Participant } from "livekit-client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useIsHandRaised } from "@/hooks/useMeetingRoom";
import { ATTRIBUTE_TRUE, HAND_RAISED_ATTRIBUTE, getParticipantPicture } from "@/lib/meeting";

const isParticipantHandRaised = (participant: Participant) => participant.attributes[HAND_RAISED_ATTRIBUTE] === ATTRIBUTE_TRUE;

/// Daftar peserta: yang angkat tangan di atas, lalu semua peserta.
export function ParticipantsPanel() {
  const participants = useParticipants();
  const raisedHandParticipants = participants.filter(isParticipantHandRaised);

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-5 px-3 py-4">
        {raisedHandParticipants.length > 0 && (
          <section aria-label="Angkat tangan">
            <h3 className="mb-1 flex items-center gap-1.5 px-2 text-xs font-semibold tracking-wide text-amber-700 uppercase">
              <Hand className="size-3.5" /> Angkat tangan ({raisedHandParticipants.length})
            </h3>
            <ul>
              {raisedHandParticipants.map((participant) => (
                <ParticipantRow key={participant.identity} participant={participant} />
              ))}
            </ul>
          </section>
        )}
        <section aria-label="Di rapat">
          <h3 className="mb-1 px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Di rapat ({participants.length})
          </h3>
          <ul>
            {participants.map((participant) => (
              <ParticipantRow key={participant.identity} participant={participant} />
            ))}
          </ul>
        </section>
      </div>
    </ScrollArea>
  );
}

function ParticipantRow({ participant }: { participant: Participant }) {
  const isHandRaised = useIsHandRaised(participant);
  const displayName = participant.name || participant.identity;
  const picture = getParticipantPicture(participant.metadata);
  const isMicrophoneOn = participant.isMicrophoneEnabled;
  const isCameraOn = participant.isCameraEnabled;

  return (
    <li className="flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-sky-50/70">
      <UserAvatar name={displayName} picture={picture} className="size-9 shrink-0" fallbackClassName="text-sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-slate-800">{displayName}</span>
        {participant.isLocal && <span className="text-xs text-muted-foreground">Kamu</span>}
      </span>
      {isHandRaised && <Hand aria-label="Angkat tangan" className="size-4 text-amber-600" />}
      {isMicrophoneOn ? <Mic aria-label="Mikrofon menyala" className="size-4 text-slate-500" /> : <MicOff aria-label="Mikrofon mati" className="size-4 text-red-500" />}
      {isCameraOn ? <Video aria-label="Kamera menyala" className="size-4 text-slate-500" /> : <VideoOff aria-label="Kamera mati" className="size-4 text-red-500" />}
    </li>
  );
}
