// Nama perangkat dari browser apa adanya kurang enak dibaca: "Default - MacBook Air Microphone (Built-in)",
// "MacBook Air Camera (0000:0001)". Di sini dirapikan menjadi nama utama + keterangan kecil.
const HARDWARE_ID = /\s*\((?:[0-9a-f]{4}:[0-9a-f]{4}|[0-9a-f]{4,})\)\s*$/i;
const BUILT_IN = /\s*\(built-in\)\s*$/i;
const SYSTEM_DEFAULT = /^(default|communications)\s*-\s*/i;

export type DeviceLabel = { name: string; note: string | null };

export function describeDevice(rawLabel: string, fallback: string): DeviceLabel {
  const label = rawLabel.trim();
  if (!label) return { name: fallback, note: null };
  const isSystemDefault = SYSTEM_DEFAULT.test(label);
  const base = label.replace(SYSTEM_DEFAULT, "");
  const isBuiltIn = BUILT_IN.test(base);
  const name = base.replace(BUILT_IN, "").replace(HARDWARE_ID, "").trim() || fallback;
  if (isSystemDefault) return { name: "Sama seperti sistem", note: name };
  return { name, note: isBuiltIn ? "Bawaan perangkat" : null };
}
