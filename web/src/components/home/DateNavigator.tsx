"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { id as idLocale } from "date-fns/locale";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { ChevronLeft as arrowLeft2Light, ChevronRight as arrowRight2Light, CalendarDays as calendarLight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_CELL_PX = 64; // lebar satu tombol hari (w-16); dipakai untuk posisi penanda terpilih
const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
const weekdayFormat = new Intl.DateTimeFormat("id-ID", { weekday: "short" });
const titleFormat = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short" });

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const startOfWeek = (date: Date) => new Date(startOfDay(date).getTime() - date.getDay() * DAY_MS);
const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

interface DateNavigatorProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}

export function DateNavigator({ selectedDate, onSelectDate }: DateNavigatorProps) {
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const today = new Date();
  const weekStart = startOfWeek(selectedDate);
  const weekDays = Array.from({ length: 7 }, (_, index) => new Date(weekStart.getTime() + index * DAY_MS));
  const selectedIndex = selectedDate.getDay();
  const weekStripRef = useWeekSlideAnimation(weekStart.getTime());

  const handleCalendarSelect = (date: Date | undefined) => {
    if (!date) return;
    onSelectDate(startOfDay(date));
    setIsCalendarOpen(false);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-6">
      <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              aria-label="Buka kalender"
              className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-1 -ml-3 text-3xl transition-colors hover:bg-primary/5"
            />
          }
        >
          {/* key: judul baru diputar ulang animasinya tiap tanggal berganti */}
          <span key={selectedDate.toDateString()} className="vmeet-text-swap">
            {titleFormat.format(selectedDate)}
          </span>
          <AnimatedIcon icon={calendarLight} size={28} isHovered={isCalendarOpen} />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto rounded-3xl p-3 shadow-xl shadow-sky-900/10">
          <Calendar
            mode="single"
            locale={idLocale}
            weekStartsOn={0} // sama dengan strip mingguan (Minggu pertama), seperti Google Meet
            selected={selectedDate}
            defaultMonth={selectedDate}
            onSelect={handleCalendarSelect}
            className="vmeet-calendar [--cell-radius:9999px] [--cell-size:--spacing(9)]"
            components={{
              Chevron: ({ orientation }) => (
                <AnimatedIcon icon={orientation === "left" ? arrowLeft2Light : arrowRight2Light} size={18} trigger="hover" />
              ),
            }}
          />
        </PopoverContent>
      </Popover>

      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon-lg" aria-label="Minggu sebelumnya" onClick={() => onSelectDate(new Date(selectedDate.getTime() - 7 * DAY_MS))}>
          <AnimatedIcon icon={arrowLeft2Light} size={20} trigger="hover" />
        </Button>

        <div className="overflow-hidden">
          <div ref={weekStripRef} className="relative flex">
            {/* Satu penanda yang bergeser (bukan latar per tombol), sehingga perpindahan terlihat mulus. */}
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 w-16 rounded-2xl bg-primary/10 transition-transform duration-500"
              style={{ transform: `translateX(${selectedIndex * DAY_CELL_PX}px)`, transitionTimingFunction: EASE_OUT }}
            />
            {weekDays.map((day) => {
              const isSelected = isSameDay(day, selectedDate);
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={titleFormat.format(day)}
                  onClick={() => onSelectDate(day)}
                  className={cn(
                    "relative flex w-16 cursor-pointer flex-col items-center rounded-2xl py-2 text-sm transition-colors duration-300 hover:bg-muted/60",
                    isSelected && "text-primary hover:bg-transparent",
                    isSameDay(day, today) && "font-semibold",
                  )}
                >
                  <span className="text-xs uppercase">{weekdayFormat.format(day)}</span>
                  <span className="text-lg">{day.getDate()}</span>
                </button>
              );
            })}
          </div>
        </div>

        <Button variant="ghost" size="icon-lg" aria-label="Minggu berikutnya" onClick={() => onSelectDate(new Date(selectedDate.getTime() + 7 * DAY_MS))}>
          <AnimatedIcon icon={arrowRight2Light} size={20} trigger="hover" />
        </Button>
      </div>
    </div>
  );
}

/// Saat minggu berganti, deretan tanggal meluncur dari arah perpindahan (maju = dari kanan).
/// Sinkronisasi dengan DOM (Web Animations API), jadi memakai layout effect.
function useWeekSlideAnimation(weekStartTime: number) {
  const elementRef = useRef<HTMLDivElement>(null);
  const previousWeekRef = useRef(weekStartTime);

  useLayoutEffect(() => {
    const previousWeek = previousWeekRef.current;
    previousWeekRef.current = weekStartTime;
    const element = elementRef.current;
    if (!element || previousWeek === weekStartTime) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const direction = weekStartTime > previousWeek ? 1 : -1;
    element.animate(
      [
        { opacity: 0, transform: `translateX(${direction * 48}px)`, filter: "blur(4px)" },
        { opacity: 1, transform: "none", filter: "blur(0px)" },
      ],
      { duration: 400, easing: EASE_OUT },
    );
  }, [weekStartTime]);

  return elementRef;
}
