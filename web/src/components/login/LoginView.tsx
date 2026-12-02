"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageTransition } from "@/components/motion/PageTransition";
import { MeetingIllustration } from "@/components/login/MeetingIllustration";
import { useAuthProviders } from "@/hooks/useVmeet";
import { buildLoginUrl } from "@/services/vmeetApi";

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
  const { data: authProviders } = useAuthProviders();
  const [devName, setDevName] = useState("");

  const providers = authProviders?.providers ?? [];
  const isGoogleEnabled = providers.includes("google");
  const googleDomains = authProviders?.googleAllowedDomains ?? [];

  const handleDevSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    window.location.assign(buildLoginUrl("dev", returnTo, devName));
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

          {providers.includes("dev") ? (
            <form data-animate onSubmit={handleDevSubmit} className="flex flex-col gap-3">
              <Input
                aria-label="Nama (mode pengembangan)"
                placeholder="Nama kamu (mode pengembangan)"
                value={devName}
                onChange={(event) => setDevName(event.target.value)}
                className="h-11"
                required
              />
              <Button type="submit" size="lg" className="h-11 w-full rounded-xl">
                Masuk (dev)
              </Button>
            </form>
          ) : (
            <div data-animate className="flex flex-col gap-4">
              <Button
                size="lg"
                className="h-11 w-full gap-2 rounded-xl text-sm"
                disabled={!providers.includes("sderp")}
                nativeButton={false}
                render={<a href={buildLoginUrl("sderp", returnTo)} />}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- logo statis kecil */}
                <img src="/sd-erp-logo.png" alt="" width={20} height={20} className="rounded bg-white p-0.5 object-contain" />
                Masuk dengan SD-ERP
              </Button>

              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                Atau masuk menggunakan
                <span className="h-px flex-1 bg-border" />
              </div>

              {isGoogleEnabled ? (
                <Button
                  variant="outline"
                  size="lg"
                  className="h-11 w-full gap-2 rounded-xl text-sm"
                  nativeButton={false}
                  render={<a href={buildLoginUrl("google", returnTo)} />}
                >
                  <GoogleLogo />
                  Google
                </Button>
              ) : (
                <Button variant="outline" size="lg" className="h-11 w-full gap-2 rounded-xl text-sm" disabled>
                  <GoogleLogo />
                  Google (belum diaktifkan)
                </Button>
              )}
              {googleDomains.length > 0 && (
                <p className="text-center text-xs text-muted-foreground">
                  Login Google khusus email {googleDomains.map((domain) => `@${domain}`).join(", ")}
                </p>
              )}
            </div>
          )}

          <p data-animate className="border-t pt-5 text-center text-xs text-muted-foreground">
            Tim Falah Tech masuk dengan SD-ERP. Yang lain cukup pakai akun Google, tanpa perlu daftar.
          </p>
        </section>
      </PageTransition>
    </div>
  );
}

// Logo "G" resmi sesuai panduan tombol Sign in with Google.
function GoogleLogo() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="size-5">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
