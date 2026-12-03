"use client";

import { startRecordingEntry, stopRecordingEntry } from "@/lib/recordings";
import type { RecordingResolution } from "@/lib/recordingResolution";
import { useEffect, useRef, useState } from "react";
import type { SketchElement } from "@/components/ui/excalidraw/sketch";
import { useRoomBus } from "@/hooks/useRoomBus";
import type { RoomIdentity } from "@/hooks/useRoomIdentity";
import { sanitizeNotesHtml } from "@/lib/notes";

// Aturan peran: admin memulai/mengakhiri polling, catatan, pilih peserta acak, dan papan tulis.
// Peserta lain menjawab polling dan ikut menggambar di papan tulis. Pesan dikirim lewat useRoomBus.

// ---------------------------------------------------------------- Polling

export type PollOption = {
  id: string;
  text: string;
  voterIds: string[];
};

export type PollItem = {
  id: string;
  question: string;
  options: PollOption[];
  createdById: string;
  createdByName: string;
  isClosed: boolean;
};

type PollMessage =
  | { type: "create"; poll: PollItem }
  | { type: "vote"; pollId: string; optionId: string; voterId: string }
  | { type: "close"; pollId: string }
  | { type: "sync-request" }
  | { type: "snapshot"; polls: PollItem[] };

export function useMeetingPolls(roomCode: string, identity: RoomIdentity) {
  const [polls, setPolls] = useState<PollItem[]>([]);
  const pollsRef = useRef(polls);
  const counterRef = useRef(0);

  useEffect(() => {
    pollsRef.current = polls;
  }, [polls]);

  const applyMessage = (msg: PollMessage) => {
    if (msg.type === "create") {
      setPolls((current) => (current.some((p) => p.id === msg.poll.id) ? current : [msg.poll, ...current]));
      return;
    }
    if (msg.type === "vote") {
      setPolls((current) =>
        current.map((poll) => {
          if (poll.id !== msg.pollId || poll.isClosed) return poll;
          return {
            ...poll,
            options: poll.options.map((opt) => {
              const withoutVoter = opt.voterIds.filter((id) => id !== msg.voterId);
              return opt.id === msg.optionId
                ? { ...opt, voterIds: [...withoutVoter, msg.voterId] }
                : { ...opt, voterIds: withoutVoter };
            }),
          };
        }),
      );
      return;
    }
    if (msg.type === "close") {
      setPolls((current) => current.map((poll) => (poll.id === msg.pollId ? { ...poll, isClosed: true } : poll)));
      return;
    }
    if (msg.type === "snapshot") {
      // Peserta yang baru masuk menerima riwayat polling dari peserta yang sudah ada.
      setPolls((current) => (current.length === 0 ? msg.polls : current));
    }
  };

  const post = useRoomBus<PollMessage>(
    roomCode,
    "polls",
    (message, reply) => {
      if (message.type === "sync-request") {
        if (pollsRef.current.length > 0) reply({ type: "snapshot", polls: pollsRef.current });
        return;
      }
      applyMessage(message);
    },
    { onOpen: (send) => send({ type: "sync-request" }) },
  );

  const broadcast = (msg: PollMessage) => {
    applyMessage(msg);
    post(msg);
  };

  const createPoll = (question: string, optionTexts: string[]) => {
    if (!identity.isAdmin) return;
    counterRef.current += 1;
    const pollId = `poll-${Date.now()}-${counterRef.current}`;
    broadcast({
      type: "create",
      poll: {
        id: pollId,
        question: question.trim(),
        options: optionTexts.map((text, index) => ({ id: `${pollId}-opt-${index}`, text: text.trim(), voterIds: [] })),
        createdById: identity.id,
        createdByName: identity.name,
        isClosed: false,
      },
    });
  };

  const votePoll = (pollId: string, optionId: string) => {
    broadcast({ type: "vote", pollId, optionId, voterId: identity.id });
  };

  const closePoll = (pollId: string) => {
    if (!identity.isAdmin) return;
    broadcast({ type: "close", pollId });
  };

  return { polls, createPoll, votePoll, closePoll };
}

// ---------------------------------------------------------------- Berbagi catatan

type NotesMessage = { type: "set"; html: string } | { type: "sync-request" } | { type: "snapshot"; html: string };

