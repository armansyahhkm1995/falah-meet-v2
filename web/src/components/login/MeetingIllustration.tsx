// Ilustrasi 3D panel login, dibuat dengan Google Flow (Nano Banana 2.1) dari prompt orisinal
// pada 2026-12-02. Ganti file `public/login-illustration.webp` bila ada ilustrasi resmi dari desainer.

// Tepi atas & samping dipudarkan agar gambar menyatu dengan gradasi latar panel (tanpa garis kotak).
const EDGE_FADE_MASK =
  "linear-gradient(to bottom, transparent 0%, #000 10%), linear-gradient(to right, transparent 0%, #000 8%, #000 92%, transparent 100%)";

export function MeetingIllustration() {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- gambar statis yang sudah dioptimasi (WebP ±43 KB)
    <img
      src="/login-illustration.webp"
      alt=""
      aria-hidden
      width={1200}
      height={1178}
      className="absolute bottom-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2"
      style={{ maskImage: EDGE_FADE_MASK, maskComposite: "intersect" }}
    />
  );
}
