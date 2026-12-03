import type { RecordingResolution } from "@/lib/recordingResolution";

// PROTOTIPE: tidak ada server perekam. Rekaman hanya catatan di localStorage browser admin yang memulainya.
// Tim BE: ganti dengan API rekaman sebenarnya (daftar, unduh, hapus) dan layanan perekam/egress.

export type RecordingEntry = {
  id: string;
  roomCode: string;
  resolution: RecordingResolution;
  startedAt: string;
  /** Kosong selama rekaman masih berjalan. */
  stoppedAt: string | null;
  ownerId: string;
};

export type RecordingView =
  | { kind: "recording"; entry: RecordingEntry }
  | { kind: "processing"; entry: RecordingEntry; progress: number; etaSeconds: number }
  | { kind: "ready"; entry: RecordingEntry; sizeBytes: number; durationSeconds: number };

const STORAGE_KEY = "vmeet-prototype-recordings";
/// Lama simulasi pemrosesan setelah rekaman dihentikan.
const PROCESSING_MS = 8000;
const BYTES_PER_SECOND: Record<RecordingResolution, number> = { "720p": 250_000, "1080p": 600_000 };

export const readRecordings = (): RecordingEntry[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RecordingEntry[]) : [];
  } catch {
    return [];
  }
};

const writeRecordings = (entries: RecordingEntry[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  window.dispatchEvent(new Event("vmeet-recordings-changed"));
};

export const subscribeRecordings = (onChange: () => void) => {
  window.addEventListener("vmeet-recordings-changed", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("vmeet-recordings-changed", onChange);
    window.removeEventListener("storage", onChange);
  };
};

export const startRecordingEntry = (roomCode: string, resolution: RecordingResolution, ownerId: string, startedAt: string) => {
  const entries = readRecordings();
  if (entries.some((entry) => entry.roomCode === roomCode && entry.stoppedAt === null)) return;
  writeRecordings([{ id: `rec-${Date.now()}`, roomCode, resolution, startedAt, stoppedAt: null, ownerId }, ...entries]);
};

export const stopRecordingEntry = (roomCode: string) => {
  const stoppedAt = new Date().toISOString();
  writeRecordings(readRecordings().map((entry) => (entry.roomCode === roomCode && entry.stoppedAt === null ? { ...entry, stoppedAt } : entry)));
};

export const deleteRecordingEntry = (id: string) => writeRecordings(readRecordings().filter((entry) => entry.id !== id));

export const toRecordingView = (entry: RecordingEntry, now: number): RecordingView => {
  if (!entry.stoppedAt) return { kind: "recording", entry };
  const stoppedMs = new Date(entry.stoppedAt).getTime();
  const elapsed = now - stoppedMs;
  if (elapsed < PROCESSING_MS) {
    return { kind: "processing", entry, progress: Math.round((elapsed / PROCESSING_MS) * 100), etaSeconds: Math.ceil((PROCESSING_MS - elapsed) / 1000) };
  }
  const durationSeconds = Math.max(1, Math.round((stoppedMs - new Date(entry.startedAt).getTime()) / 1000));
  return { kind: "ready", entry, durationSeconds, sizeBytes: durationSeconds * BYTES_PER_SECOND[entry.resolution] };
};

/// Berkas pengganti untuk tombol Unduh (prototipe tidak menyimpan video sungguhan).
export const buildPlaceholderDownload = (entry: RecordingEntry) =>
  new Blob(
    [`Vmeet (prototipe)\nRekaman rapat ${entry.roomCode}\nMulai: ${entry.startedAt}\nResolusi: ${entry.resolution}\nBerkas video asli dihasilkan layanan perekam di backend.\n`],
    { type: "text/plain" },
  );

export const formatFileSize = (bytes: number) => (bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`);
