"use client";

import { useState } from "react";
import { Disc } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { RECORDING_RESOLUTIONS, type RecordingResolution } from "@/lib/recordingResolution";
import { cn } from "@/lib/utils";

type RecordingStartDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onStart: (resolution: RecordingResolution) => void;
};

/// Dipilih sebelum merekam: resolusi hasil rekaman.
export function RecordingStartDialog({ isOpen, onOpenChange, onStart }: RecordingStartDialogProps) {
  const [choice, setChoice] = useState<RecordingResolution>("720p");
  const resolution = choice;

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      icon={Disc}
      title="Pilih resolusi rekaman"
      description="Semua peserta akan melihat tanda bahwa rapat sedang direkam."
      confirmLabel="Mulai rekam"
      onConfirm={() => {
        onOpenChange(false);
        onStart(resolution);
      }}
    >
      <RadioGroup aria-label="Resolusi rekaman" value={resolution} onValueChange={(value) => setChoice(value as RecordingResolution)}>
        {RECORDING_RESOLUTIONS.map((option) => {
          return (
            <label
              key={option.value}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-2xl border border-sky-100 p-3 text-left transition-colors hover:bg-sky-50/60",
                resolution === option.value && "border-primary bg-sky-50",
              )}
            >
              <RadioGroupItem value={option.value} className="mt-0.5" />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-slate-800">{option.title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                  {option.description}
                </span>
              </span>
            </label>
          );
        })}
      </RadioGroup>
    </ConfirmDialog>
  );
}
