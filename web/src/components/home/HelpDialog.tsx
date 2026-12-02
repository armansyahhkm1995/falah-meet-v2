"use client";

import { HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

/// Tombol ikon bantuan (?) di header untuk panduan singkat penggunaan Vmeet.
export function HelpDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<Button type="button" variant="ghost" size="icon-lg" aria-label="Bantuan" className="rounded-full" />}>
        <HelpCircle className="size-5" />
      </DialogTrigger>
      <DialogContent className="flex flex-col gap-4 rounded-3xl p-6 sm:max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-xl font-semibold text-slate-800">Bantuan Vmeet</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Panduan singkat untuk memulai dan mengikuti rapat di Vmeet.
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-2.5 text-sm leading-relaxed text-slate-700">
          <li>• Gunakan tombol <strong>Mikrofon</strong> dan <strong>Kamera</strong> untuk mengecek perangkat sebelum masuk.</li>
          <li>• Klik <strong>Gabung sekarang</strong> untuk masuk ke ruang rapat, atau <strong>Presentasikan</strong> untuk langsung berbagi layar.</li>
          <li>• Jika kamera atau mikrofon diblokir, izinkan akses melalui ikon kunci di bilah alamat browser.</li>
        </ul>
      </DialogContent>
    </Dialog>
  );
}
