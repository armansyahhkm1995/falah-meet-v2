"use client";

import { useEffect, useState } from "react";

type InputKind = "audioinput" | "videoinput";

// Browser hanya membuka kamera/mikrofon di HTTPS atau localhost; di http://<IP> objek ini tidak ada.
export const isMediaSupported = () => typeof navigator !== "undefined" && !!navigator.mediaDevices;

/// Membuka kamera/mikrofon untuk pratinjau di dialog Setelan, dan menutupnya saat dialog/tab ditutup.
/// Izin perangkat juga membuat nama perangkat (label) muncul di daftar.
export function useMediaStream(kind: InputKind, deviceId: string | undefined) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isBlocked, setIsBlocked] = useState(false);

  useEffect(() => {
    if (!isMediaSupported()) return;
    let activeStream: MediaStream | null = null;
    let isCancelled = false;
    const constraint = deviceId ? { deviceId: { exact: deviceId } } : true;
    navigator.mediaDevices
      .getUserMedia(kind === "audioinput" ? { audio: constraint } : { video: constraint })
      .then((newStream) => {
        if (isCancelled) return newStream.getTracks().forEach((track) => track.stop());
        activeStream = newStream;
        setIsBlocked(false);
        setStream(newStream);
      })
      .catch(() => !isCancelled && setIsBlocked(true));
    return () => {
      isCancelled = true;
      activeStream?.getTracks().forEach((track) => track.stop());
      setStream(null);
    };
  }, [kind, deviceId]);

  return { stream, isBlocked: isBlocked || !isMediaSupported() };
}

/// Daftar perangkat sejenis; diperbarui saat perangkat dicolok/dicabut atau setelah izin diberikan.
export function useDeviceList(kind: MediaDeviceKind, refreshKey: unknown) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);

  useEffect(() => {
    if (!isMediaSupported()) return;
    const refresh = () =>
      navigator.mediaDevices
        .enumerateDevices()
        .then((all) => setDevices(all.filter((device) => device.kind === kind && device.deviceId)));
    refresh();
    navigator.mediaDevices.addEventListener("devicechange", refresh);
    return () => navigator.mediaDevices.removeEventListener("devicechange", refresh);
  }, [kind, refreshKey]);

  return devices;
}

/// Level suara mikrofon 0..1 untuk indikator di dialog Setelan (Web Audio API).
export function useAudioLevel(stream: MediaStream | null) {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    if (!stream) return;
    const audioContext = new AudioContext();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    audioContext.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.frequencyBinCount);
    let frameId = 0;
    const tick = () => {
      analyser.getByteFrequencyData(samples);
      const average = samples.reduce((sum, value) => sum + value, 0) / samples.length;
      setLevel(Math.min(1, average / 60));
      frameId = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(frameId);
      void audioContext.close();
      setLevel(0);
    };
  }, [stream]);

  return level;
}
