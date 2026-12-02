# Deploy LiveKit self-host di 10.70.0.29

Hasil cek server (read-only) dan rencana pasang. Belum ada yang dipasang.

## Kondisi server

| Item | Nilai |
|----|----|
| OS / spek | Ubuntu 24.04, 16 vCPU, RAM 15 GB (±7 GB bebas), disk 831 GB bebas |
| Docker | 27.1.1 + Compose v2.29.1. User `sd` di grup `docker` |
| Jaringan | Di belakang NAT (`10.70.0.29/24`, gateway `10.70.0.1`). IP keluar: `103.182.185.226` |
| Firewall | `ufw` aktif, aturan tidak terbaca tanpa sudo |
| Domain | Semua `*.falahtech.com` lewat **Cloudflare proxy** (104.21.x / 172.67.x) |
| Port kosong | 7880, 7881, 7882, 3478 |
| UDP buffer | `rmem_max`/`wmem_max` = 212992 (terlalu kecil untuk LiveKit) |

## Prinsip: pisahkan signaling dan media

| Lalu lintas | Protokol | Lewat Cloudflare? |
|----|----|----|
| Signaling (WebSocket) | `wss://` 443 | **Ya**, boleh (reverse proxy → `:7880`) |
| Media WebRTC | UDP 7882, TCP 7881 | **Tidak bisa.** Cloudflare proxy hanya HTTP(S). Butuh DNS-only (awan abu-abu) |

Jadi perlu dua hostname:

- `meet.falahtech.com` → proxied (Next.js `/`, Express `/api`, signaling `/rtc`)
- `rtc.falahtech.com` → **DNS only** → IP publik kantor (`103.182.185.226`), dipakai media

Satu port UDP (mux 7882) dipakai supaya hanya perlu membuka sedikit port.

## Pembagian tugas

| Pihak | Tugas |
|----|----|
| **Infra** | Reverse proxy, DNS/Cloudflare (`meet`, `rtc`), port forward router, `ufw`, sysctl (butuh sudo), sertifikat |
| **Tim Vmeet (kita)** | Compose + config LiveKit, image API/web, Postgres, env/secret, deploy dan update, verifikasi |

Kita menyerahkan ke infra daftar permintaan di bagian berikut (port, hostname, rute). Tidak perlu menunggu mereka untuk menyiapkan dan menguji stack secara lokal di server (port internal saja).

## Permintaan ke infra (butuh sudo / akses jaringan)

1. Port forward di router/firewall kantor ke `10.70.0.29`: **UDP 7882** dan **TCP 7881**.
2. Buka di `ufw`: `sudo ufw allow 7881/tcp && sudo ufw allow 7882/udp`.
3. Naikkan buffer UDP:
   ```bash
   echo -e "net.core.rmem_max=5000000\nnet.core.wmem_max=5000000" | sudo tee /etc/sysctl.d/99-livekit.conf && sudo sysctl --system
   ```
4. Tambah rute di reverse proxy yang saat ini melayani domain lain (lokasinya belum ketemu, bukan di host ini). Satu domain `meet.falahtech.com`, urutan dari yang paling spesifik:

   | Path | Tujuan | Catatan |
   |----|----|----|
   | `/rtc` | `10.70.0.29:7880` | LiveKit signaling, **WebSocket (upgrade)**, timeout panjang |
   | `/api` | `10.70.0.29:7002` | Express (API, login SSO, token LiveKit, webhook) |
   | `/` (sisanya) | `10.70.0.29:7001` | Next.js (container Node) |

   Syarat: teruskan `Host`, `X-Forwarded-Proto: https`, dan `X-Forwarded-For`. Satu origin supaya cookie sesi `httpOnly` tanpa CORS. Webhook LiveKit dikirim ke API lewat jaringan internal (`http://10.70.0.29:7002`), tidak perlu publik.

   Port 7001 dan 7002 kosong saat dicek, dan tidak bentrok dengan aplikasi lain di server.
5. DNS record `rtc.falahtech.com` (DNS only).

## Contoh konfigurasi (di folder `~/vmeet` pada server)

`livekit.yaml`:

```yaml
port: 7880
rtc:
  tcp_port: 7881
  udp_port: 7882
  use_external_ip: true   # atau isi node_ip: 103.182.185.226
keys:
  APIKEY: <secret-acak-32-karakter>   # simpan di env, jangan di repo
```

`compose.yaml` (LiveKit saja; API/web/Postgres Vmeet ditambah terpisah di jaringan bridge):

```yaml
services:
  livekit:
    image: livekit/livekit-server:latest   # pin ke versi saat deploy
    command: --config /etc/livekit.yaml
    network_mode: host   # hindari NAT ganda Docker untuk UDP
    restart: unless-stopped
    volumes:
      - ./livekit.yaml:/etc/livekit.yaml:ro
```

## Cara verifikasi (urutan)

1. Dari HP **pakai data seluler** (luar jaringan kantor): buka `https://meet.falahtech.com`, join room.
2. Cek `https://livekit.io/connection-test` memakai URL `wss://meet.falahtech.com` + token. Semua indikator (UDP, TCP, TURN) harus hijau.
3. Jika UDP merah tapi TCP hijau: port UDP belum terforward. Sambungan tetap jalan lewat TCP tapi video patah-patah.
4. Uji 2+ peserta dari jaringan berbeda selama 10 menit.

## Risiko

- Server dipakai bersama ERP dev, fitdesign, wa-bot, dll. (hostname `srv-prod-sderp`). Beri batas CPU/RAM pada container Vmeet.
- Tanpa TURN, peserta di jaringan yang memblokir UDP dan TCP 7881 tidak bisa masuk. TURN/TLS butuh sertifikat dan hostname DNS-only, ditunda ke fase 2.
- Recording (Egress) jangan di server ini.
- Kapasitas belum diukur. Bandwidth upload internet kantor biasanya jadi batas lebih dulu daripada CPU. Cek upload kantor dan lakukan load test sebelum rilis.
