/// Pilihan resolusi rekaman (sama dengan validasi API).
export const RECORDING_RESOLUTIONS = [
  { value: "720p", title: "720p (HD)", description: "1280 x 720. File lebih kecil, cocok untuk rapat biasa." },
  { value: "1080p", title: "1080p (Full HD / FHD)", description: "1920 x 1080. Lebih tajam untuk layar yang dibagikan, file lebih besar." },
] as const;

export type RecordingResolution = (typeof RECORDING_RESOLUTIONS)[number]["value"];
