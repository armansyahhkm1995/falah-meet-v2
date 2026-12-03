"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

const TONES = {
  primary: { media: "bg-sky-50 text-primary ring-sky-50/60", action: "" },
  danger: {
    media: "bg-red-50 text-red-600 ring-red-50/50",
    action: "bg-red-600 bg-none text-white shadow-[0_10px_22px_-12px_rgb(220_38_38/0.8)] hover:bg-red-700",
  },
} as const;

type ConfirmDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  icon: LucideIcon;
  tone?: keyof typeof TONES;
  title: string;
  description: string;
  children?: ReactNode;
  confirmLabel: string;
  isConfirmDisabled?: boolean;
  /** Dialog tidak menutup sendiri; pemanggil menutupnya setelah aksi berhasil. */
  onConfirm: () => void;
};

/// Dialog konfirmasi bersama (di atas Alert Dialog Fitcomp): ikon, judul, penjelasan, isian opsional, Batal + aksi.
export function ConfirmDialog({
  isOpen,
  onOpenChange,
  icon: Icon,
  tone = "primary",
  title,
  description,
  children,
  confirmLabel,
  isConfirmDisabled = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent size="sm" className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto rounded-3xl p-6 sm:max-w-sm">
        <AlertDialogHeader className="gap-2">
          <AlertDialogMedia className={cn("mb-2 size-14 rounded-2xl ring-8", TONES[tone].media)}>
            <Icon className="size-6" />
          </AlertDialogMedia>
          <AlertDialogTitle className="text-lg font-semibold text-slate-800">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-sm leading-relaxed">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter className="mx-0 mb-0 gap-3 rounded-none border-0 bg-transparent p-0">
          <AlertDialogCancel size="lg" className="h-11 rounded-full">
            Batal
          </AlertDialogCancel>
          <AlertDialogAction size="lg" disabled={isConfirmDisabled} onClick={onConfirm} className={cn("h-11 rounded-full", TONES[tone].action)}>
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
