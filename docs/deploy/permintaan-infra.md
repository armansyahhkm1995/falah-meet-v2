# Permintaan ke Infra: Vmeet online

Server: `10.70.0.29` (user `sd`). Detail teknis: [livekit-selfhost-10.70.0.29.md](livekit-selfhost-10.70.0.29.md).

Prinsip: infra mengerjakan **sekali** dan hanya urusan jaringan. Semua instalasi, update, dan konfigurasi aplikasi dikerjakan tim Vmeet.

## Dua tahap supaya tidak saling menunggu

| Tahap | Cakupan | Yang dibutuhkan dari infra |
|----|----|----|
| **1. Internal (LAN/VPN)** | Dipakai karyawan dari jaringan kantor | Hanya rute proxy dan DNS (bagian A) |
| **2. Dari luar kantor** | Karyawan WFH / tamu | Tambah port forward UDP/TCP (bagian B) |

Tahap 1 bisa live tanpa membuka port ke internet. Media WebRTC antar peserta di LAN tidak perlu melewati firewall luar. Di tahap 1 LiveKit kita set `use_external_ip: false` agar mengiklankan `10.70.0.29`; di tahap 2 diganti ke IP publik (urusan kita, bukan infra).

## A. Rute dan DNS (tahap 1)

| # | Permintaan | Detail |
|----|----|----|
| A1 | DNS `meet.falahtech.com` | Lewat Cloudflare (proxied), seperti domain lain |
| A2 | Rute `/rtc` | → `10.70.0.29:7880`, WebSocket (upgrade), timeout minimal 120 dtk |
| A3 | Rute `/api` | → `10.70.0.29:7002` |
| A4 | Rute `/` (sisanya) | → `10.70.0.29:7001` |
| A5 | Header | Teruskan `Host`, `X-Forwarded-Proto: https`, `X-Forwarded-For`. Ini juga memperbaiki issuer `http://` di SD-ERP yang kita pakai untuk SSO |

## B. Akses dari luar kantor (tahap 2)

| # | Permintaan | Detail |
|----|----|----|
| B1 | DNS `rtc.falahtech.com` | **DNS only** (awan abu-abu, bukan proxied), mengarah ke IP publik kantor (`103.182.185.226`, konfirmasi) |
| B2 | Port forward ke `10.70.0.29` | **UDP 7882** dan **TCP 7881**. Hanya dua port ini |
| B3 | Firewall server | `sudo ufw allow 7881/tcp && sudo ufw allow 7882/udp` |
| B4 | Kernel UDP buffer | `echo -e "net.core.rmem_max=5000000\nnet.core.wmem_max=5000000" \| sudo tee /etc/sysctl.d/99-livekit.conf && sudo sysctl --system` |

## Cara infra memverifikasi (tanpa perlu paham aplikasi)

1. Setelah A selesai: `curl -i https://meet.falahtech.com/api/health` → harus `200` (kita sediakan endpoint ini).
2. Setelah B2: dari jaringan luar kantor, `nc -u -v -z 103.182.185.226 7882` dan `nc -v -z 103.182.185.226 7881`. TCP harus terbuka. UDP `nc -z` tidak pasti, jadi uji final tetap lewat connection test LiveKit oleh tim Vmeet.

## Yang disediakan tim Vmeet

- Port tetap: 7001 (Next.js), 7002 (Express), 7880 (LiveKit signaling), 7881/TCP + 7882/UDP (media). Tidak bentrok dengan aplikasi lain di server.
- Satu folder `~/vmeet` dengan `compose.yaml`; seluruh container punya batas CPU/RAM dan `restart: unless-stopped`.
- Endpoint `/api/health` untuk cek dari proxy.
- Secret hanya di `.env` server (tidak di repo, tidak dikirim lewat chat).
- Dokumen deploy dan rollback.

## Tidak diminta (sengaja ditunda)

TURN/TLS (sertifikat), recording, load balancer, Redis. Dibuat nanti jika benar-benar dibutuhkan.

## Informasi yang masih perlu dari infra

1. Reverse proxy yang melayani `*.falahtech.com` ada di mana dan siapa yang mengelolanya?
2. Apakah `103.182.185.226` memang IP publik yang menerima koneksi masuk ke `10.70.0.29`?
3. Apakah ada firewall di antara router dan server selain `ufw`?
4. Boleh pakai subdomain `meet` dan `rtc`, atau ada aturan penamaan lain?
