# Vmeet

Video meeting internal Falah Tech. Repo ini berisi **prototipe antarmuka (UI/UX)** saja. Backend (API, SSO, server LiveKit) tidak disertakan.

| Folder | Isi |
|----|----|
| `web/` | Next.js: login, beranda, layar pra-gabung, ruang rapat |
| `docs/` | ADR dan SOP frontend/engineering |

## Status prototipe

- Login memakai email dan kata sandi dummy. Akun dan perannya (admin/anggota) ada di `web/src/lib/dummyUsers.ts`; tombol "Isi akun admin/anggota" di halaman login mengisinya otomatis. Sesi tersimpan di `localStorage` (`web/src/services/vmeetApi.ts`).
- Tab **Admin** di Setelan (ikon gear kanan atas, di bawah menu Video) hanya untuk admin dan menampilkan daftar pengguna berperan admin. Non-admin diarahkan ke login admin.
- Fitur interaktif ruang rapat dikendalikan admin: Polling, Berbagi catatan, Pilih peserta acak, dan Papan tulis. Peserta lain menjawab polling dan ikut menggambar di papan tulis.
- Sinkronisasi antar-peserta memakai `BroadcastChannel` (`web/src/hooks/useRoomBus.ts`), jadi hanya bekerja antar tab/jendela di browser yang sama. Untuk mencoba, buka ruang yang sama di dua tab (satu admin, satu anggota, dan pakai jendela/profil browser terpisah agar sesi login berbeda).
- Pembuatan ruang rapat membuat kode acak di browser. Tidak ada server yang menyimpan ruang.
- Ruang rapat membuka UI tanpa koneksi LiveKit, jadi video peserta lain dan chat belum berfungsi.
- Ikon memakai Lucide React.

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
- `web/src/hooks/useRoomBus.ts`: ganti `BroadcastChannel` dengan LiveKit data channel (`useDataChannel`) agar polling, catatan, papan tulis, dan pilih peserta acak sinkron lintas perangkat.
- `web/src/hooks/useMeetingActivities.ts`: aturan peran admin diterapkan di sini dan harus divalidasi ulang di backend.
- `web/src/components/room/MeetingRoom.tsx`: ruang rapat yang bergantung pada konteks LiveKit.

## Dokumentasi

Lihat [docs/README.md](docs/README.md).
