"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, ChevronDown, Mic, MicOff, Video, VideoOff, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DevicePicker } from "@/components/ui/device-select";
import { UserAvatar } from "@/components/ui/user-avatar";
import { isMediaSupported, requestMediaPermission, useDeviceAvailability, useMediaStream } from "@/hooks/useMediaPreview";
import { canChooseAudioOutput, getSavedAudioOutput, playTestSound, saveAudioOutput } from "@/lib/audioOutput";
import { cn } from "@/lib/utils";

type PreJoinPreviewProps = {
  userName: string;
  userPicture?: string | null;
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;
  audioDeviceId: string;
  videoDeviceId: string;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onSelectAudioDevice: (deviceId: string) => void;
  onSelectVideoDevice: (deviceId: string) => void;
  onDeviceBlocked: () => void;
};

/// Pratinjau kamera & kontrol perangkat pra-gabung bergaya Vmeet.
export function PreJoinPreview({
  userName,
  userPicture,
  isAudioEnabled,
  isVideoEnabled,
  audioDeviceId,
  videoDeviceId,
  onToggleAudio,
  onToggleVideo,
  onSelectAudioDevice,
  onSelectVideoDevice,
  onDeviceBlocked,
}: PreJoinPreviewProps) {
  const [speakerId, setSpeakerId] = useState(() => getSavedAudioOutput() ?? "");
  const [hasStreamError, setHasStreamError] = useState(false);
  const [permissionVersion, setPermissionVersion] = useState(0);

  const micState = useDeviceAvailability("audioinput", `${isAudioEnabled}-${permissionVersion}`);
  const speakerState = useDeviceAvailability("audiooutput", `${isAudioEnabled}-${permissionVersion}`);
  const cameraState = useDeviceAvailability("videoinput", `${isVideoEnabled}-${permissionVersion}`);

  // iPhone dan sebagian besar HP tidak mengizinkan web memilih speaker: itu bukan gangguan, jadi jangan diperingatkan.
  const isSpeakerFollowingDevice =
    isMediaSupported() &&
    (!canChooseAudioOutput() || (speakerState.devices.length === 0 && !speakerState.needsPermission && !speakerState.isDenied));

  const handleRequestPermission = async (kind: MediaDeviceKind) => {
    const granted = await requestMediaPermission(kind);
    if (granted) {
      setPermissionVersion((v) => v + 1);
      return;
    }
    onDeviceBlocked();
  };

  const handleSpeakerChange = (deviceId: string) => {
    setSpeakerId(deviceId);
    saveAudioOutput(deviceId);
  };

  const handleBlocked = () => {
    setHasStreamError(true);
    onDeviceBlocked();
  };

  const isVideoActive = isVideoEnabled && !hasStreamError && isMediaSupported();

  return (
    <section aria-label="Pratinjau perangkat" className="flex flex-col gap-4">
      <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-sky-100 bg-linear-to-b from-[#daeefd] to-[#f7fbff] shadow-2xl shadow-sky-900/10">
        {isVideoActive ? (
          <ActiveCameraFeed deviceId={videoDeviceId || undefined} onBlocked={handleBlocked} />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-3 px-4 pb-14 text-center md:pb-0">
            <UserAvatar
              name={userName}
              picture={userPicture}
              className="size-20 shadow-(--falah-shadow)"
              fallbackClassName="text-2xl"
            />
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-sm font-medium text-slate-600 shadow-xs">
              <VideoOff aria-hidden className="size-4" />
              Kamera dimatikan
            </p>
          </div>
        )}

        <span
          className={cn(
            "absolute top-4 left-4 rounded-full px-3 py-1 text-xs font-medium backdrop-blur",
            isVideoActive ? "bg-slate-900/45 text-white" : "bg-white/90 text-slate-700 shadow-xs",
          )}
        >
          Anda
        </span>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Tes speaker"
          onClick={() => void playTestSound(speakerId || undefined)}
          className={cn(
            "absolute top-4 right-4 rounded-full backdrop-blur",
            isVideoActive
              ? "bg-slate-900/45 text-white hover:bg-slate-900/65 hover:text-white"
              : "bg-white/90 text-slate-700 shadow-xs hover:bg-white",
          )}
        >
          <Volume2 className="size-4" />
        </Button>

        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label={isAudioEnabled ? "Matikan mikrofon" : "Nyalakan mikrofon"}
            aria-pressed={isAudioEnabled}
            onClick={onToggleAudio}
            className={cn(
              "size-12 rounded-full shadow-md transition-colors",
              isAudioEnabled
                ? "bg-white/95 text-slate-800 hover:bg-white"
                : "bg-red-500 text-white hover:bg-red-600 hover:text-white",
            )}
          >
            {isAudioEnabled ? <Mic className="size-5" /> : <MicOff className="size-5" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label={isVideoEnabled ? "Matikan kamera" : "Nyalakan kamera"}
            aria-pressed={isVideoEnabled}
            onClick={() => {
              setHasStreamError(false);
              onToggleVideo();
            }}
            className={cn(
              "size-12 rounded-full shadow-md transition-colors",
              isVideoEnabled
                ? "bg-white/95 text-slate-800 hover:bg-white"
                : "bg-red-500 text-white hover:bg-red-600 hover:text-white",
            )}
          >
            {isVideoEnabled ? <Video className="size-5" /> : <VideoOff className="size-5" />}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <DevicePillSelect
          label="Mikrofon"
          unavailableLabel="Mikrofon tidak tersedia"
          icon={<Mic className="size-4 shrink-0 text-primary" />}
          devices={micState.devices}
          needsPermission={micState.needsPermission}
          isDenied={micState.isDenied}
          onRequestPermission={() => void handleRequestPermission("audioinput")}
          value={audioDeviceId}
          onChange={onSelectAudioDevice}
        />
        {isSpeakerFollowingDevice ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => void playTestSound(undefined)}
            title="Browser HP tidak bisa memilih speaker. Suara keluar lewat speaker, headset, atau Bluetooth yang sedang aktif."
            className="h-9 w-full min-w-0 justify-between gap-1.5 rounded-full border-sky-200 bg-white/90 px-3 text-xs font-normal text-slate-700 shadow-xs hover:bg-white sm:text-[13px]"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <Volume2 aria-hidden className="size-4 shrink-0 text-primary" />
              <span className="truncate">Speaker perangkat</span>
            </span>
            <span className="shrink-0 font-medium text-primary">Tes</span>
          </Button>
        ) : (
          <DevicePillSelect
            label="Speaker"
            unavailableLabel="Speaker tidak tersedia"
            icon={<Volume2 className="size-4 shrink-0 text-primary" />}
            devices={speakerState.devices}
            needsPermission={speakerState.needsPermission}
            isDenied={speakerState.isDenied}
            onRequestPermission={() => void handleRequestPermission("audiooutput")}
            value={speakerId}
            onChange={handleSpeakerChange}
          />
        )}
        <DevicePillSelect
          label="Kamera"
          unavailableLabel="Kamera tidak tersedia"
          icon={<Video className="size-4 shrink-0 text-primary" />}
          devices={cameraState.devices}
          needsPermission={cameraState.needsPermission}
          isDenied={cameraState.isDenied}
          onRequestPermission={() => void handleRequestPermission("videoinput")}
          value={videoDeviceId}
          onChange={onSelectVideoDevice}
        />
      </div>
    </section>
  );
}

