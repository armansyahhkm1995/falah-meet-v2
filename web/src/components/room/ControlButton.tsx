"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/// neutral = default, active = sedang menyala/terbuka, muted = mikrofon/kamera mati, danger = keluar.
export type ControlTone = "neutral" | "active" | "muted" | "danger";

const TONE_CLASSES: Record<ControlTone, string> = {
  neutral: "border-sky-100 bg-white text-slate-700 hover:bg-sky-50 hover:text-slate-900",
  active: "border-transparent bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary",
  muted: "border-transparent bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700",
  danger: "border-transparent bg-red-500 text-white shadow-[0_10px_22px_-12px_rgb(239_68_68/0.9)] hover:bg-red-600 hover:text-white",
};

type ControlButtonProps = ComponentProps<typeof Button> & { label: string; tone?: ControlTone };

/// Tombol bulat bar kontrol rapat dengan tooltip. Label juga dipakai sebagai aria-label.
export function ControlButton({ label, tone = "neutral", className, ...buttonProps }: ControlButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="outline"
            aria-label={label}
            className={cn(
              "size-12 shrink-0 rounded-full transition-colors max-[359px]:size-11 md:size-11 [&_svg:not([class*='size-'])]:size-[1.35rem] md:[&_svg:not([class*='size-'])]:size-[1.15rem]",
              TONE_CLASSES[tone],
              className,
            )}
            {...buttonProps}
          />
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
