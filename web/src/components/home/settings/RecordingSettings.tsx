"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CircleAlert, Download, Film, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/home/settings/EmptyState";
import { formatDateTime } from "@/lib/format";
import {
  buildPlaceholderDownload,
  deleteRecordingEntry,
  formatFileSize,
  subscribeRecordings,
  toRecordingView,
  type RecordingEntry,
  type RecordingView,
} from "@/lib/recordings";

// useSyncExternalStore butuh snapshot yang stabil: string mentah di localStorage, di-parse sekali per perubahan.
const readRaw = () => localStorage.getItem("vmeet-prototype-recordings") ?? "[]";

const formatDuration = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  return minutes > 0 ? `${minutes} mnt ${seconds % 60} dtk` : `${seconds} dtk`;
};

/// Tab Rekaman (hanya host): rekaman yang berjalan, diproses, dan siap diunduh.
export function RecordingSettings({ userId }: { userId?: string }) {
  const raw = useSyncExternalStore(subscribeRecordings, readRaw, () => "[]");
  const [now, setNow] = useState(() => Date.now());
  const [pendingDelete, setPendingDelete] = useState<RecordingEntry | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const views = (JSON.parse(raw) as RecordingEntry[]).filter((entry) => entry.ownerId === userId).map((entry) => toRecordingView(entry, now));
  const ready = views.filter((view): view is Extract<RecordingView, { kind: "ready" }> => view.kind === "ready");
  const pending = views.filter((view) => view.kind !== "ready");

  const handleDownload = (entry: RecordingEntry) => {
    const url = URL.createObjectURL(buildPlaceholderDownload(entry));
    const link = document.createElement("a");
    link.href = url;
    link.download = `rekaman-${entry.roomCode}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (views.length === 0) {
    return <EmptyState icon={Film} title="Belum ada rekaman" description="Rekaman dari rapat yang kamu buat akan muncul di sini." />;
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">Prototipe: rekaman hanya catatan di browser ini dan berkas unduhannya contoh.</p>

      {pending.length > 0 && (
        <ul className="flex flex-col gap-2.5">
          {pending.map((view) => (
            <li key={view.entry.id} className="flex items-center gap-3 rounded-2xl border border-sky-100 bg-sky-50/50 p-3">
              <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-primary ring-1 ring-sky-100">
                {view.kind === "recording" ? <CircleAlert className="size-5 text-red-500" /> : <Loader2 className="size-5 animate-spin motion-reduce:animate-none" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800">
                  {view.kind === "recording" ? "Sedang merekam" : `Sedang diproses ${view.kind === "processing" ? view.progress : 0}%`}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Kode: <span className="font-mono">{view.entry.roomCode}</span>
                  {view.kind === "recording" ? " · diproses setelah rekaman berhenti" : ` · perkiraan siap dalam ${view.etaSeconds} dtk`}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {ready.length > 0 && (
        <ul className="flex flex-col gap-2.5">
          {ready.map((view) => (
            <li key={view.entry.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-100 bg-white p-3 shadow-xs transition-colors hover:bg-sky-50/50">
              <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-primary ring-1 ring-sky-100">
                <Film className="size-5" />
              </span>
              <div className="min-w-0 flex-1 basis-32">
                <p className="truncate font-mono text-sm font-medium text-slate-800">{view.entry.roomCode}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatDateTime(view.entry.startedAt)} · {formatDuration(view.durationSeconds)} · {view.entry.resolution} · {formatFileSize(view.sizeBytes)}
                </p>
              </div>
              <Button type="button" size="sm" onClick={() => handleDownload(view.entry)} className="h-9 shrink-0 gap-1.5 rounded-full px-4 text-xs">
                <Download aria-hidden className="size-3.5" />
                Unduh
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                aria-label={`Hapus rekaman ${view.entry.roomCode}, ${formatDateTime(view.entry.startedAt)}`}
                onClick={() => setPendingDelete(view.entry)}
                className="shrink-0 rounded-full text-slate-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        onOpenChange={(isOpen) => !isOpen && setPendingDelete(null)}
        icon={Trash2}
        tone="danger"
        title="Hapus rekaman ini?"
        description={pendingDelete ? `Rekaman ${pendingDelete.roomCode}, ${formatDateTime(pendingDelete.startedAt)} akan hilang dan tidak bisa dikembalikan.` : ""}
        confirmLabel="Hapus"
        onConfirm={() => {
          if (pendingDelete) deleteRecordingEntry(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