/// Catatan bersama: admin menulis, peserta lain melihat langsung (hanya-baca) dan bisa mengunduhnya.
export function useMeetingNotes(roomCode: string, identity: RoomIdentity) {
  const [html, setHtml] = useState("");
  const htmlRef = useRef(html);

  useEffect(() => {
    htmlRef.current = html;
  }, [html]);

  const post = useRoomBus<NotesMessage>(
    roomCode,
    "notes",
    (message, reply) => {
      if (message.type === "sync-request") {
        if (htmlRef.current) reply({ type: "snapshot", html: htmlRef.current });
        return;
      }
      if (message.type === "set") setHtml(sanitizeNotesHtml(message.html));
      else setHtml((current) => current || sanitizeNotesHtml(message.html));
    },
    { onOpen: (send) => send({ type: "sync-request" }) },
  );

  const updateNotes = (nextHtml: string) => {
    if (!identity.isAdmin) return;
    setHtml(nextHtml);
    post({ type: "set", html: nextHtml });
  };

  return { notesHtml: html, updateNotes };
}

// ---------------------------------------------------------------- Pilih peserta acak

export type PickMember = { id: string; name: string; isAdmin?: boolean };

export type PickState = {
  id: string;
  candidates: PickMember[];
  winner: PickMember;
  startedByName: string;
};

type PickMessage = { type: "start"; pick: PickState } | { type: "close" };

/// Peserta contoh agar fitur bisa dicoba sendirian. Tim BE: ganti dengan daftar peserta LiveKit.
const DEMO_PARTICIPANTS: PickMember[] = [
  { id: "demo-1", name: "Dewi Lestari" },
  { id: "demo-2", name: "Fajar Nugroho" },
  { id: "demo-3", name: "Sinta Maharani" },
];

/// Admin memulai pemilihan; hasil (siapa yang terpilih) dikirim ke semua peserta sehingga semua
/// layar menampilkan animasi dan pemenang yang sama.
export function useRandomPicker(roomCode: string, identity: RoomIdentity, members: PickMember[]) {
  const [pick, setPick] = useState<PickState | null>(null);
  const counterRef = useRef(0);

  const post = useRoomBus<PickMessage>(roomCode, "picker", (message) => {
    setPick(message.type === "start" ? message.pick : null);
  });

  const startPick = () => {
    if (!identity.isAdmin) return;
    // Admin tidak ikut dipilih: hanya peserta biasa (dan peserta contoh).
    const others = members.filter((member) => member.id !== identity.id && !member.isAdmin);
    const candidates = [...others, ...DEMO_PARTICIPANTS];
    const winner = candidates[Math.floor(Math.random() * candidates.length)];
    counterRef.current += 1;
    const next: PickState = {
      id: `pick-${Date.now()}-${counterRef.current}`,
      candidates,
      winner,
      startedByName: identity.name,
    };
    setPick(next);
    post({ type: "start", pick: next });
  };

  const closePick = () => {
    if (!identity.isAdmin) return;
    setPick(null);
    post({ type: "close" });
  };

  return { pick, startPick, closePick };
}

// ---------------------------------------------------------------- Kehadiran (daftar peserta)

type PresenceMessage = { type: "hello" | "here"; member: PickMember } | { type: "bye"; id: string };

const PRESENCE_HEARTBEAT_MS = 10_000;
const PRESENCE_TIMEOUT_MS = 30_000;

type SeenMember = PickMember & { seenAt: number };

/// Peserta lain yang terdeteksi di ruang yang sama, tanpa diri sendiri. Peserta yang berhenti
/// mengirim tanda hadir (tab ditutup mendadak) dihapus setelah beberapa detik.
export function useRoomPresence(roomCode: string, identity: RoomIdentity) {
  const [others, setOthers] = useState<SeenMember[]>([]);
  const self: PickMember = { id: identity.id, name: identity.name, isAdmin: identity.isAdmin };

  const post = useRoomBus<PresenceMessage>(
    roomCode,
    "presence",
    (message, reply) => {
      if (message.type === "bye") {
        setOthers((current) => current.filter((member) => member.id !== message.id));
        return;
      }
      const seenMember: SeenMember = { ...message.member, seenAt: Date.now() };
      setOthers((current) => [...current.filter((member) => member.id !== seenMember.id), seenMember]);
      if (message.type === "hello") reply({ type: "here", member: self });
    },
    {
      onOpen: (send) => send({ type: "hello", member: self }),
      onClose: (send) => send({ type: "bye", id: self.id }),
    },
  );

  useEffect(() => {
    const interval = setInterval(() => {
      post({ type: "here", member: { id: identity.id, name: identity.name, isAdmin: identity.isAdmin } });
      setOthers((current) => current.filter((member) => Date.now() - member.seenAt < PRESENCE_TIMEOUT_MS));
    }, PRESENCE_HEARTBEAT_MS);
    return () => clearInterval(interval);
  }, [post, identity.id, identity.name, identity.isAdmin]);

  return others.map(({ id, name, isAdmin }) => ({ id, name, isAdmin }));
}

