"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePersistentUserChoices } from "@livekit/components-react";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import {
  Settings as settingLight,
  Video as videoLight,
  Mic as voiceLight,
  Volume2 as volumeUpLight,
  Film,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RecordingSettings } from "@/components/home/settings/RecordingSettings";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { isMediaSupported, useAudioLevel, useDeviceList, useMediaStream } from "@/hooks/useMediaPreview";
import { canChooseAudioOutput, getSavedAudioOutput, playTestSound, saveAudioOutput } from "@/lib/audioOutput";
import { useCurrentUser } from "@/hooks/useVmeet";
import { cn } from "@/lib/utils";

type SettingsTab = "audio" | "video" | "recordings";

const TABS: { id: SettingsTab; label: string; icon: LucideIcon }[] = [
  { id: "audio", label: "Audio", icon: voiceLight },
  { id: "video", label: "Video", icon: videoLight },
  { id: "recordings", label: "Rekaman", icon: Film },
];

/// Dialog Setelan bergaya Google Meet: navigasi kiri, isi kanan. Pilihan mikrofon & kamera disimpan
/// LiveKit di localStorage (dipakai layar pra-gabung); pengeras suara disimpan sendiri (lib/audioOutput).
export function SettingsDialog() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("audio");
  const [isOpen, setIsOpen] = useState(false);
  const { data: currentUser } = useCurrentUser();

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon-lg" aria-label="Setelan" className="rounded-full" />}>
        <AnimatedIcon icon={settingLight} size={22} isHovered={isOpen} />
      </DialogTrigger>
      <DialogContent className="w-[min(50rem,calc(100vw-2rem))] max-w-none gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-none">
        <div className="grid h-[min(34rem,calc(100dvh-4rem))] grid-cols-1 grid-rows-[auto_minmax(0,1fr)] md:grid-cols-[14rem_1fr] md:grid-rows-1">
          <nav aria-label="Kategori setelan" className="flex flex-wrap items-center gap-1 border-b px-4 pt-4 pb-3 md:flex-col md:items-stretch md:flex-nowrap md:border-r md:border-b-0 md:px-0 md:py-6 md:pr-3">
            <DialogTitle className="w-full px-1 pr-10 pb-1 text-xl font-normal md:mb-4 md:px-6 md:pb-0">Setelan</DialogTitle>
            <DialogDescription className="sr-only">Pilih mikrofon, pengeras suara, dan kamera untuk rapat.</DialogDescription>
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-current={activeTab === tab.id ? "page" : undefined}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-left text-sm transition-colors hover:bg-muted md:gap-4 md:rounded-l-none md:rounded-r-full md:py-3 md:pr-4 md:pl-6",
                  activeTab === tab.id && "bg-primary/10 font-medium text-primary hover:bg-primary/10",
                )}
              >
                <AnimatedIcon icon={tab.icon} size={20} trigger="none" />
                {tab.label}
              </button>
            ))}
          </nav>

          {/* key: membuka ulang perangkat saat ganti tab, sehingga kamera mati ketika tab Audio dibuka */}
          <div key={activeTab} className="vmeet-text-swap min-w-0 overflow-y-auto px-5 pt-5 pb-6 md:px-8 md:pt-16 md:pb-8">
            {activeTab === "audio" ? <AudioSettings /> : activeTab === "video" ? <VideoSettings /> : <RecordingSettings userId={currentUser?.id} />}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AudioSettings() {
  const { userChoices, saveAudioInputDeviceId } = usePersistentUserChoices({ preventSave: false });
  const { stream, isBlocked } = useMediaStream("audioinput", userChoices.audioDeviceId || undefined);
  const microphones = useDeviceList("audioinput", stream);
  const speakers = useDeviceList("audiooutput", stream);
  const level = useAudioLevel(stream);
  const [speakerId, setSpeakerId] = useState(() => getSavedAudioOutput() ?? "");

  const handleSpeakerChange = (deviceId: string) => {
    setSpeakerId(deviceId);
    saveAudioOutput(deviceId);
  };

  return (
    <div className="flex flex-col gap-8">
      <SettingRow label="Mikrofon" trailing={<MicLevel level={level} />}>
        <DeviceSelect
          label="Mikrofon"
          icon={voiceLight}
          devices={microphones}
          value={userChoices.audioDeviceId}
          onChange={saveAudioInputDeviceId}
          isBlocked={isBlocked}
        />
      </SettingRow>

      {canChooseAudioOutput() && (
        <SettingRow
          label="Pengeras Suara"
          trailing={
            <Button variant="ghost" className="rounded-full px-5 text-primary" onClick={() => void playTestSound(speakerId || undefined)}>
              Tes
            </Button>
          }
        >
          <DeviceSelect
            label="Pengeras suara"
            icon={volumeUpLight}
            devices={speakers}
            value={speakerId}
            onChange={handleSpeakerChange}
            isBlocked={isBlocked}
          />
        </SettingRow>
      )}
    </div>
  );
}

