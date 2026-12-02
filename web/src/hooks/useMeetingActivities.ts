"use client";

import { useRef, useState } from "react";
import { useDataChannel, useLocalParticipant } from "@livekit/components-react";
import type { SketchElement } from "@/components/ui/excalidraw/sketch";

const POLL_TOPIC = "vmeet-poll";
const QA_TOPIC = "vmeet-qa";
const WHITEBOARD_TOPIC = "vmeet-whiteboard";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const parsePayload = <T,>(payload: Uint8Array): T | null => {
  try {
    return JSON.parse(decoder.decode(payload)) as T;
  } catch {
    return null;
  }
};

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
  | { type: "close"; pollId: string };

/// Hook polling real-time melalui LiveKit data channel.
export function useMeetingPolls() {
  const { localParticipant } = useLocalParticipant();
  const [polls, setPolls] = useState<PollItem[]>([]);
  const counterRef = useRef(0);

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
    }
  };

  const { send } = useDataChannel(POLL_TOPIC, (message) => {
    const parsed = parsePayload<PollMessage>(message.payload);
    if (parsed) applyMessage(parsed);
  });

  const broadcast = (msg: PollMessage) => {
    applyMessage(msg);
    void send(encoder.encode(JSON.stringify(msg)), { reliable: true, topic: POLL_TOPIC });
  };

  const createPoll = (question: string, optionTexts: string[]) => {
    counterRef.current += 1;
    const pollId = `poll-${Date.now()}-${counterRef.current}`;
    const poll: PollItem = {
      id: pollId,
      question: question.trim(),
      options: optionTexts.map((text, index) => ({
        id: `${pollId}-opt-${index}`,
        text: text.trim(),
        voterIds: [],
      })),
      createdById: localParticipant.identity,
      createdByName: localParticipant.name || "Peserta",
      isClosed: false,
    };
    broadcast({ type: "create", poll });
  };

  const votePoll = (pollId: string, optionId: string) => {
    broadcast({ type: "vote", pollId, optionId, voterId: localParticipant.identity });
  };

  const closePoll = (pollId: string) => {
    broadcast({ type: "close", pollId });
  };

  return { polls, localIdentity: localParticipant.identity, createPoll, votePoll, closePoll };
}

export type QuestionItem = {
  id: string;
  text: string;
  authorId: string;
  authorName: string;
  upvoterIds: string[];
  isAnswered: boolean;
  createdAt: number;
};

type QAMessage =
  | { type: "ask"; question: QuestionItem }
  | { type: "upvote"; questionId: string; voterId: string }
  | { type: "toggle-answered"; questionId: string };

/// Hook Tanya Jawab (Q&A) real-time melalui LiveKit data channel.
export function useMeetingQA() {
  const { localParticipant } = useLocalParticipant();
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const counterRef = useRef(0);

  const applyMessage = (msg: QAMessage) => {
    if (msg.type === "ask") {
      setQuestions((current) => (current.some((q) => q.id === msg.question.id) ? current : [msg.question, ...current]));
      return;
    }
    if (msg.type === "upvote") {
      setQuestions((current) =>
        current.map((q) => {
          if (q.id !== msg.questionId) return q;
          const hasVoted = q.upvoterIds.includes(msg.voterId);
          return {
            ...q,
            upvoterIds: hasVoted ? q.upvoterIds.filter((id) => id !== msg.voterId) : [...q.upvoterIds, msg.voterId],
          };
        }),
      );
      return;
    }
    if (msg.type === "toggle-answered") {
      setQuestions((current) =>
        current.map((q) => (q.id === msg.questionId ? { ...q, isAnswered: !q.isAnswered } : q)),
      );
    }
  };

  const { send } = useDataChannel(QA_TOPIC, (message) => {
    const parsed = parsePayload<QAMessage>(message.payload);
    if (parsed) applyMessage(parsed);
  });

  const broadcast = (msg: QAMessage) => {
    applyMessage(msg);
    void send(encoder.encode(JSON.stringify(msg)), { reliable: true, topic: QA_TOPIC });
  };

  const askQuestion = (text: string) => {
    counterRef.current += 1;
    const question: QuestionItem = {
      id: `qa-${Date.now()}-${counterRef.current}`,
      text: text.trim(),
      authorId: localParticipant.identity,
      authorName: localParticipant.name || "Peserta",
      upvoterIds: [],
      isAnswered: false,
      createdAt: Date.now(),
    };
    broadcast({ type: "ask", question });
  };

  const toggleUpvote = (questionId: string) => {
    broadcast({ type: "upvote", questionId, voterId: localParticipant.identity });
  };

  const toggleAnswered = (questionId: string) => {
    broadcast({ type: "toggle-answered", questionId });
  };

  return { questions, localIdentity: localParticipant.identity, askQuestion, toggleUpvote, toggleAnswered };
}

type WhiteboardMessage = { type: "sync"; elements: SketchElement[] };

/// Hook sinkronisasi Papan Tulis (Fitcomp Excalidraw) real-time lewat LiveKit data channel.
export function useMeetingWhiteboard() {
  const [elements, setElements] = useState<SketchElement[]>([]);
  const [remoteRevision, setRemoteRevision] = useState(0);

  const { send } = useDataChannel(WHITEBOARD_TOPIC, (message) => {
    const parsed = parsePayload<WhiteboardMessage>(message.payload);
    if (parsed?.type === "sync" && Array.isArray(parsed.elements)) {
      setElements(parsed.elements);
      setRemoteRevision((current) => current + 1);
    }
  });

  const syncElements = (nextElements: SketchElement[]) => {
    setElements(nextElements);
    void send(encoder.encode(JSON.stringify({ type: "sync", elements: nextElements })), {
      reliable: true,
      topic: WHITEBOARD_TOPIC,
    });
  };

  return { elements, remoteRevision, syncElements };
}
