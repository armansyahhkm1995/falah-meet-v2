"use client";

import { useEffect, useState } from "react";

const CLOCK_INTERVAL_MS = 15_000;

const formatTime = (date: Date) =>
  date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

const formatHeaderDateTime = (date: Date) => {
  const time = formatTime(date);
  const weekday = date.toLocaleDateString("id-ID", { weekday: "short" });
  const dayMonth = date.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  return `${time} • ${weekday}, ${dayMonth}`;
};

/// Mengembalikan waktu saat ini yang diperbarui berkala, aman untuk SSR/client.
export function useLiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, CLOCK_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, []);

  return {
    timeLabel: formatTime(now),
    headerLabel: formatHeaderDateTime(now),
  };
}
