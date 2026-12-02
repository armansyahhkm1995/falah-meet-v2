"use client";

import { useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTransition } from "@/components/motion/PageTransition";
import { cn } from "@/lib/utils";

const RATING_STARS = [1, 2, 3, 4, 5] as const;

type PostLeaveViewProps = {
  onRejoin: () => void;
};

/// Layar setelah meninggalkan rapat: tombol gabung lagi, kembali ke beranda, dan umpan balik kualitas.
export function PostLeaveView({ onRejoin }: PostLeaveViewProps) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-(image:--falah-backdrop) px-4 py-10 text-center text-slate-800">
      <div aria-hidden className="vmeet-diagonal-lines pointer-events-none absolute inset-0" />
      <PageTransition routeKey="post-leave" className="relative flex w-full max-w-md flex-col items-center gap-6">
        <div data-animate className="flex items-center gap-2 text-xl font-semibold text-slate-800">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo statis kecil */}
          <img src="/falah-icon.png" alt="" width={40} height={40} />
          Vmeet
        </div>

        <h1 data-animate className="text-3xl font-semibold text-slate-800 sm:text-4xl">
          Anda meninggalkan rapat
        </h1>

        <div data-animate className="flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onRejoin}
            className="h-11 rounded-full bg-white/90 px-6 text-primary hover:bg-sky-50"
          >
            Gabung lagi
          </Button>
          <Button size="lg" nativeButton={false} render={<Link href="/" />} className="h-11 rounded-full px-6">
            Kembali ke layar utama
          </Button>
        </div>

        <FeedbackCard />
      </PageTransition>
    </div>
  );
}

function FeedbackCard() {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const displayedRating = hoveredRating || rating;

  return (
    <section
      data-animate
      aria-label="Umpan balik kualitas rapat"
      className="mt-2 w-full max-w-sm rounded-3xl border border-sky-100 bg-white/95 p-6 shadow-xl shadow-sky-900/10"
    >
      {isSubmitted ? (
        <p role="status" className="text-sm font-medium text-primary">
          Terima kasih atas masukan Anda!
        </p>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <p className="text-sm font-medium text-slate-700">Bagaimana kualitas audio dan video?</p>
          <div role="radiogroup" aria-label="Penilaian kualitas audio dan video" className="flex items-center gap-1">
            {RATING_STARS.map((star) => {
              const isFilled = star <= displayedRating;
              return (
                <Button
                  key={star}
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} bintang`}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  className="rounded-full hover:bg-amber-50"
                >
                  <Star className={cn("size-6 transition-colors", isFilled ? "fill-amber-400 text-amber-400" : "text-slate-300")} />
                </Button>
              );
            })}
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={rating === 0}
            onClick={() => setIsSubmitted(true)}
            className="rounded-full px-5"
          >
            Kirim masukan
          </Button>
        </div>
      )}
    </section>
  );
}
