"use client";

// PROTOTIPE: transport pesan ruang rapat. Dua jalur sekaligus:
//  - BroadcastChannel: instan antar tab di browser yang sama.
//  - /api/room-bus (Redis): lintas perangkat, dibaca dengan polling.
// Jika Redis belum dihubungkan (HTTP 503), hanya jalur pertama yang dipakai.
// Tim BE: ganti seluruh berkas ini dengan LiveKit data channel.

type Envelope = { mid: string; from: string; topic: string; message: unknown };
type Listener = (message: unknown) => void;

const POLL_VISIBLE_MS = 800;
const POLL_HIDDEN_MS = 4000;
const MAX_SEEN_MESSAGES = 500;
const KEEPALIVE_MAX_CHARS = 60_000;

const randomId = () => Math.random().toString(36).slice(2, 10);

class RoomTransport {
  private readonly listeners = new Map<string, Set<Listener>>();
  private readonly seen = new Set<string>();
  private readonly clientId = randomId();
  private readonly channel: BroadcastChannel | null;
  private cursor = -1;
  private isServerAvailable = true;
  private isStopped = false;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly room: string) {
    this.channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(`vmeet:${room}`);
    if (this.channel) this.channel.onmessage = (event: MessageEvent<Envelope>) => this.receive(event.data);
    void this.poll();
  }

  subscribe(topic: string, listener: Listener) {
    const set = this.listeners.get(topic) ?? new Set<Listener>();
    set.add(listener);
    this.listeners.set(topic, set);
    return () => {
      set.delete(listener);
    };
  }

  post(topic: string, message: unknown) {
    const envelope: Envelope = { mid: `${this.clientId}-${randomId()}`, from: this.clientId, topic, message };
    this.channel?.postMessage(envelope);
    if (!this.isServerAvailable) return;
    const body = JSON.stringify({ room: this.room, envelope });
    fetch("/api/room-bus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: body.length < KEEPALIVE_MAX_CHARS,
    })
      .then((response) => {
        if (response.status === 503) this.isServerAvailable = false;
      })
      .catch(() => undefined);
  }

  close() {
    this.isStopped = true;
    if (this.timer) clearTimeout(this.timer);
    this.channel?.close();
    this.listeners.clear();
  }

  private receive(envelope: Envelope) {
    if (envelope.from === this.clientId || this.seen.has(envelope.mid)) return;
    this.seen.add(envelope.mid);
    if (this.seen.size > MAX_SEEN_MESSAGES) this.seen.delete(this.seen.values().next().value as string);
    this.listeners.get(envelope.topic)?.forEach((listener) => listener(envelope.message));
  }

  private async poll() {
    if (this.isStopped || !this.isServerAvailable) return;
    try {
      const response = await fetch(`/api/room-bus?room=${encodeURIComponent(this.room)}&after=${this.cursor}`, {
        cache: "no-store",
      });
      if (response.status === 503) {
        this.isServerAvailable = false;
        return;
      }
      if (response.ok) {
        const data = (await response.json()) as { seq: number; messages: Envelope[] };
        this.cursor = data.seq;
        data.messages.forEach((envelope) => this.receive(envelope));
      }
    } catch {
      // jaringan bermasalah: coba lagi pada putaran berikutnya
    }
    if (!this.isStopped) {
      this.timer = setTimeout(() => void this.poll(), document.hidden ? POLL_HIDDEN_MS : POLL_VISIBLE_MS);
    }
  }
}

const registry = new Map<string, { transport: RoomTransport; users: number }>();

/// Satu transport (satu loop polling) dipakai bersama semua hook di ruang yang sama.
export function acquireTransport(room: string) {
  const key = room.toLowerCase();
  const entry = registry.get(key) ?? { transport: new RoomTransport(key), users: 0 };
  entry.users += 1;
  registry.set(key, entry);
  return entry.transport;
}

export function releaseTransport(room: string) {
  const key = room.toLowerCase();
  const entry = registry.get(key);
  if (!entry) return;
  entry.users -= 1;
  if (entry.users > 0) return;
  entry.transport.close();
  registry.delete(key);
}