function ActiveCameraFeed({ deviceId, onBlocked }: { deviceId: string | undefined; onBlocked: () => void }) {
  const { stream, isBlocked } = useMediaStream("videoinput", deviceId);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (isBlocked) onBlocked();
  }, [isBlocked, onBlocked]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  return <video ref={videoRef} autoPlay muted playsInline className="size-full -scale-x-100 object-cover" />;
}

type DevicePillSelectProps = {
  label: string;
  unavailableLabel: string;
  icon: React.ReactNode;
  devices: MediaDeviceInfo[];
  needsPermission?: boolean;
  isDenied?: boolean;
  onRequestPermission?: () => void;
  value: string;
  onChange: (deviceId: string) => void;
};

function DevicePillSelect({
  label,
  unavailableLabel,
  icon,
  devices,
  needsPermission = false,
  isDenied = false,
  onRequestPermission,
  value,
  onChange,
}: DevicePillSelectProps) {
  if (devices.length === 0) {
    if (needsPermission && onRequestPermission) {
      return (
        <button
          type="button"
          onClick={onRequestPermission}
          title={`Klik untuk mengizinkan akses ${label.toLowerCase()}`}
          className="inline-flex h-9 w-full min-w-0 cursor-pointer items-center justify-between gap-1.5 rounded-full border border-sky-200 bg-white/90 px-3 text-xs text-slate-700 shadow-xs transition-colors hover:bg-white sm:text-[13px]"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            {icon}
            <span className="truncate">Izinkan {label.toLowerCase()}</span>
          </span>
          <ChevronDown aria-hidden className="size-3.5 shrink-0 opacity-40" />
        </button>
      );
    }

    const mediaSupported = isMediaSupported();
    const displayLabel = !mediaSupported
      ? `${label} butuh HTTPS`
      : isDenied
        ? `${label} diblokir`
        : unavailableLabel;
    const reason = !mediaSupported
      ? `Browser memblokir deteksi perangkat di HTTP non-localhost; gunakan HTTPS atau localhost`
      : isDenied
        ? `Izin ${label.toLowerCase()} diblokir di pengaturan situs browser. Klik ikon pengaturan di address bar untuk mengizinkan.`
        : `${label} tidak ditemukan di perangkat ini`;
    return (
      <span
        role="status"
        title={reason}
        className="inline-flex h-9 w-full min-w-0 items-center justify-between gap-1.5 rounded-full border border-amber-200 bg-amber-50/80 px-3 text-xs text-amber-800 shadow-xs sm:text-[13px]"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <AlertCircle aria-hidden className="size-3.5 shrink-0 text-amber-600" />
          <span className="truncate">{displayLabel}</span>
        </span>
        <ChevronDown aria-hidden className="size-3.5 shrink-0 opacity-40" />
      </span>
    );
  }

  return (
    <DevicePicker
      label={label}
      devices={devices}
      value={value}
      onChange={onChange}
      icon={icon}
      triggerClassName="h-9 rounded-full border-sky-200 bg-white/90 px-3 text-xs text-slate-700 shadow-xs hover:bg-white sm:text-[13px]"
    />
  );
}
