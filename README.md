# Vmeet

Video meeting internal Falah Tech. Repo ini berisi **prototipe antarmuka (UI/UX)** saja. Backend (API, SSO, server LiveKit) tidak disertakan.

| Folder | Isi |
|----|----|
| `web/` | Next.js: login, beranda, layar pra-gabung, ruang rapat |
| `docs/` | ADR dan SOP frontend/engineering |

## Status prototipe

- Login memakai nama saja. Sesi tersimpan di `localStorage` browser (`web/src/services/vmeetApi.ts`).
- Pembuatan ruang rapat membuat kode acak di browser. Tidak ada server yang menyimpan ruang.
- Ruang rapat membuka UI tanpa koneksi LiveKit, jadi fitur yang butuh jaringan (peserta lain, chat, polling) belum berfungsi.
- Ikon memakai Lucide React.

## Menjalankan lokal

Butuh Node 22+.

```bash
cd web
npm install
npm run dev
```

Buka `http://localhost:7001`, isi nama, lalu klik **Masuk**.

## Titik integrasi untuk tim FE/BE

- `web/src/services/vmeetApi.ts`: ganti isi `vmeetApi` dengan API sebenarnya (login, buat ruang, token LiveKit).
- `web/src/components/room/RoomView.tsx`: isi `serverUrl`/`token` dari backend dan ubah `connect={false}` menjadi `connect`.
- `web/src/components/room/MeetingRoom.tsx`: ruang rapat yang bergantung pada konteks LiveKit.

## Dokumentasi

Lihat [docs/README.md](docs/README.md).
