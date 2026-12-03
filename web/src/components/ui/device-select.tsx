"use client";

import type { ReactNode } from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Check } from "lucide-react";
import { Select, SelectContent, SelectTrigger } from "@/components/ui/select";
import { describeDevice } from "@/lib/deviceLabel";
import { cn } from "@/lib/utils";

type DevicePickerProps = {
  /** Nama jenis perangkat, mis. "Mikrofon"; dipakai untuk aria-label dan nama cadangan. */
  label: string;
  devices: MediaDeviceInfo[];
  value: string | null;
  onChange: (deviceId: string) => void;
  disabled?: boolean;
  icon: ReactNode;
  /** Teks pengganti di tombol saat perangkat belum bisa dipilih. */
  placeholder?: string;
  triggerClassName?: string;
};

/// Pemilih perangkat (mikrofon, speaker, kamera) bersama untuk layar pra-gabung dan Setelan.
/// Nama perangkat dirapikan, daftar tidak terpotong oleh lebar tombol, dan tanda centang punya ruang sendiri.
export function DevicePicker({ label, devices, value, onChange, disabled = false, icon, placeholder, triggerClassName }: DevicePickerProps) {
  const options = devices.map((device, index) => ({ id: device.deviceId, ...describeDevice(device.label, `${label} ${index + 1}`) }));
  const selected = options.find((option) => option.id === value) ?? options[0];

  return (
    <Select
      items={options.map((option) => ({ value: option.id, label: option.name }))}
      value={selected?.id ?? null}
      onValueChange={(deviceId) => deviceId && onChange(deviceId)}
      disabled={disabled}
    >
      <SelectTrigger aria-label={label} className={cn("w-full min-w-0 gap-2", triggerClassName)}>
        {icon}
        <span className="min-w-0 flex-1 truncate text-left">{placeholder ?? selected?.name ?? label}</span>
      </SelectTrigger>
      <SelectContent
        align="start"
        alignItemWithTrigger={false}
        sideOffset={8}
        className="w-auto max-w-[min(24rem,calc(100vw-2rem))] min-w-(--anchor-width) rounded-2xl border border-sky-100 p-1.5 shadow-xl shadow-sky-900/10 ring-0"
      >
        <p className="px-3 pt-1.5 pb-1 text-xs font-medium text-muted-foreground">{label}</p>
        {options.map((option) => (
          <SelectPrimitive.Item
            key={option.id}
            value={option.id}
            className="group/device flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-700 outline-none select-none data-highlighted:bg-sky-50 data-selected:text-primary"
          >
            <span className="min-w-0 flex-1">
              <SelectPrimitive.ItemText className="block truncate font-medium">{option.name}</SelectPrimitive.ItemText>
              {option.note && <span className="block truncate text-xs text-muted-foreground">{option.note}</span>}
            </span>
            <SelectPrimitive.ItemIndicator className="flex size-5 shrink-0 items-center justify-center rounded-full bg-(image:--falah-gradient) text-white">
              <Check className="size-3" strokeWidth={3} />
            </SelectPrimitive.ItemIndicator>
          </SelectPrimitive.Item>
        ))}
      </SelectContent>
    </Select>
  );
}
