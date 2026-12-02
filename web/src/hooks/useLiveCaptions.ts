"use client";

import { useEffect, useState } from "react";

type SpeechRecognitionEventLike = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const getSpeechRecognition = (): SpeechRecognitionConstructor | null => {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
};

/// Teks langsung (captions) menggunakan Web Speech API browser bila didukung.
export function useLiveCaptions(speakerName: string) {
  const [isEnabled, setIsEnabled] = useState(false);
  const [captionText, setCaptionText] = useState("");
  const isSupported = getSpeechRecognition() !== null;

  useEffect(() => {
    if (!isEnabled) return;
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = "id-ID";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      const lastIndex = event.results.length - 1;
      const transcript = event.results[lastIndex]?.[0]?.transcript?.trim() ?? "";
      if (transcript) {
        setCaptionText(`${speakerName}: ${transcript}`);
      }
    };

    recognition.onerror = () => {
      setIsEnabled(false);
    };

    try {
      recognition.start();
    } catch {
      // Abaikan jika browser menolak start ganda
    }

    return () => {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.stop();
    };
  }, [isEnabled, speakerName]);

  const toggleCaptions = () => {
    setIsEnabled((current) => {
      if (current) setCaptionText("");
      return !current;
    });
  };

  return { isEnabled, isSupported, captionText, toggleCaptions };
}