// ---------------------------------------------------------------- Papan tulis

const WHITEBOARD_SYNC_MS = 400;

type WhiteboardMessage =
  | { type: "sync"; elements: SketchElement[] }
  | { type: "open"; isOpen: boolean }
  | { type: "sync-request" }
  | { type: "snapshot"; isOpen: boolean; elements: SketchElement[] };

/// Papan tulis bersama. Admin membuka/menutup; semua peserta ikut menggambar selama terbuka.
export function useMeetingWhiteboard(roomCode: string, identity: RoomIdentity) {
  const [isOpen, setIsOpen] = useState(false);
  const [elements, setElements] = useState<SketchElement[]>([]);
  const [remoteRevision, setRemoteRevision] = useState(0);
  const stateRef = useRef({ isOpen, elements });

  useEffect(() => {
    stateRef.current = { isOpen, elements };
  }, [isOpen, elements]);

  const post = useRoomBus<WhiteboardMessage>(
    roomCode,
    "whiteboard",
    (message, reply) => {
      if (message.type === "sync-request") {
        if (stateRef.current.isOpen) reply({ type: "snapshot", ...stateRef.current });
        return;
      }
      if (message.type === "open") {
        setIsOpen(message.isOpen);
        return;
      }
      if (message.type === "snapshot") {
        setIsOpen(message.isOpen);
        setElements(message.elements);
        setRemoteRevision((current) => current + 1);
        return;
      }
      if (Array.isArray(message.elements)) {
        setElements(message.elements);
        setRemoteRevision((current) => current + 1);
      }
    },
    { onOpen: (send) => send({ type: "sync-request" }) },
  );

  const setBoardOpen = (nextOpen: boolean) => {
    if (!identity.isAdmin) return;
    setIsOpen(nextOpen);
    post({ type: "open", isOpen: nextOpen });
  };

  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Gambar dikirim paling sering tiap WHITEBOARD_SYNC_MS (hanya versi terbaru), agar tidak membanjiri relay.
  const syncElements = (nextElements: SketchElement[]) => {
    setElements(nextElements);
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => post({ type: "sync", elements: nextElements }), WHITEBOARD_SYNC_MS);
  };

  return { isOpen, elements, remoteRevision, setBoardOpen, syncElements };
}

// ---------------------------------------------------------------- Rekam rapat

export type RecordingState = { startedAt: string; resolution: RecordingResolution; startedById: string; startedByName: string };

type RecordingMessage =
  | { type: "start"; state: RecordingState }
  | { type: "stop" }
  | { type: "sync-request" }
  | { type: "snapshot"; state: RecordingState };

/// Status rekaman rapat. Hanya admin yang memulai/menghentikan; semua peserta melihat tanda "Merekam".
/// Prototipe: tidak ada perekam sungguhan, hanya catatan rekaman di browser admin yang memulainya.
export function useMeetingRecording(roomCode: string, identity: RoomIdentity) {
  const [state, setState] = useState<RecordingState | null>(null);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const post = useRoomBus<RecordingMessage>(
    roomCode,
    "recording",
    (message, reply) => {
      if (message.type === "sync-request") {
        if (stateRef.current) reply({ type: "snapshot", state: stateRef.current });
        return;
      }
      if (message.type === "stop") {
        setState(null);
        stopRecordingEntry(roomCode);
        return;
      }
      setState(message.state);
    },
    { onOpen: (send) => send({ type: "sync-request" }) },
  );

  const startRecording = (resolution: RecordingResolution) => {
    if (!identity.isAdmin || stateRef.current) return;
    const next: RecordingState = { startedAt: new Date().toISOString(), resolution, startedById: identity.id, startedByName: identity.name };
    setState(next);
    startRecordingEntry(roomCode, resolution, identity.id, next.startedAt);
    post({ type: "start", state: next });
  };

  const stopRecording = () => {
    if (!identity.isAdmin || !stateRef.current) return;
    setState(null);
    stopRecordingEntry(roomCode);
    post({ type: "stop" });
  };

  return { recording: state, startRecording, stopRecording };
}
