"use client";

import { useEffect, type ReactNode } from "react";
import { useCurrentUser } from "@/hooks/useVmeet";
import { UnauthenticatedError, redirectToLogin } from "@/services/vmeetApi";

/// Pembungkus halaman yang butuh login. Konten baru tampil setelah sesi terkonfirmasi oleh API;
/// sesi tidak valid → langsung ke /login. Juga memuat ulang halaman yang dipulihkan dari cache
/// Back/Forward (bfcache), agar sesi dicek ulang setelah logout.
export function SessionGuard({ children }: { children: ReactNode }) {
  const { data: currentUser, error } = useCurrentUser();
  const isUnauthenticated = error instanceof UnauthenticatedError;

  // Navigasi adalah efek samping ke sistem luar (browser), jadi dijalankan di effect.
  useEffect(() => {
    if (isUnauthenticated) redirectToLogin();
  }, [isUnauthenticated]);

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  if (!currentUser) return null;
  return children;
}
