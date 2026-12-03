"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Keyboard, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FeatureCarousel } from "@/components/home/FeatureCarousel";
import { HelpDialog } from "@/components/home/HelpDialog";
import { NewMeetingMenu } from "@/components/home/NewMeetingMenu";
import { ProfileMenu } from "@/components/home/ProfileMenu";
import { SettingsDialog } from "@/components/home/SettingsDialog";
import { PageTransition } from "@/components/motion/PageTransition";
import { useLiveClock } from "@/hooks/useLiveClock";
import { useCreateRoom, useCurrentUser } from "@/hooks/useVmeet";
import { parseRoomCode } from "@/lib/roomCode";

export function HomeView() {
  const router = useRouter();
  const { data: currentUser } = useCurrentUser();
  const createRoom = useCreateRoom();
  const { headerLabel } = useLiveClock();
  const [roomInput, setRoomInput] = useState("");

  const parsedRoomCode = parseRoomCode(roomInput);

  const handleJoinSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (parsedRoomCode) router.push(`/${parsedRoomCode}`);
  };

  const handleInstantMeeting = () => {
    createRoom.mutate(undefined, { onSuccess: (room) => router.push(`/${room.code}`) });
  };

  const handleCreateForLater = async () => {
    const room = await createRoom.mutateAsync();
    return room.code;
  };

  return (
    <PageTransition routeKey="home" className="flex min-h-dvh flex-col bg-(image:--falah-backdrop)">
      <header data-animate className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-2 text-xl font-semibold text-slate-800">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo statis kecil, tidak perlu optimasi next/image */}
          <img src="/falah-icon.png" alt="" width={32} height={32} />
          Vmeet
        </div>

        <div className="flex items-center gap-2">
          <span className="mr-2 hidden text-sm text-muted-foreground sm:inline">{headerLabel}</span>
          <HelpDialog />
          <SettingsDialog />
          {currentUser && (
            <>
              <span className="hidden max-w-48 truncate text-sm text-muted-foreground lg:inline">{currentUser.name}</span>
              <ProfileMenu user={currentUser} />
            </>
          )}
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-12 px-4 pt-4 pb-16 sm:px-8 lg:grid-cols-2 lg:gap-10">
        <section data-animate className="mx-auto max-w-xl text-center lg:mx-0 lg:text-left">
          <h1 className="text-4xl leading-[1.15] font-semibold text-slate-800 sm:text-5xl">
            Rapat video untuk seluruh tim Falah
          </h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
            Terhubung, berkolaborasi, dan rayakan pencapaian dari mana saja dengan Vmeet.
          </p>

          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-center lg:justify-start">
            <NewMeetingMenu
              isPending={createRoom.isPending}
              onCreateInstant={handleInstantMeeting}
              onCreateForLater={handleCreateForLater}
              onStartRoom={(code) => router.push(`/${code}`)}
            />

            <form onSubmit={handleJoinSubmit} className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
              <div className="relative flex-1 sm:flex-initial">
                <Keyboard aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  aria-label="Kode atau link rapat"
                  placeholder="Kode atau link"
                  value={roomInput}
                  onChange={(event) => setRoomInput(event.target.value)}
                  className="h-11 w-full rounded-full bg-white/90 pr-4 pl-10 sm:w-56 xl:w-64"
                />
              </div>
              <Button
                type="submit"
                variant="secondary"
                size="lg"
                disabled={!parsedRoomCode}
                className="h-11 rounded-full px-5"
              >
                Gabung
              </Button>
            </form>
          </div>

          {createRoom.isError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              Gagal membuat rapat. Coba lagi.
            </p>
          )}

          <hr className="my-8 border-sky-200/70" />
          <p className="text-sm text-muted-foreground">
            <Dialog>
              <DialogTrigger render={<Button type="button" variant="link" className="h-auto p-0 text-sm font-medium" />}>
                Pelajari lebih lanjut
              </DialogTrigger>
              <DialogContent className="flex flex-col gap-4 rounded-3xl p-6 sm:max-w-md">
                <DialogHeader className="pr-8">
                  <DialogTitle className="flex items-center gap-2 text-xl font-semibold text-slate-800">
                    <ShieldCheck aria-hidden className="size-5 text-primary" />
                    Tentang Vmeet
                  </DialogTitle>
                  <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                    Vmeet adalah platform rapat video internal Falah Tech berbasis LiveKit WebRTC dengan autentikasi SSO.
                  </DialogDescription>
                </DialogHeader>
                <ul className="flex flex-col gap-2 text-sm text-slate-700">
                  <li>• Mulai rapat instan atau buat tautan untuk dibagikan ke rekan tim.</li>
                  <li>• Berbagi layar, chat langsung, reaksi cepat, dan angkat tangan selama rapat.</li>
                  <li>• Koneksi media terenkripsi dan terintegrasi dengan akun SSO Anda.</li>
                </ul>
              </DialogContent>
            </Dialog>{" "}
            tentang Vmeet
          </p>
        </section>

        <div data-animate className="hidden md:block">
          <FeatureCarousel />
        </div>
      </main>
    </PageTransition>
  );
}
