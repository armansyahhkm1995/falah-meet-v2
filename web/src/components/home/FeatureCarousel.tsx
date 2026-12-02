"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Link2, ShieldCheck, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type FeatureSlide = {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
};

const FEATURE_SLIDES: FeatureSlide[] = [
  {
    id: "share-link",
    icon: Link2,
    title: "Dapatkan tautan yang bisa dibagikan",
    description: "Klik Rapat baru untuk mendapatkan tautan yang dapat dikirim ke rekan kerja Anda.",
  },
  {
    id: "instant-or-later",
    icon: CalendarDays,
    title: "Rapat instan atau simpan tautan",
    description: "Mulai rapat langsung dalam satu klik atau simpan tautan untuk rapat berikutnya.",
  },
  {
    id: "secure-meeting",
    icon: ShieldCheck,
    title: "Rapat Anda aman",
    description: "Akses terintegrasi dengan SSO internal. Semua panggilan dienkripsi.",
  },
];

/// Carousel fitur di kolom kanan beranda, mengikuti tata letak referensi dengan gaya Vmeet.
export function FeatureCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const currentSlide = FEATURE_SLIDES[activeIndex];
  const SlideIcon = currentSlide.icon;

  const handlePrevious = () => {
    setActiveIndex((current) => (current - 1 + FEATURE_SLIDES.length) % FEATURE_SLIDES.length);
  };

  const handleNext = () => {
    setActiveIndex((current) => (current + 1) % FEATURE_SLIDES.length);
  };

  return (
    <section aria-label="Fitur Vmeet" className="flex flex-col items-center">
      <div className="flex w-full max-w-md items-center justify-between gap-2 sm:gap-4">
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label="Sebelumnya"
          onClick={handlePrevious}
          className="shrink-0 rounded-full text-slate-500 hover:bg-white/80 hover:text-primary"
        >
          <ChevronLeft className="size-5" />
        </Button>

        <div className="flex size-52 items-center justify-center rounded-full bg-sky-100/80 shadow-inner shadow-sky-200/60 sm:size-60">
          <div className="flex size-28 items-center justify-center rounded-full bg-(image:--falah-gradient) text-white shadow-(--falah-shadow) sm:size-32">
            <span key={`${currentSlide.id}-graphic`} className="vmeet-text-swap">
              <SlideIcon aria-hidden className="size-12 sm:size-14" strokeWidth={1.75} />
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label="Berikutnya"
          onClick={handleNext}
          className="shrink-0 rounded-full text-slate-500 hover:bg-white/80 hover:text-primary"
        >
          <ChevronRight className="size-5" />
        </Button>
      </div>

      <div key={`${currentSlide.id}-text`} className="mt-6 flex h-32 max-w-sm flex-col items-center justify-start text-center sm:h-34">
        <h2 className="vmeet-text-swap text-xl font-semibold text-slate-800 sm:text-2xl">{currentSlide.title}</h2>
        <p className="vmeet-text-swap mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">{currentSlide.description}</p>
      </div>

      <div role="tablist" aria-label="Pilih slide fitur" className="mt-6 flex items-center gap-2">
        {FEATURE_SLIDES.map((slide, index) => {
          const isSelected = index === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-label={`Slide ${index + 1}: ${slide.title}`}
              onClick={() => setActiveIndex(index)}
              className={cn(
                "size-2 cursor-pointer rounded-full transition-all",
                isSelected ? "w-5 bg-primary" : "bg-sky-200 hover:bg-sky-300",
              )}
            />
          );
        })}
      </div>
    </section>
  );
}
