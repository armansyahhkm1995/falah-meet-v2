"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageTransition } from "@/components/motion/PageTransition";
import { MeetingIllustration } from "@/components/login/MeetingIllustration";
import { signInPrototype } from "@/services/vmeetApi";

const ERROR_MESSAGES: Record<string, string> = {
  FORBIDDEN_DOMAIN: "Akun Google tersebut tidak diizinkan masuk. Pastikan emailnya sudah terverifikasi, atau coba akun lain.",
  UNAUTHENTICATED: "Proses masuk dibatalkan atau kedaluwarsa. Silakan coba lagi.",
  UPSTREAM_ERROR: "Layanan login sedang bermasalah. Coba beberapa saat lagi.",
};
const DEFAULT_ERROR = "Gagal masuk. Silakan coba lagi.";

export function LoginView() {
  const searchParams = useSearchParams();
  const errorCode = searchParams.get("error");
  const returnTo = searchParams.get("returnTo") ?? "/";
  const [devName, setDevName] = useState("");

  // Prototipe: masuk cukup dengan nama (tanpa SSO). Tim BE mengganti ini dengan alur login sebenarnya.
  const handleDevSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    signInPrototype(devName);
    const target = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/";
    window.location.assign(target);
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-(image:--falah-backdrop) p-4 md:p-10">
      <div aria-hidden className="vmeet-diagonal-lines pointer-events-none absolute inset-0" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-32 size-96 rounded-full bg-sky-300/30" />
      <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-24 size-72 rounded-full border border-[#1f7ae0]/40" />

      <PageTransition
        routeKey="login"
        className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl shadow-sky-900/10 md:grid-cols-2"
      >
        {/* Gradasi latar = warna tepi gambar (atas #daeefd → bawah hampir putih), jadi gambar menyatu tanpa garis. */}
        <section data-animate className="hidden min-h-[36rem] flex-col bg-linear-to-b from-[#daeefd] to-[#fdfeff] md:flex">
          <p className="max-w-sm px-10 pt-10 text-2xl leading-snug text-slate-700">
            Permudah <span className="font-semibold text-[#1f7ae0]">meeting</span> dan{" "}
            <span className="font-semibold text-[#1f7ae0]">kolaborasi</span> antar tim, di mana saja!
          </p>
          <div className="relative min-h-0 flex-1">
            <MeetingIllustration />
          </div>
        </section>

        <section className="flex flex-col justify-center gap-6 px-6 py-12 sm:px-12">
          <div data-animate className="flex items-center justify-center gap-2 text-xl font-semibold text-slate-800">
            {/* eslint-disable-next-line @next/next/no-img-element -- logo statis kecil */}
            <img src="/falah-icon.png" alt="" width={32} height={32} />
            Vmeet
          </div>

          <div data-animate className="text-center">
            <h1 className="text-2xl font-semibold text-slate-800">Hai, selamat datang kembali</h1>
            <p className="mt-2 text-sm text-muted-foreground">Masuk untuk mulai rapat dan berkolaborasi bersama tim.</p>
          </div>

          {errorCode && (
            <p data-animate role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-center text-sm text-destructive">
              {ERROR_MESSAGES[errorCode] ?? DEFAULT_ERROR}
            </p>
          )}

          <form data-animate onSubmit={handleDevSubmit} className="flex flex-col gap-3">
            <Input
              aria-label="Nama"
              placeholder="Nama kamu"
              value={devName}
              onChange={(event) => setDevName(event.target.value)}
              className="h-11"
              required
            />
            <Button type="submit" size="lg" className="h-11 w-full rounded-xl">
              Masuk
            </Button>
          </form>

          <p data-animate className="border-t pt-5 text-center text-xs text-muted-foreground">
            Versi prototipe: cukup isi nama untuk mencoba alur rapat. Data hanya tersimpan di browser ini.
          </p>
        </section>
      </PageTransition>
    </div>
  );
}
