# Vmeet

Video meeting internal Falah Tech. Repo ini berisi **prototipe antarmuka (UI/UX)** saja. Backend (API, SSO, server LiveKit) tidak disertakan.

| Folder | Isi |
|----|----|
| `web/` | Next.js: login, beranda, layar pra-gabung, ruang rapat |
| `docs/` | ADR dan SOP frontend/engineering |

## Status prototipe

- Login memakai email dan kata sandi dummy (`web/src/lib/dummyUsers.ts`; tombol "Isi akun ..." di halaman login mengisinya otomatis). Sesi tersimpan di `localStorage` (`web/src/services/vmeetApi.ts`). Tidak ada peran admin/anggota.
- **Host = pembuat ruang rapat.** Hanya host yang boleh memakai tool rapat. Pembuat dicatat di `localStorage` browser yang membuat ruang (`web/src/lib/roomHosts.ts`), jadi peserta di perangkat lain otomatis bukan host, dan ruang dengan kode yang tidak dibuat lewat Rapat baru tidak punya host.
- Tool host: Polling, Berbagi catatan, Pilih peserta acak, Papan tulis, dan Rekam rapat. Peserta lain menjawab polling dan ikut menggambar di papan tulis.
- Sinkronisasi antar-peserta (polling, catatan, papan tulis, pilih peserta acak, daftar hadir) lewat `web/src/lib/roomTransport.ts`: `BroadcastChannel` untuk tab di browser yang sama, plus relay Redis (`/api/room-bus`) agar lintas perangkat. Tanpa Redis, hanya jalur `BroadcastChannel` yang aktif.
- Pilih peserta acak tidak memilih host.
- Pilih peserta acak tidak memilih admin.
- Rekam rapat (panel Aktivitas) hanya bisa dimulai/dihentikan host; semua peserta melihat tanda "Merekam". Hasilnya tampil di Setelan, tab Rekaman (hanya rekaman milik akun itu): proses, unduh, hapus. Di prototipe ini hanya catatan di `localStorage` (`web/src/lib/recordings.ts`) dan berkas unduhannya contoh; perekam sungguhan ada di backend.
- Pembuatan ruang rapat membuat kode acak di browser. Tidak ada server yang menyimpan ruang.
- Ruang rapat membuka UI tanpa koneksi LiveKit, jadi video peserta lain dan chat belum berfungsi.
- Ikon memakai Lucide React.

## Menghubungkan Redis (agar lintas perangkat)

1. Di Vercel: **Storage** (atau Marketplace) → **Upstash Redis** → buat database → hubungkan ke project ini.
2. Integrasi mengisi variabel env `KV_REST_API_URL` dan `KV_REST_API_TOKEN` (atau `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN`).
3. Redeploy. Lokal: isi variabel yang sama di `web/.env.local`.

Catatan prototipe: route API belum memeriksa sesi, jadi aturan "hanya host" baru ditegakkan di UI. Wajib diganti oleh backend sebenarnya.

## Menjalankan lokal

Butuh Node 22+.

```bash
cd web
npm install
npm run dev
```

Buka `http://localhost:7001`, lalu masuk dengan akun demo.

## Titik integrasi untuk tim FE/BE

- `web/src/services/vmeetApi.ts`: ganti isi `vmeetApi` dengan API sebenarnya (login, buat ruang, token LiveKit).
- `web/src/components/room/RoomView.tsx`: isi `serverUrl`/`token` dari backend dan ubah `connect={false}` menjadi `connect`.
- `web/src/lib/roomTransport.ts` dan `web/src/app/api/room-bus/`: ganti dengan LiveKit data channel (`useDataChannel`) untuk sinkronisasi realtime.
- `web/src/hooks/useMeetingActivities.ts`: aturan host diterapkan di sini dan harus divalidasi ulang di backend.
- `web/src/components/room/MeetingRoom.tsx`: ruang rapat yang bergantung pada konteks LiveKit.

## Dokumentasi

Lihat [docs/README.md](docs/README.md).