function VideoSettings() {
  const { userChoices, saveVideoInputDeviceId } = usePersistentUserChoices({ preventSave: false });
  const { stream, isBlocked } = useMediaStream("videoinput", userChoices.videoDeviceId || undefined);
  const cameras = useDeviceList("videoinput", stream);

  return (
    <SettingRow label="Kamera" trailing={<CameraPreview stream={stream} />}>
      <DeviceSelect
        label="Kamera"
        icon={videoLight}
        devices={cameras}
        value={userChoices.videoDeviceId}
        onChange={saveVideoInputDeviceId}
        isBlocked={isBlocked}
      />
    </SettingRow>
  );
}

function SettingRow({ label, trailing, children }: { label: string; trailing: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-primary">{label}</h3>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-6">
        <div className="min-w-0 flex-1">{children}</div>
        <div className="flex shrink-0 justify-start md:w-36 md:justify-center">{trailing}</div>
      </div>
    </section>
  );
}

interface DeviceSelectProps {
  label: string;
  icon: LucideIcon;
  devices: MediaDeviceInfo[];
  value: string;
  onChange: (deviceId: string) => void;
  isBlocked: boolean;
}

function DeviceSelect({ label, icon, devices, value, onChange, isBlocked }: DeviceSelectProps) {
  if (isBlocked || devices.length === 0) {
    return (
      <p role="status" className="rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground">
        {!isMediaSupported()
          ? "Kamera dan mikrofon hanya bisa dipakai lewat HTTPS atau localhost. Buka Vmeet lewat alamat tersebut."
          : isBlocked
            ? `Akses ${label.toLowerCase()} diblokir. Izinkan di pengaturan browser, lalu buka lagi Setelan.`
            : `Mencari ${label.toLowerCase()}...`}
      </p>
    );
  }

  const selectedId = devices.some((device) => device.deviceId === value) ? value : devices[0].deviceId;
  return (
    <Select value={selectedId} onValueChange={(deviceId) => deviceId && onChange(deviceId)}>
      <SelectTrigger aria-label={label} className="h-12 w-full gap-3 rounded-xl px-4">
        <AnimatedIcon icon={icon} size={20} trigger="none" />
        <SelectValue className="flex-1 truncate text-left" />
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

/// Indikator suara ala Meet: lingkaran biru dengan tiga batang yang naik-turun mengikuti suara.
function MicLevel({ level }: { level: number }) {
  const barHeights = [0.55, 1, 0.55].map((scale) => 4 + Math.round(level * 14 * scale));
  return (
    <span
      role="meter"
      aria-label="Level mikrofon"
      aria-valuenow={Math.round(level * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="flex size-10 items-center justify-center gap-0.75 rounded-full bg-primary"
    >
      {barHeights.map((height, index) => (
        <span key={index} className="w-1 rounded-full bg-white transition-[height] duration-75" style={{ height }} />
      ))}
    </span>
  );
}

function CameraPreview({ stream }: { stream: MediaStream | null }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Menempelkan stream kamera ke elemen <video> (sinkronisasi dengan DOM).
  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="aspect-video w-36 overflow-hidden rounded-xl bg-muted">
      {stream && <video ref={videoRef} autoPlay muted playsInline className="size-full -scale-x-100 object-cover" />}
    </div>
  );
}
