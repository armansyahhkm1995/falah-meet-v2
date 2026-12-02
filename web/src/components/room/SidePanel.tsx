"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/useMeetingRoom";
import { MEETING_PANEL_TITLES, type MeetingPanel } from "@/lib/meeting";

type SidePanelProps = { panel: MeetingPanel | null; onClose: () => void; children: ReactNode };

/// Panel alat rapat: kartu di kanan panggung (desktop), bottom sheet Drawer Fitcomp (mobile).
export function SidePanel({ panel, onClose, children }: SidePanelProps) {
  const isMobile = useIsMobile();
  const title = panel ? MEETING_PANEL_TITLES[panel] : "";

  if (isMobile) {
    return (
      <Drawer open={panel !== null} onOpenChange={(isOpen) => !isOpen && onClose()} swipeDirection="down" showSwipeHandle>
        <DrawerContent className="h-[78dvh] rounded-t-3xl">
          <DrawerHeader className="flex-row items-center justify-between px-5 pt-1 pb-3">
            <DrawerTitle className="text-lg font-semibold text-slate-800">{title}</DrawerTitle>
            <DrawerDescription className="sr-only">Panel {title.toLowerCase()} ruang rapat</DrawerDescription>
            <PanelCloseButton title={title} onClose={onClose} />
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  if (!panel) return null;

  return (
    <aside
      aria-label={title}
      className="vmeet-panel-in flex w-[22rem] shrink-0 flex-col overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-[0_10px_30px_-12px_rgb(31_122_224/0.25)]"
    >
      <header className="flex items-center justify-between border-b border-sky-50 px-5 py-4">
        <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
        <PanelCloseButton title={title} onClose={onClose} />
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </aside>
  );
}

function PanelCloseButton({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <Button variant="ghost" size="icon" aria-label={`Tutup ${title.toLowerCase()}`} onClick={onClose} className="rounded-full text-slate-500 hover:bg-sky-50">
      <X />
    </Button>
  );
}
