"use client";

import "@livekit/components-styles";
import { useState } from "react";
import Link from "next/link";
import { Info, MonitorUp } from "lucide-react";
import { useParams } from "next/navigation";
import { LiveKitRoom, usePersistentUserChoices, type LocalUserChoices } from "@livekit/components-react";
import { Button } from "@/components/ui/button";
import { HelpDialog } from "@/components/home/HelpDialog";
import { SettingsDialog } from "@/components/home/SettingsDialog";
import { MeetingRoom } from "@/components/room/MeetingRoom";
import { PostLeaveView } from "@/components/room/PostLeaveView";
import { PreJoinPreview } from "@/components/room/PreJoinPreview";
import { RoomCodeField } from "@/components/room/RoomCodeField";
import { getSavedVideoQuality, getVideoResolution } from "@/lib/meeting";
import { useCurrentUser, useJoinRoom } from "@/hooks/useVmeet";
import { ROOM_CODE_PATTERN } from "@/lib/roomCode";
import { PageTransition } from "@/components/motion/PageTransition";
import { getSavedAudioOutput } from "@/lib/audioOutput";
import { isMediaSupported } from "@/hooks/useMediaPreview";

// Layar pra-gabung = PreJoinPreview bergaya Vmeet + pilihan perangkat LiveKit; isi ruang rapat = MeetingRoom.
export function RoomView() {
  const { code } = useParams<{ code: string }>();
  const { data: currentUser } = useCurrentUser();
  const joinRoom = useJoinRoom(code);
  const {
    userChoices,
    saveAudioInputEnabled,
    saveVideoInputEnabled,
    saveAudioInputDeviceId,
    saveVideoInputDeviceId,
  } = usePersistentUserChoices({ preventSave: false });
  const [joinedChoices, setJoinedChoices] = useState<LocalUserChoices | null>(null);
  const [isDeviceBlocked, setIsDeviceBlocked] = useState(false);
  const [hasLeftRoom, setHasLeftRoom] = useState(false);
  const [shouldStartScreenShare, setShouldStartScreenShare] = useState(false);

  if (!ROOM_CODE_PATTERN.test(code)) {
    return (
      <RoomMessage>
        Kode rapat <strong>{code}</strong> tidak valid. <Link href="/" className="underline">Kembali ke beranda</Link>
      </RoomMessage>
    );
  }

  const handleJoinClick = (startPresenting: boolean) => {
    setHasLeftRoom(false);
    setShouldStartScreenShare(startPresenting);
    setJoinedChoices({ ...userChoices, username: currentUser?.name ?? "" });
    joinRoom.mutate();
  };

  const handleDisconnected = () => {
    setJoinedChoices(null);
    setShouldStartScreenShare(false);
    setHasLeftRoom(true);
  };

  const handleRejoin = () => {
    setHasLeftRoom(false);
  };

  if (hasLeftRoom) {
    return <PostLeaveView onRejoin={handleRejoin} />;
  }

  if (!joinedChoices || !joinRoom.data) {
    return (
      <div className="relative flex min-h-dvh flex-col overflow-hidden bg-(image:--falah-backdrop) text-slate-800">
        <div aria-hidden className="vmeet-diagonal-lines pointer-events-none absolute inset-0" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-32 size-96 rounded-full bg-sky-300/30" />

        <header className="relative flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-xl font-semibold text-slate-800">
            {/* eslint-disable-next-line @next/next/no-img-element -- logo statis kecil */}
            <img src="/falah-icon.png" alt="" width={32} height={32} />
            Vmeet
          </Link>
          <div className="flex items-center gap-1">
            <HelpDialog />
            <SettingsDialog />
          </div>
        </header>

        <PageTransition
          routeKey={code}
          className="relative mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-8 px-4 pb-10 sm:px-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-12"
        >
          <div data-animate>
            <PreJoinPreview
              userName={currentUser?.name ?? ""}
              userPicture={currentUser?.picture}
              isAudioEnabled={userChoices.audioEnabled}
              isVideoEnabled={userChoices.videoEnabled}
              audioDeviceId={userChoices.audioDeviceId}
              videoDeviceId={userChoices.videoDeviceId}
              onToggleAudio={() => saveAudioInputEnabled(!userChoices.audioEnabled)}
              onToggleVideo={() => saveVideoInputEnabled(!userChoices.videoEnabled)}
              onSelectAudioDevice={saveAudioInputDeviceId}
              onSelectVideoDevice={saveVideoInputDeviceId}
              onDeviceBlocked={() => setIsDeviceBlocked(true)}
            />
          </div>

          <section data-animate className="flex flex-col items-center gap-5 text-center">
            <h1 className="text-3xl font-semibold text-slate-800">Siap bergabung?</h1>
            {currentUser && (
              <p className="text-sm text-muted-foreground">
                Masuk sebagai <span className="font-medium text-slate-800">{currentUser.name}</span>
              </p>
            )}

            <RoomCodeField roomCode={code} isCompact />

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                type="button"
                size="lg"
                disabled={!currentUser || joinRoom.isPending}
                onClick={() => handleJoinClick(false)}
                className="h-12 rounded-full px-8 text-base font-medium"
              >
                {joinRoom.isPending && !shouldStartScreenShare ? "Menghubungkan..." : "Gabung sekarang"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={!currentUser || joinRoom.isPending}
                onClick={() => handleJoinClick(true)}
                className="h-12 gap-2 rounded-full border-sky-200 bg-white/90 px-6 text-base font-medium text-primary hover:bg-sky-50"
              >
                <MonitorUp className="size-4" />
                Presentasikan
              </Button>
            </div>

            {isDeviceBlocked && (
              <p role="status" className="flex max-w-sm gap-2 rounded-2xl bg-white/90 px-4 py-3 text-left text-sm text-sky-900 shadow-sm">
                <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                {isMediaSupported()
                  ? "Kamera atau mikrofon tidak bisa diakses. Izinkan akses di pengaturan browser, atau gabung tanpa kamera/mikrofon."
                  : "Kamera dan mikrofon hanya bisa dipakai lewat HTTPS atau localhost. Kamu tetap bisa gabung untuk melihat dan mendengar."}
              </p>
            )}
            {joinRoom.isError && (
              <p role="alert" className="max-w-sm rounded-2xl bg-destructive/10 px-4 py-3 text-center text-sm text-destructive">
                Gagal masuk rapat. Coba lagi.
              </p>
            )}
          </section>
        </PageTransition>
      </div>
    );
  }

  return (
    <LiveKitRoom
      data-lk-theme="default"
      className="vmeet-room"
      // style inline, bukan class Tailwind: CSS LiveKit tidak di @layer sehingga mengalahkan utility Tailwind.
      style={{ height: "100dvh" }}
      serverUrl={joinRoom.data.serverUrl}
      token={joinRoom.data.token}
      connect={false}
      video={joinedChoices.videoEnabled ? { deviceId: joinedChoices.videoDeviceId } : false}
      audio={joinedChoices.audioEnabled ? { deviceId: joinedChoices.audioDeviceId } : false}
      options={{
        audioOutput: { deviceId: getSavedAudioOutput() },
        videoCaptureDefaults: { resolution: getVideoResolution(getSavedVideoQuality()) },
      }}
      onDisconnected={handleDisconnected}
    >
      <MeetingRoom roomCode={code} shouldStartScreenShare={shouldStartScreenShare} onLeave={handleDisconnected} />
    </LiveKitRoom>
  );
}

function RoomMessage({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh items-center justify-center p-6 text-center">{children}</div>;
}
