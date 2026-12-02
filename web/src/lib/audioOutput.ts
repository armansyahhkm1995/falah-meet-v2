// Pengeras suara pilihan user. LiveKit tidak menyimpannya di pilihan persisten, jadi disimpan sendiri.
const STORAGE_KEY = "vmeet-audio-output";

export const getSavedAudioOutput = () => localStorage.getItem(STORAGE_KEY) ?? undefined;
export const saveAudioOutput = (deviceId: string) => localStorage.setItem(STORAGE_KEY, deviceId);

// setSinkId belum ada di semua browser (mis. Safari lama); tanpa itu suara keluar ke perangkat default.
export const canChooseAudioOutput = () => typeof AudioContext !== "undefined" && "setSinkId" in AudioContext.prototype;

/// Bunyi "ding" pendek untuk tombol Tes pengeras suara.
export async function playTestSound(deviceId: string | undefined) {
  const audioContext = new AudioContext();
  if (deviceId && canChooseAudioOutput()) {
    await (audioContext as AudioContext & { setSinkId: (id: string) => Promise<void> }).setSinkId(deviceId);
  }
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.25, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.6);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.6);
  oscillator.onended = () => void audioContext.close();
}
