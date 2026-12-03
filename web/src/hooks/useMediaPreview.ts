"use client";

import { useEffect, useState } from "react";

type InputKind = "audioinput" | "videoinput";

// Browser hanya membuka kamera/mikrofon di HTTPS atau localhost; di http://<IP> objek ini tidak ada.
export const isMediaSupported = () => typeof navigator !== "undefined" && !!navigator.mediaDevices;

/// Membuka kamera/mikrofon untuk pratinjau di dialog Setelan, dan menutupnya saat dialog/tab ditutup.
/// Izin perangkat juga membuat nama perangkat (label) muncul di daftar.
export function useMediaStream(kind: InputKind, deviceId: string | undefined) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [errorName, setErrorName] = useState<string | null>(null);

  useEffect(() => {
    if (!isMediaSupported()) return;
    let activeStream: MediaStream | null = null;
    let isCancelled = false;
    // ideal, bukan exact: pilihan tersimpan bisa "default" (hanya ada untuk mikrofon) atau perangkat yang sudah
    // dicabut; dengan exact browser menolak sebelum sempat menanyakan izin.
    const constraint = deviceId ? { deviceId: { ideal: deviceId } } : true;
    navigator.mediaDevices
      .getUserMedia(kind === "audioinput" ? { audio: constraint } : { video: constraint })
      .then((newStream) => {
        if (isCancelled) return newStream.getTracks().forEach((track) => track.stop());
        activeStream = newStream;
        setErrorName(null);
        setStream(newStream);
      })
      .catch((error: DOMException) => !isCancelled && setErrorName(error.name));
    return () => {
      isCancelled = true;
      activeStream?.getTracks().forEach((track) => track.stop());
      setStream(null);
    };
  }, [kind, deviceId]);

  // isDenied = izin ditolak; selain itu perangkat tidak ditemukan atau sedang dipakai aplikasi lain.
  return { stream, isBlocked: errorName !== null || !isMediaSupported(), isDenied: errorName === "NotAllowedError" };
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

/// Mengecek apakah perangkat terdeteksi namun belum diberi izin browser (deviceId masih kosong).
export function useDeviceAvailability(kind: MediaDeviceKind, refreshKey: unknown) {
  const [state, setState] = useState<{
    devices: MediaDeviceInfo[];
    needsPermission: boolean;
    isDenied: boolean;
  }>({
    devices: [],
    needsPermission: false,
    isDenied: false,
  });

  useEffect(() => {
    if (!isMediaSupported()) return;
    let isCancelled = false;
    const refresh = async () => {
      const all = await navigator.mediaDevices.enumerateDevices();
      const matching = all.filter((device) => device.kind === kind);
      const usable = matching.filter((device) => Boolean(device.deviceId));
      let isDenied = false;
      if (usable.length === 0 && navigator.permissions?.query) {
        const permName = (kind === "videoinput" ? "camera" : "microphone") as PermissionName;
        const perm = await navigator.permissions.query({ name: permName }).catch(() => null);
        isDenied = perm?.state === "denied";
      }
      if (!isCancelled) {
        setState({
          devices: usable,
          needsPermission: usable.length === 0 && matching.length > 0 && !isDenied,
          isDenied,
        });
      }
    };
    void refresh();
    navigator.mediaDevices.addEventListener("devicechange", refresh);
    return () => {
      isCancelled = true;
      navigator.mediaDevices.removeEventListener("devicechange", refresh);
    };
  }, [kind, refreshKey]);

  return state;
}

export async function requestMediaPermission(kind: MediaDeviceKind): Promise<boolean> {
  if (!isMediaSupported()) return false;
  try {
    const constraints = kind === "videoinput" ? { video: true } : { audio: true };
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    stream.getTracks().forEach((track) => track.stop());
    return true;
  } catch {
    return false;
  }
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
