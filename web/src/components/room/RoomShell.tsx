"use client";

import dynamic from "next/dynamic";

// Ruang rapat memakai WebRTC dan API perangkat browser, jadi tidak dirender di server.
export const RoomShell = dynamic(() => import("./RoomView").then((module) => module.RoomView), { ssr: false });
