"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sketch, type SketchElement } from "@/components/ui/excalidraw/sketch";

type WhiteboardStageProps = {
  elements: SketchElement[];
  remoteRevision: number;
  onSyncElements: (elements: SketchElement[]) => void;
  /// Hanya pembuat rapat yang bisa menutup papan tulis; peserta lain tidak diberi tombol tutup.
  onClose?: () => void;
};

/// Papan tulis kolaboratif di panggung rapat menggunakan Fitcomp Excalidraw (Sketch).
export function WhiteboardStage({ elements, remoteRevision, onSyncElements, onClose }: WhiteboardStageProps) {
  return (
    <div className="relative size-full overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-[0_10px_30px_-12px_rgb(31_122_224/0.25)]">
      <Sketch
        key={remoteRevision}
        initialElements={elements}
        onChange={onSyncElements}
        defaultTool="free"
        className="h-full rounded-none border-0"
      />
      {onClose && (
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={onClose}
        className="absolute right-3 bottom-3 z-20 gap-1.5 rounded-full bg-white/95 px-3.5 shadow-md backdrop-blur hover:bg-sky-50"
      >
        <X className="size-3.5" />
        Tutup papan tulis
      </Button>
      )}
    </div>
  );
}
