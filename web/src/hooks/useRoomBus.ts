"use client";

import { useCallback, useEffect, useRef } from "react";

type RoomBusOptions<T> = {
  /// Dipanggil sekali setelah kanal terbuka, mis. untuk meminta status terkini dari peserta lain.
  onOpen?: (post: (message: T) => void) => void;
  /// Dipanggil sesaat sebelum kanal ditutup, mis. untuk mengumumkan keluar.
  onClose?: (post: (message: T) => void) => void;
};

/// Kanal pesan antar-peserta untuk PROTOTIPE: BroadcastChannel, jadi hanya menjangkau tab/jendela
/// browser yang sama (cukup untuk mencoba dengan dua tab). Pesan tidak kembali ke pengirim, jadi
/// pemanggil menerapkan perubahan lokal sendiri.
/// Tim BE: ganti isinya dengan LiveKit data channel (`useDataChannel`) tanpa mengubah pemakainya.
export function useRoomBus<T>(
  roomCode: string,
  topic: string,
  onMessage: (message: T, post: (message: T) => void) => void,
  options: RoomBusOptions<T> = {},
) {
  const channelRef = useRef<BroadcastChannel | null>(null);
  const messageHandlerRef = useRef(onMessage);
  const optionsRef = useRef(options);

  useEffect(() => {
    messageHandlerRef.current = onMessage;
    optionsRef.current = options;
  });

  const post = useCallback((message: T) => channelRef.current?.postMessage(message), []);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(`vmeet:${roomCode}:${topic}`);
    channel.onmessage = (event: MessageEvent<T>) => messageHandlerRef.current(event.data, post);
    channelRef.current = channel;
    optionsRef.current.onOpen?.(post);
    return () => {
      optionsRef.current.onClose?.(post);
      channel.close();
      channelRef.current = null;
    };
  }, [roomCode, topic, post]);

  return post;
}
