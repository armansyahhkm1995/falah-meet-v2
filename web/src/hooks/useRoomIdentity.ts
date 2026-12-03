"use client";

import { useState } from "react";
import { useCurrentUser } from "@/hooks/useVmeet";
import { isRoomHost } from "@/lib/roomHosts";

export type RoomIdentity = {
  /// Unik per tab (akun yang sama di dua tab dianggap dua peserta berbeda).
  id: string;
  /// Id akun (sama di semua tab milik akun itu).
  userId: string;
  name: string;
  /// Host = pembuat ruang rapat; hanya host yang boleh memakai tool rapat.
  isHost: boolean;
};

const TAB_ID_KEY = "vmeet-tab-id";

const getTabId = () => {
  try {
    const saved = sessionStorage.getItem(TAB_ID_KEY);
    if (saved) return saved;
    const created = Math.random().toString(36).slice(2, 8);
    sessionStorage.setItem(TAB_ID_KEY, created);
    return created;
  } catch {
    return "tab";
  }
};

/// Identitas peserta di ruang rapat prototipe, diturunkan dari akun login dan pembuat ruang (lib/roomHosts.ts).
export function useRoomIdentity(roomCode: string): RoomIdentity {
  const { data: user } = useCurrentUser();
  const [tabId] = useState(getTabId);
  return {
    id: `${user?.id ?? "tamu"}#${tabId}`,
    userId: user?.id ?? "tamu",
    name: user?.name ?? "Peserta",
    isHost: isRoomHost(roomCode, user?.id),
  };
}
