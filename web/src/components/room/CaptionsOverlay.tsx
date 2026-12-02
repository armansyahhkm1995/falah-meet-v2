"use client";

type CaptionsOverlayProps = {
  isEnabled: boolean;
  isSupported: boolean;
  captionText: string;
};

/// Bar teks langsung di bagian bawah panggung rapat saat fitur teks diaktifkan.
export function CaptionsOverlay({ isEnabled, isSupported, captionText }: CaptionsOverlayProps) {
  if (!isEnabled) return null;

  const displayText = !isSupported
    ? "Teks otomatis tidak didukung oleh browser ini."
    : captionText || "Mendengarkan suara untuk menampilkan teks...";

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute bottom-4 left-1/2 z-10 max-w-[min(42rem,calc(100%-2rem))] -translate-x-1/2 rounded-2xl bg-slate-900/85 px-4 py-2.5 text-center text-sm text-white shadow-lg backdrop-blur"
    >
      {displayText}
    </div>
  );
}
