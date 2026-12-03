"use client";

import { useState } from "react";
import { useCurrentUser } from "@/hooks/useVmeet";

export type RoomIdentity = {
  /// Unik per tab (akun yang sama di dua tab dianggap dua peserta berbeda).
  id: string;
  name: string;
  isAdmin: boolean;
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

/// Identitas peserta di ruang rapat prototipe, diturunkan dari akun login (nama + peran).
export function useRoomIdentity(): RoomIdentity {
  const { data: user } = useCurrentUser();
  const [tabId] = useState(getTabId);
  return {
    id: `${user?.id ?? "tamu"}#${tabId}`,
    name: user?.name ?? "Peserta",
    isAdmin: user?.role === "admin",
  };
}
