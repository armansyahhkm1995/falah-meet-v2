"use client";

import { useEffect, useRef, useState } from "react";
import { RoomAudioRenderer, useConnectionState, useParticipants, useRoomContext } from "@livekit/components-react";
import { ConnectionState } from "livekit-client";
import { ActivitiesPanel } from "@/components/room/ActivitiesPanel";
import { CaptionsOverlay } from "@/components/room/CaptionsOverlay";
import { ChatPanel } from "@/components/room/ChatPanel";
import { MeetingControlBar } from "@/components/room/MeetingControlBar";
import { MeetingStage } from "@/components/room/MeetingStage";
import { ParticipantsPanel } from "@/components/room/ParticipantsPanel";
import { ReactionOverlay } from "@/components/room/ReactionOverlay";
import { SettingsPanel } from "@/components/room/SettingsPanel";
import { SidePanel } from "@/components/room/SidePanel";
import { WhiteboardStage } from "@/components/room/WhiteboardStage";
import { RecordingStartDialog } from "@/components/room/RecordingStartDialog";
import { PickerOverlay } from "@/components/room/PickerOverlay";
import { PollOverlay } from "@/components/room/PollOverlay";
import { useLiveCaptions } from "@/hooks/useLiveCaptions";
import {
  useMeetingNotes,
  useMeetingRecording,
  useMeetingPolls,
  useMeetingWhiteboard,
  useRandomPicker,
  useRoomPresence,
} from "@/hooks/useMeetingActivities";
import { useRoomIdentity } from "@/hooks/useRoomIdentity";
import { useIsMobile, useMeetingPanels, useMeetingReactions, useRaiseHand } from "@/hooks/useMeetingRoom";
import { MEETING_LAYOUT, MEETING_LAYOUT_ORDER, MEETING_PANEL, type MeetingLayout } from "@/lib/meeting";

type MeetingRoomProps = {
  roomCode: string;
  shouldStartScreenShare?: boolean;
  /** Dipanggil saat pengguna menekan Tinggalkan (di prototipe tidak ada koneksi yang terputus). */
  onLeave?: () => void;
};

