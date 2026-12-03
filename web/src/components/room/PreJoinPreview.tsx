"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Video, VideoOff, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserAvatar } from "@/components/ui/user-avatar";
import { isMediaSupported, useDeviceList, useMediaStream } from "@/hooks/useMediaPreview";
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

  const microphones = useDeviceList("audioinput", isAudioEnabled);
  const speakers = useDeviceList("audiooutput", isAudioEnabled);
  const cameras = useDeviceList("videoinput", isVideoEnabled);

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
          <div className="flex size-full flex-col items-center justify-center gap-2 px-4 pb-14 text-center md:gap-3 md:pb-0">
            <UserAvatar
              name={userName}
              picture={userPicture}
              className="size-14 shadow-(--falah-shadow) md:size-20"
              fallbackClassName="text-xl md:text-2xl"
            />
            <p className="text-sm font-medium text-slate-600">Kamera dimatikan</p>
          </div>
        )}

        <span
          className={cn(
            "absolute top-3 left-3 rounded-full md:top-4 md:left-4 px-3 py-1 text-xs font-medium backdrop-blur",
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
            "absolute top-3 right-3 rounded-full backdrop-blur md:top-4 md:right-4",
            isVideoActive
              ? "bg-slate-900/45 text-white hover:bg-slate-900/65 hover:text-white"
              : "bg-white/90 text-slate-700 shadow-xs hover:bg-white",
          )}
        >
          <Volume2 className="size-4" />
        </Button>

        <div className="absolute bottom-3 left-1/2 flex md:bottom-4 -translate-x-1/2 items-center gap-3">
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

      <div className="flex flex-wrap items-center gap-2">
        <DevicePillSelect
          label="Mikrofon"
          fallbackLabel="Mikrofon bawaan"
          icon={<Mic className="size-4 shrink-0 text-primary" />}
          devices={microphones}
          value={audioDeviceId}
          onChange={onSelectAudioDevice}
        />
        {!canChooseAudioOutput() && (
          <Button
            type="button"
            variant="outline"
            onClick={() => void playTestSound(undefined)}
            title="Browser HP tidak bisa memilih speaker. Suara keluar lewat speaker, headset, atau Bluetooth yang sedang aktif."
            className="h-9 min-w-0 justify-between gap-1.5 rounded-full border-sky-200 bg-white/90 px-3 text-xs font-normal text-slate-700 shadow-xs hover:bg-white sm:text-[13px]"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <Volume2 aria-hidden className="size-4 shrink-0 text-primary" />
              <span className="truncate">Speaker perangkat</span>
            </span>
            <span className="shrink-0 font-medium text-primary">Tes</span>
          </Button>
        )}
        {canChooseAudioOutput() && (
          <DevicePillSelect
            label="Speaker"
            fallbackLabel="Speaker bawaan"
            icon={<Volume2 className="size-4 shrink-0 text-primary" />}
            devices={speakers}
            value={speakerId}
            onChange={handleSpeakerChange}
          />
        )}
        <DevicePillSelect
          label="Kamera"
          fallbackLabel="Kamera bawaan"
          icon={<Video className="size-4 shrink-0 text-primary" />}
          devices={cameras}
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
  fallbackLabel: string;
  icon: React.ReactNode;
  devices: MediaDeviceInfo[];
  value: string;
  onChange: (deviceId: string) => void;
};

function DevicePillSelect({ label, fallbackLabel, icon, devices, value, onChange }: DevicePillSelectProps) {
  if (devices.length === 0) {
    return (
      <span className="inline-flex h-9 items-center gap-2 rounded-full border border-sky-200 bg-white/90 px-3.5 text-sm text-slate-600 shadow-xs">
        {icon}
        <span className="max-w-36 truncate">{fallbackLabel}</span>
      </span>
    );
  }

  const selectedId = devices.some((device) => device.deviceId === value) ? value : devices[0].deviceId;

  return (
    <Select value={selectedId} onValueChange={(deviceId) => deviceId && onChange(deviceId)}>
      <SelectTrigger
        aria-label={label}
        className="h-9 w-auto max-w-52 gap-2 rounded-full border-sky-200 bg-white/90 px-3.5 text-sm text-slate-700 shadow-xs hover:bg-white"
      >
        {icon}
        <SelectValue className="truncate" />
      </SelectTrigger>
      <SelectContent>
        {devices.map((device, index) => (
          <SelectItem key={device.deviceId} value={device.deviceId}>
            {device.label || `${label} ${index + 1}`}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
