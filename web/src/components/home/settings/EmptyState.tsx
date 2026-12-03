import type { LucideIcon } from "lucide-react";

/// Tampilan "belum ada data" untuk tab Setelan.
export function EmptyState({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-sky-200 bg-sky-50/40 px-8 py-14 text-center">
      <span aria-hidden className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-(image:--falah-gradient) text-white shadow-(--falah-shadow)">
        <Icon className="size-6" />
      </span>
      <p className="font-medium text-slate-800">{title}</p>
      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}
