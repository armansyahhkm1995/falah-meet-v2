"use client";

import { useCallback, useEffect, useRef } from "react";
import { acquireTransport, releaseTransport } from "@/lib/roomTransport";

type RoomBusOptions<T> = {
  /// Dipanggil sekali setelah kanal terbuka, mis. untuk meminta status terkini dari peserta lain.
  onOpen?: (post: (message: T) => void) => void;
  /// Dipanggil sesaat sebelum kanal ditutup, mis. untuk mengumumkan keluar.
  onClose?: (post: (message: T) => void) => void;
};

/// Kanal pesan antar-peserta untuk PROTOTIPE (lihat lib/roomTransport.ts). Pesan tidak kembali ke
/// pengirim, jadi pemanggil menerapkan perubahan lokal sendiri.
/// Tim BE: ganti dengan LiveKit data channel (`useDataChannel`) tanpa mengubah pemakainya.
export function useRoomBus<T>(
  roomCode: string,
  topic: string,
  onMessage: (message: T, post: (message: T) => void) => void,
  options: RoomBusOptions<T> = {},
) {
  const transportRef = useRef<ReturnType<typeof acquireTransport> | null>(null);
  const messageHandlerRef = useRef(onMessage);
  const optionsRef = useRef(options);

  useEffect(() => {
    messageHandlerRef.current = onMessage;
    optionsRef.current = options;
  });

  const post = useCallback((message: T) => transportRef.current?.post(topic, message), [topic]);

  useEffect(() => {
    const transport = acquireTransport(roomCode);
    transportRef.current = transport;
    const unsubscribe = transport.subscribe(topic, (message) => messageHandlerRef.current(message as T, post));
    optionsRef.current.onOpen?.(post);
    return () => {
      optionsRef.current.onClose?.(post);
      unsubscribe();
      transportRef.current = null;
      releaseTransport(roomCode);
    };
  }, [roomCode, topic, post]);

  return post;
}
