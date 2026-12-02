# Vmeet

Video meeting internal Falah Tech: LiveKit (self-host) + SSO SD-ERP. Keputusan arsitektur: [docs/adr/vmeet-2026.md](docs/adr/vmeet-2026.md).

| Folder | Isi | Port lokal |
|----|----|----|
| `api/` | Express 5 (JS ESM): login SSO, token LiveKit | 7002 |
| `web/` | Next.js: beranda + ruang rapat | 7001 |
| `deploy/livekit/` | Config LiveKit server | 7880, 7881/TCP, 7882/UDP |
| `docs/` | ADR, SOP, rencana deploy | - |

## Menjalankan lokal

Butuh Node 22+, Homebrew, dan jaringan kantor/VPN saat `npm install` (registry npm internal untuk Fiticon). File ikon sudah ada di `web/public/fiticon`, jadi aplikasi tetap tampil normal di luar kantor.

```bash
brew install livekit livekit-cli
```

Siapkan `.env` dari `.env.example` di `deploy/livekit/` dan `api/`. `LIVEKIT_API_KEY`/`LIVEKIT_API_SECRET` di `api/.env` harus sama dengan `LIVEKIT_KEYS` di `deploy/livekit/.env`.

Jalankan di tiga terminal:

```bash
./deploy/livekit/run-local.sh
```

```bash
cd api && npm install && npm run dev
```

```bash
cd web && npm install && npm run dev
```

Buka `http://localhost:7001` → halaman login → **Masuk dengan SD-ERP** (client "Vmeet Lokal"), lalu klik **Baru**. Tombol Google aktif setelah `GOOGLE_*` diisi di `api/.env`.

Tanpa SSO: kosongkan `SSO_*` dan `GOOGLE_*` di `api/.env` lalu restart API. Halaman login menampilkan kolom nama (login dev, hanya `APP_ENV=dev`).

Untuk peserta kedua pakai browser lain/incognito dengan nama berbeda (identitas yang sama akan saling menendang), atau bot video demo:

```bash
cd deploy/livekit && set -a && . ./.env && set +a && lk room join --url ws://127.0.0.1:7880 --api-key "${LIVEKIT_KEYS%%:*}" --api-secret "${LIVEKIT_KEYS#*: }" --identity bot --publish-demo <kode-rapat>
```

## Uji dari PC lain (satu jaringan)

Mac pengembang: `192.168.110.80` (cek ulang dengan `ipconfig getifaddr en0` bila jaringan berganti).

1. `api/.env`: `APP_PUBLIC_URL=http://localhost:7001,http://<IP>:7001` dan `LIVEKIT_PUBLIC_URL=ws://{host}:7880`.
2. `web/.env.local`: `DEV_ALLOWED_ORIGINS=<IP>` (izin akses dev server dari IP), lalu **restart** `npm run dev`. Tanpa restart, halaman tampil kosong di PC lain karena file JavaScript dev diblokir.
3. Callback `http://<IP>:7001/api/auth/callback` terdaftar di OAuth Client SD-ERP "Vmeet Lokal" (dipisah **spasi**, bukan baris baru).
4. Di PC lain buka `http://<IP>:7001` dan login dengan **SD-ERP**. Login Google tidak bisa lewat IP karena Google hanya menerima redirect `localhost` atau domain HTTPS.
5. Kamera/mikrofon: browser hanya mengizinkan di HTTPS atau `localhost`. Untuk uji di PC lain (Chrome), buka `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, isi `http://<IP>:7001`, pilih **Enabled**, lalu **Relaunch**. Tanpa ini peserta tetap bisa gabung untuk melihat dan mendengar, tapi tidak bisa menyalakan kamera/mikrofon.

## Test

```bash
cd api && npm test
```
