# Persiapan Deployment Vmeet ke `10.70.0.29`

Dokumen ini merangkum konfigurasi deployment Vmeet ke server `10.70.0.29` (`srv-prod-sderp`) serta integrasi opsional untuk `konferensi-remake-recorder-services` dan `konferensi-remake-eggress-layout` tanpa bentrok port dengan layanan lain di server.

## 1. Matriks Port (Anti-Bentrok)

Port di `10.70.0.29` yang sudah diverifikasi kosong pada [livekit-selfhost-10.70.0.29.md](livekit-selfhost-10.70.0.29.md): `7001`, `7002`, `7880`, `7881`, `7882`, `3478`.

| Service | Port Container | Binding di Host `10.70.0.29` | Status / Alasan |
|---|---|---|---|
| `vmeet-web` (Next.js standalone) | `7001/tcp` | `0.0.0.0:7001` | Wajib untuk reverse proxy `/` |
| `vmeet-api` (Express) | `7002/tcp` | `0.0.0.0:7002` | Wajib untuk reverse proxy `/api` |
| `vmeet-livekit` (Signaling WS) | `7880/tcp` | `host:7880` (`network_mode: host`) | Wajib untuk reverse proxy `/rtc` |
| `vmeet-livekit` (RTC TCP) | `7881/tcp` | `host:7881` (`network_mode: host`) | Media WebRTC TCP fallback |
| `vmeet-livekit` (RTC UDP mux) | `7882/udp` | `host:7882` (`network_mode: host`) | Media WebRTC UDP |
| `vmeet-recorder` (`konferensi-remake-recorder-services`) | `4000/tcp` | **Tidak diekspos** (internal `vmeet-net`) | Hindari bentrok port `4000` di host |
| `vmeet-minio` (S3 API & Console) | `9000/tcp`, `9001/tcp` | **Tidak diekspos** (internal `vmeet-net`) | Hindari bentrok port `9000`/`9001` di host |
| `vmeet-egress` (`konferensi-remake-eggress-layout`) | `7980/tcp` | **Tidak diekspos** (internal `vmeet-net`) | Template server internal Egress |
| `vmeet-redis` (opsional untuk Egress) | `6379/tcp` | `127.0.0.1:16379` (loopback saja) | Hindari bentrok port `6379` di host |

> [!WARNING]
> Repo `konferensi-remake-recorder-services` secara default mengekspos `4000:4000`, `9000:9000`, dan `9001:9001` pada `docker-compose.yml`-nya. Jangan jalankan `docker-compose.yml` bawaan repo tersebut langsung di `10.70.0.29` tanpa menghapus binding port host-nya. Gunakan `deploy/compose.10.70.0.29.yaml` yang sudah mengisolasi service tersebut di network `vmeet-net`.

## 2. Catatan `konferensi-remake-eggress-layout` vs `konferensi-remake-recorder-services`

- **`konferensi-remake-eggress-layout`**: Fork LiveKit Egress (`v1.14.0`, Go + GStreamer + Chrome 150) dengan custom `template-default`. Membutuhkan **Redis** yang sama dengan LiveKit Server (`livekit.10.70.0.29.yaml` blok `redis` harus diaktifkan) serta `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, dan `LIVEKIT_WS_URL`.
- **`konferensi-remake-recorder-services`**: Service Bun/TypeScript (Puppeteer/Chrome + ffmpeg + MinIO) yang membuka URL meeting via browser bot (`POST /start`, `POST /stop`, `GET /progress/{outputName}`, `GET /health`, `GET /sessions`). Tidak membutuhkan Redis LiveKit.
- **Kapasitas RAM `10.70.0.29`**: Server hanya memiliki ~7 GB RAM bebas dan dipakai bersama ERP dev, fitdesign, dan wa-bot. Karena baik Egress maupun Recorder Bot sama-sama menjalankan Chrome/Chromium + encoding video (~2 GB limit per container), keduanya dipisahkan ke Docker Compose `profiles` (`recording` dan `egress`) agar tidak menyala otomatis saat deploy core Vmeet.

## 3. Cek Port Bentrok Sebelum Deploy (Wajib di `10.70.0.29`)

Jalankan di server `10.70.0.29` sebelum `docker compose up`:

```bash
ss -tulpn | grep -E ':(7001|7002|7880|7881|7882|16379)\b' || echo "AMAN: semua port target kosong"
```

Jika menggunakan profile `recording` atau `egress`, pastikan `16379` (jika Egress dipakai) juga kosong.

## 4. Langkah Deploy

```bash
# 1. Siapkan env produksi
cp deploy/.env.10.70.0.29.example deploy/.env.10.70.0.29
# Isi SESSION_SECRET, LIVEKIT_API_SECRET, LIVEKIT_KEYS, SSO_CLIENT_ID, SSO_CLIENT_SECRET

# 2. Jalankan stack inti Vmeet (livekit + api + web)
docker compose -f deploy/compose.10.70.0.29.yaml --env-file deploy/.env.10.70.0.29 up -d --build

# 3. Verifikasi health lokal di server
curl -fsS http://127.0.0.1:7002/api/health
curl -fsS -I http://127.0.0.1:7001/ | head -n 1
```

Untuk mengaktifkan recorder bot (opsional, jika image `recorder-service:latest` sudah di-build di server):

```bash
docker compose -f deploy/compose.10.70.0.29.yaml --env-file deploy/.env.10.70.0.29 --profile recording up -d
```
