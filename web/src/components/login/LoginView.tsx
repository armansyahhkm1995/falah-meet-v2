"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageTransition } from "@/components/motion/PageTransition";
import { MeetingIllustration } from "@/components/login/MeetingIllustration";
import { DUMMY_ACCOUNTS } from "@/lib/dummyUsers";
import { InvalidCredentialsError, vmeetApi } from "@/services/vmeetApi";

const DEMO_ADMIN = DUMMY_ACCOUNTS.find((account) => account.role === "admin");
const DEMO_MEMBER = DUMMY_ACCOUNTS.find((account) => account.role === "member");

export function LoginView() {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo") ?? "/";
  const isAdminLogin = searchParams.get("admin") === "1";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Prototipe: kredensial dummy (lib/dummyUsers.ts). Tim BE mengganti ini dengan login sebenarnya.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const user = await vmeetApi.signIn(email, password);
      if (isAdminLogin && user.role !== "admin") {
        // Sesi non-admin tidak dipakai untuk menu Admin.
        await vmeetApi.logout();
        setErrorMessage("Akun ini bukan admin. Masuk dengan akun yang memiliki peran admin.");
        return;
      }
      const target = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/";
      window.location.assign(target);
    } catch (error) {
      setErrorMessage(error instanceof InvalidCredentialsError ? error.message : "Gagal masuk. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillDemo = (account: typeof DEMO_ADMIN) => {
    if (!account) return;
    setEmail(account.email);
    setPassword(account.password);
    setErrorMessage(null);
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
            <h1 className="text-2xl font-semibold text-slate-800">
              {isAdminLogin ? "Masuk sebagai admin" : "Hai, selamat datang kembali"}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {isAdminLogin
                ? "Menu Admin hanya bisa dibuka oleh pengguna dengan peran admin."
                : "Masuk untuk mulai rapat dan berkolaborasi bersama tim."}
            </p>
          </div>

          {isAdminLogin && (
            <p data-animate className="flex items-start gap-2 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900">
              <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
              Kamu akan kembali ke halaman sebelumnya setelah berhasil masuk.
            </p>
          )}

          {errorMessage && (
            <p data-animate role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-center text-sm text-destructive">
              {errorMessage}
            </p>
          )}

          <form data-animate onSubmit={handleSubmit} className="flex flex-col gap-3">
            <Input
              type="email"
              aria-label="Email"
              placeholder="Email kantor"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11"
              required
            />
            <Input
              type="password"
              aria-label="Kata sandi"
              placeholder="Kata sandi"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-11"
              required
            />
            <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 w-full rounded-xl">
              {isSubmitting ? "Memeriksa..." : "Masuk"}
            </Button>
          </form>

          <div data-animate className="rounded-xl border border-dashed border-sky-200 bg-sky-50/40 px-4 py-3 text-xs text-muted-foreground">
            <p className="font-medium text-slate-700">Akun demo (prototipe)</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="xs" className="rounded-full" onClick={() => fillDemo(DEMO_ADMIN)}>
                Isi akun admin
              </Button>
              <Button type="button" variant="outline" size="xs" className="rounded-full" onClick={() => fillDemo(DEMO_MEMBER)}>
                Isi akun anggota
              </Button>
            </div>
          </div>

          <p data-animate className="border-t pt-5 text-center text-xs text-muted-foreground">
            Versi prototipe: kredensial berupa data dummy dan sesi hanya tersimpan di browser ini.
          </p>
        </section>
      </PageTransition>
    </div>
  );
}
