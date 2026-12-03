"use client";

import { Check, ChevronUp, Mic, MicOff, Video, VideoOff } from "lucide-react";
import { Track } from "livekit-client";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { ControlButton } from "@/components/room/ControlButton";
import { useDeviceControl, type DeviceSource } from "@/hooks/useMeetingRoom";
import { cn } from "@/lib/utils";

const DEVICE_COPY: Record<DeviceSource, { name: string; menuTitle: string }> = {
  [Track.Source.Microphone]: { name: "mikrofon", menuTitle: "Pilih mikrofon" },
  [Track.Source.Camera]: { name: "kamera", menuTitle: "Pilih kamera" },
};

/// Pill mikrofon/kamera: tombol nyala/mati + menu pilihan perangkat (desktop).
export function DeviceControl({ source }: { source: DeviceSource }) {
  const { isEnabled, isPending, isSupported, devices, activeDeviceId, toggleDevice, selectDevice } = useDeviceControl(source);
  const copy = DEVICE_COPY[source];
  const isMicrophone = source === Track.Source.Microphone;
  const OnIcon = isMicrophone ? Mic : Video;
  const OffIcon = isMicrophone ? MicOff : VideoOff;
  const label = !isSupported
    ? `Akses ${copy.name} butuh HTTPS atau localhost`
    : `${isEnabled ? "Matikan" : "Nyalakan"} ${copy.name}`;

  return (
    <div className={cn("flex shrink-0 items-center rounded-full transition-colors md:p-0.5", isEnabled ? "md:bg-sky-50" : "md:bg-red-50")}>
      <ControlButton
        label={label}
        tone={isEnabled ? "neutral" : "muted"}
        aria-pressed={isEnabled}
        disabled={isPending || !isSupported}
        onClick={toggleDevice}
        className={cn(isEnabled && "md:border-white")}
      >
        {isEnabled ? <OnIcon /> : <OffIcon />}
      </ControlButton>

      {isSupported && devices.length > 0 && (
        <Popover>
          <PopoverTrigger
            aria-label={copy.menuTitle}
            className={cn(
              "hidden size-8 cursor-pointer items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:flex",
              isEnabled ? "text-slate-600 hover:bg-sky-100" : "text-red-600 hover:bg-red-100",
            )}
          >
            <ChevronUp className="size-4" />
          </PopoverTrigger>
          <PopoverContent side="top" sideOffset={12} className="w-72 gap-1 rounded-2xl p-2">
            <PopoverTitle className="px-2 py-1.5 text-xs font-medium text-muted-foreground">{copy.menuTitle}</PopoverTitle>
            {devices.map((device) => {
              const isActive = device.deviceId === activeDeviceId;
              return (
                <button
                  key={device.deviceId}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => selectDevice(device.deviceId)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-xl px-2 py-2 text-left text-sm transition-colors hover:bg-sky-50",
                    isActive && "font-medium text-primary",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{device.label || `Perangkat ${copy.name}`}</span>
                  {isActive && <Check className="size-4 shrink-0" />}
                </button>
              );
            })}
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