/// Isi ruang rapat setelah tersambung ke LiveKit: panggung + panel alat (kanan) + bar kontrol (bawah).
export function MeetingRoom({ roomCode, shouldStartScreenShare = false, onLeave }: MeetingRoomProps) {
  const room = useRoomContext();
  const connectionState = useConnectionState();
  const participants = useParticipants();
  const { activePanel, togglePanel, closePanel, unreadMessageCount, chat } = useMeetingPanels();
  const { reactions, sendReaction, removeReaction } = useMeetingReactions();
  const { isHandRaised, toggleHand } = useRaiseHand();
  const localSpeakerName = room.localParticipant.name || "Kamu";
  const captions = useLiveCaptions(localSpeakerName);
  const identity = useRoomIdentity(roomCode);
  const presence = useRoomPresence(roomCode, identity);
  const pollState = useMeetingPolls(roomCode, identity);
  const notes = useMeetingNotes(roomCode, identity);
  const picker = useRandomPicker(roomCode, identity, presence);
  const whiteboard = useMeetingWhiteboard(roomCode, identity);
  const isMobile = useIsMobile();
  const recordingState = useMeetingRecording(roomCode, identity);
  const [isRecordDialogOpen, setIsRecordDialogOpen] = useState(false);
  const [layout, setLayout] = useState<MeetingLayout>(MEETING_LAYOUT.AUTO);
  const [pinnedIdentity, setPinnedIdentity] = useState<string | null>(null);
  const hasStartedShareRef = useRef(false);
  const isReconnecting = connectionState === ConnectionState.Reconnecting || connectionState === ConnectionState.Connecting;

  useEffect(() => {
    if (!shouldStartScreenShare || hasStartedShareRef.current) return;
    if (connectionState !== ConnectionState.Connected) return;
    hasStartedShareRef.current = true;
    void room.localParticipant.setScreenShareEnabled(true);
  }, [connectionState, room, shouldStartScreenShare]);

  const handleCycleLayout = () => {
    setLayout((current) => {
      const nextIndex = (MEETING_LAYOUT_ORDER.indexOf(current) + 1) % MEETING_LAYOUT_ORDER.length;
      return MEETING_LAYOUT_ORDER[nextIndex];
    });
  };

  const handleTogglePin = (identity: string) => {
    setPinnedIdentity((current) => (current === identity ? null : identity));
  };

  const panelContent = {
    [MEETING_PANEL.PARTICIPANTS]: <ParticipantsPanel />,
    [MEETING_PANEL.CHAT]: <ChatPanel chatMessages={chat.chatMessages} isSending={chat.isSending} onSend={chat.send} />,
    [MEETING_PANEL.ACTIVITIES]: (
      <ActivitiesPanel
        roomCode={roomCode}
        isHost={identity.isHost}
        polls={pollState.polls}
        localIdentity={identity.id}
        notesHtml={notes.notesHtml}
        isWhiteboardOpen={whiteboard.isOpen}
        isPickActive={picker.pick !== null}
        isRecording={recordingState.recording !== null}
        recordedBy={recordingState.recording?.startedByName ?? null}
        onToggleRecording={() => {
          if (recordingState.recording) recordingState.stopRecording();
          else setIsRecordDialogOpen(true);
        }}
        onCreatePoll={pollState.createPoll}
        onVotePoll={pollState.votePoll}
        onClosePoll={pollState.closePoll}
        onUpdateNotes={notes.updateNotes}
        onStartPick={() => {
          picker.startPick();
          // Di HP panel menutupi panggung, jadi ditutup agar hasilnya langsung terlihat.
          if (isMobile) closePanel();
        }}
        onToggleWhiteboard={() => {
          const willOpen = !whiteboard.isOpen;
          whiteboard.setBoardOpen(willOpen);
          if (isMobile && willOpen) closePanel();
        }}
      />
    ),
    [MEETING_PANEL.SETTINGS]: <SettingsPanel roomCode={roomCode} />,
  };

  return (
    <div className="flex h-full flex-col gap-2 bg-(image:--falah-backdrop) p-2 md:gap-3 md:p-3">
      <div className="flex min-h-0 flex-1 gap-3">
        <main aria-label="Panggung rapat" className="relative min-h-0 min-w-0 flex-1">
          {whiteboard.isOpen ? (
            <WhiteboardStage
              elements={whiteboard.elements}
              remoteRevision={whiteboard.remoteRevision}
              onSyncElements={whiteboard.syncElements}
              onClose={identity.isHost ? () => whiteboard.setBoardOpen(false) : undefined}
            />
          ) : (
            <MeetingStage layout={layout} pinnedIdentity={pinnedIdentity} onTogglePin={handleTogglePin} />
          )}
          <PollOverlay polls={pollState.polls} identity={identity} onVote={pollState.votePoll} onClose={pollState.closePoll} />
          <PickerOverlay pick={picker.pick} identity={identity} onClose={picker.closePick} onPickAgain={picker.startPick} />
          {recordingState.recording && (
            <div
              role="status"
              className="absolute top-3 left-3 z-10 flex items-center gap-2 rounded-full border border-red-200 bg-white/95 px-3 py-1.5 text-xs font-semibold text-red-600 shadow-sm backdrop-blur"
            >
              <span aria-hidden className="size-2 animate-pulse rounded-full bg-red-500" />
              Merekam
            </div>
          )}
          <ReactionOverlay reactions={reactions} onReactionEnd={removeReaction} />
          <CaptionsOverlay
            isEnabled={captions.isEnabled}
            isSupported={captions.isSupported}
            captionText={captions.captionText}
          />
          {isReconnecting && (
            <p role="status" className="absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-amber-100 px-4 py-1.5 text-sm font-medium text-amber-800 shadow-sm">
              Menyambungkan ulang...
            </p>
          )}
        </main>
        <SidePanel panel={activePanel} onClose={closePanel}>
          {activePanel && panelContent[activePanel]}
        </SidePanel>
      </div>

      <MeetingControlBar
        roomCode={roomCode}
        activePanel={activePanel}
        layout={layout}
        participantCount={participants.length}
        unreadMessageCount={unreadMessageCount}
        isHandRaised={isHandRaised}
        isCaptionsEnabled={captions.isEnabled}
        onTogglePanel={togglePanel}
        onCycleLayout={handleCycleLayout}
        onToggleHand={toggleHand}
        onToggleCaptions={captions.toggleCaptions}
        onSendReaction={sendReaction}
        onLeave={() => {
          // Host yang merekam lalu keluar: rekaman dihentikan agar tersimpan.
          if (recordingState.recording?.startedById === identity.id) recordingState.stopRecording();
          void room.disconnect();
          onLeave?.();
        }}
      />
      <RecordingStartDialog
        isOpen={isRecordDialogOpen}
        onOpenChange={setIsRecordDialogOpen}
        onStart={(resolution) => {
          recordingState.startRecording(resolution);
          if (isMobile) closePanel();
        }}
      />
      <RoomAudioRenderer />
    </div>
  );
}
