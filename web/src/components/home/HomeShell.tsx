"use client";

import dynamic from "next/dynamic";

// Beranda bergantung pada tanggal lokal browser dan sesi user, jadi dirender di client saja.
export const HomeShell = dynamic(() => import("./HomeView").then((module) => module.HomeView), { ssr: false });
