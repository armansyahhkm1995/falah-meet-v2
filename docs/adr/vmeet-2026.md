# Vmeet (2026)

Status: **Usulan** (stack BE/FE disetujui 2026-12-02; SSO dan jaringan LiveKit menunggu infra) · Format mengikuti [SOP ADR](../sop/adr.md)

## Konteks

Vmeet adalah aplikasi video meeting internal Falah Tech. Dua keputusan awal:

1. Media/real-time memakai [LiveKit](https://github.com/livekit/livekit) (open source, Apache-2.0, SFU, ditulis dengan Go, bisa self-host).
2. Login (SSO) memakai SD-ERP (`https://sd-erp.falahtech.com/`).

## Temuan dari pengecekan

| Hal | Hasil |
|----|----|
| SD-ERP = Frappe/ERPNext | Ya (footer HTML "Built on Frappe") |
| Bisa jadi OAuth2/OIDC provider | Ya. `GET /api/method/frappe.integrations.oauth2.openid_configuration` mengembalikan 200 |
| `/.well-known/openid-configuration` | **404**. Endpoint harus dikonfigurasi manual, tidak bisa auto-discovery |
| `issuer` & semua endpoint | Terbaca **`http://`**, bukan `https://`. Reverse proxy belum meneruskan `X-Forwarded-Proto`. Library OIDC ketat akan menolak karena issuer tidak cocok |
| Tanda tangan `id_token` | **HS256** (secret = client secret), tidak ada `jwks_uri` |
| Endpoint | `authorize`, `get_token`, `openid_profile` (userinfo), `revoke_token`, `introspect_token` |

Akibat HS256: `id_token` hanya bisa diverifikasi oleh client yang memegang secret, jadi login **harus lewat backend** (confidential client). Jangan memakai flow SPA murni.

## Keputusan yang direkomendasikan

**Pilihan bagus, dengan syarat. Jalankan dengan pola BFF + token minting.**

```
Browser ──(1) login──▶ Vmeet API ──(2) OIDC code flow──▶ SD-ERP (Frappe)
   ▲                      │  (3) buat session cookie (httpOnly)
   │                      │
   │   (4) POST /rooms/:id/tokens
   │◀── LiveKit JWT ──────┘  (dibuat backend dengan API key+secret LiveKit)
   │
   └──(5) WebRTC ──▶ LiveKit Server ◀── Redis ──▶ (Egress / Ingress, opsional)
                          │ webhook
                          └──▶ Vmeet API (room_started, participant_joined, dst.)
```

- Frontend tidak pernah memegang secret LiveKit maupun secret SD-ERP.
- LiveKit tidak tahu soal SSO. Backend yang memvalidasi user dari SD-ERP, lalu membuat access token LiveKit (`livekit-server-sdk`) dengan `identity` = email user, `name` = full name, grant `roomJoin` + `room`, TTL pendek (mis. 10 menit, cukup untuk masuk room).
- Hak akses (host / peserta) ditentukan Vmeet (tabel `room_member`), bukan oleh ERP. Role ERP hanya dipakai untuk "boleh login atau tidak".

### Stack (mengikuti SOP internal)

| Komponen | Pilihan | Sumber SOP |
|----|----|----|
| Backend | Node.js 22 LTS + Express 5 + Prisma 6 + PostgreSQL + Zod 3 + Vitest, **JavaScript ES Modules** (JSDoc untuk tipe) | [Modular Layered Monolith](../sop/backend/monolith/modular-layered-monolith.md) |
| Arsitektur | Modular layered monolith (bukan microservices), struktur `modules/<modul>` | [Monolith](../sop/backend/monolith/monolith.md) |
| Frontend | **Next.js** (App Router) + React + TypeScript strict + TanStack Query + Zod + Tailwind + `livekit-client` / `@livekit/components-react` | [MR checklist](../sop/frontend/merge-request-checklist.md), [useEffect](../sop/frontend/useeffect-guidelines.md) |
| Library tambahan BE | `livekit-server-sdk` (token, webhook), `cookie-session` (sesi). OIDC ditulis manual dengan `fetch` (lihat keputusan 5) | - |
| Komponen UI | **Fitcomp** (`http://10.70.0.30:8091/`): shadcn varian **Base UI** (`shadcn init -b base`, `shadcn add <komponen>`) | Library internal |
| Icon | **Fiticon** (`http://10.70.0.30:8090/`): `fiticon` + `@fiticon-kit/assets-essential` saja, dari registry internal `http://10.70.0.30:4873/` (`web/.npmrc`) | Library internal |
| API | REST, plural, kebab-case. Contoh: `POST /rooms`, `POST /rooms/:id/tokens` | [REST naming](../sop/rest-api-naming.md) |
| Database | `vmeet_{env}_2026`, tabel singular `snake_case` | [Common](../sop/backend/common.md), [RDBMS](../sop/database/README.md) |
| Git | `main`, `staging`, `develop`, `feat/*`, `hotfix/*` | [SOP Git](../sop/git.md) |
| Deploy | k3s staging via skill `falah-k3s-deploy` (GitOps, Harbor) untuk API + web | skill tim |

Modul awal: `auth`, `user`, `room`, `meeting` (jadwal), `webhook`, `recording` (fase 2).

### Keputusan stack dan alasannya

1. **Backend JavaScript (bukan TypeScript).** Mengikuti SOP Modular Layered Monolith. Tim sudah memakai pola Express + Prisma di proyek lain. Kontrak API lewat OpenAPI, bukan tipe bersama.
2. **Frontend Next.js (bukan Vite SPA).** Dipilih agar konsisten dengan SOP frontend yang sudah menyebut Next.js. Konsekuensi:
   - Next.js hanya untuk UI. Login SSO, token LiveKit, dan akses data tetap lewat Express. Dilarang menaruh logika bisnis atau akses DB di route handler Next.js.
   - Halaman meeting wajib client component (`"use client"`). Server Components dipakai untuk halaman daftar/jadwal.
   - Deploy sebagai container Node (`output: "standalone"`) dengan batas memori. Versi Next.js dipatok.
   - Satu origin: infra me-route `/api` ke Express dan sisanya ke Next.js, sehingga cookie sesi `httpOnly` tanpa CORS.
3. **Tanpa Redis, RabbitMQ, dan Socket.IO di MVP.** Chat memakai data channel LiveKit. Satu node LiveKit tidak butuh Redis.
4. **Validasi memakai Zod di BE dan FE.** SOP frontend menyebut Yup hanya sebagai contoh ("seperti Yup"). Versi dipatok ke Zod 3 sesuai SOP backend.
5. **OIDC SD-ERP tanpa `openid-client`.** Authorization code + PKCE + `state` ditulis manual (`api/src/modules/auth/repository/sdErpOidc.js`). Identitas diambil dari endpoint userinfo server-ke-server, bukan dari `id_token`, karena Frappe menandatangani `id_token` dengan HS256 tanpa JWKS dan issuer-nya masih `http://`, yang akan ditolak library OIDC standar.
6. **OAuth Client SD-ERP.** Untuk lokal dibuat client **"Vmeet Lokal"** (`client_id` `o8v3cennmk`, redirect `http://localhost:7001/api/auth/callback`, scope `all openid profile email`, skip authorization) pada 2026-12-02. Secret hanya di `api/.env`. Staging/produksi butuh client terpisah dengan redirect `https://meet.falahtech.com/api/auth/callback`. Teruji end-to-end: login SD-ERP → kembali ke Vmeet → token LiveKit ber-identitas user ERP. Catatan: `sub` dari Frappe kosong untuk sebagian akun (mis. Administrator), sehingga identitas memakai email (lihat keputusan 7).
7. **Login Google.** OIDC Google (PKCE) di `api/src/modules/auth/repository/googleOidc.js`. Keputusan produk (2026-12-02): **akun Google mana pun boleh masuk** tanpa pendaftaran, asalkan email terverifikasi oleh Google. `GOOGLE_ALLOWED_DOMAINS` bersifat opsional: bila diisi (mis. `falahtech.co.id`), email di luar domain itu ditolak dengan `FORBIDDEN_DOMAIN`. Konsekuensi: siapa pun dengan akun Google bisa membuat dan masuk rapat, sehingga perlu batas pembuatan room dan otorisasi per room (modul `room`/`meeting`) sebelum dibuka ke publik. Identitas semua provider = email huruf kecil, jadi satu orang punya identitas rapat yang sama lewat SD-ERP maupun Google. OAuth Client **"Vmeet"** (tipe Web application) dibuat 2026-12-02 di project Google Cloud yang kini bernama **Vmeet** (ID project tetap `fitdesain` karena ID tidak bisa diubah; nomor `1081394053466`; tanpa organisasi). App name consent screen: "Vmeet". **Test user terdaftar (2026-12-02)**: `faizrizkyy@gmail.com`, `programmer.falah@gmail.com` (hanya akun yang terdaftar yang bisa masuk selama Testing; tambah lewat Audience → Test users). **Status masih Testing**: tombol *Publish app* nonaktif karena Google mewajibkan URL halaman utama dan URL kebijakan privasi di halaman Branding (belum diisi) dengan redirect `http://localhost:7001/api/auth/callback`; credential hanya di `api/.env`. **Syarat sebelum bisa dipakai karyawan**: audience project itu masih *External + Testing* dengan 0 test user, sehingga Google menolak semua login. Pilihan: (a) *Make internal* (hanya jika project berada di organisasi Workspace `falahtech.co.id`; juga memengaruhi aplikasi lain di project itu) atau (b) tambah test user (maks 100, tiap akun harus didaftarkan manual). Redirect URI produksi `https://meet.falahtech.com/api/auth/callback` ditambahkan saat domain final.
8. **Kontrol akses & sesi (perbaikan 2026-12-02).** Login Google: keputusan akhir pengguna = **akun Google mana pun boleh masuk** (`GOOGLE_ALLOWED_EMAILS` dan `GOOGLE_ALLOWED_DOMAINS` dikosongkan); daftar tetap tersedia bila nanti perlu dibatasi. Email wajib terverifikasi oleh Google. Halaman yang butuh login dibungkus `SessionGuard` (konten tampil setelah `/api/users/me` sukses; 401 → `/login`), proxy mengirim `Cache-Control: no-store` agar tombol Back tidak memulihkan halaman dari bfcache setelah logout, `/login` saat masih login dialihkan ke beranda, dan setiap 401 dari API menghapus cookie sesi yang tidak valid. `SESSION_SECRET` dirotasi untuk mencabut sesi lama.
9. **Banyak alamat publik (uji LAN).** `APP_PUBLIC_URL` boleh berisi beberapa URL; callback OAuth dan URL LiveKit (`{host}`) mengikuti alamat yang dibuka browser bila terdaftar, selain itu URL pertama (mencegah Host header palsu membelokkan redirect).
10. **Login dev.** Jika `APP_ENV=dev` dan variabel `SSO_*` kosong, `/api/auth/login?name=<nama>` langsung membuat sesi. Config menolak start di `qa`/`stg`/`prod` tanpa SSO.
11. **Fiticon & Fitcomp.** Icon hanya dari kategori Essential. Lisensi Iconly di Fiticon hanya untuk pemakaian internal, sesuai dengan Vmeet. Komponen "Meeting Room Control" di Fitcomp masih placeholder, jadi ruang rapat tetap memakai komponen LiveKit. Ikon Essential sudah diunduh dengan `npx fiticon pull essential` ke `web/public/fiticon` (1.942 file, 7,7 MB) dan `FiticonProvider assetBaseUrl="/fiticon"` dipasang di `providers.tsx`, sehingga ikon tidak lagi bergantung pada S3 kantor (`10.70.0.30`). Jalankan ulang perintah itu setelah upgrade paket `@fiticon-kit/assets-essential`.

### Pengecualian dari SOP

| Pengecualian | Alasan |
|----|----|
| SSO memakai SD-ERP, bukan Keycloak (contoh di SOP dan skill deploy) | Keputusan awal proyek. Diisolasi di adapter `auth/oidc-provider` agar bisa pindah ke Keycloak |
| Struktur `modules/` dipilih, bukan `application/frameworks/adapters` di `nodejs.md` | Dua struktur di SOP saling bertabrakan. `modules/` lebih baru dan sesuai modular monolith |
| Pilihan framework FE, state, dan styling tidak ada di SOP | Diisi oleh ADR ini (Next.js, TanStack Query, Tailwind) |

## Desain frontend

Acuan: halaman beranda Google Meet (screenshot referensi, 2026-12-02). Yang ditiru hanya **tata letak dan alur**. Nama, logo, warna merek, dan aset Google tidak dipakai; Vmeet memakai identitas sendiri.

| Area | Keputusan |
|----|----|
| **Beranda** (di luar rapat) | Mengikuti pola Meet: bar atas dengan logo Vmeet, kolom **"Masukkan kode atau link"** + tombol **Gabung**, tombol **Baru**, dan menu profil. Navigasi samping dengan tab **Rapat**. Strip tanggal satu minggu (pilih hari), daftar rapat pada hari terpilih, dan *empty state* "Tidak ada rapat yang dijadwalkan untuk hari ini" dengan tombol Baru |
| **Halaman login** (`/login`) | Mengikuti referensi desain dua kolom: kiri tagline "Permudah meeting dan kolaborasi antar tim, di mana saja!" + ilustrasi jendela rapat (dirakit dari kartu + ikon Fiticon melayang, tanpa aset gambar); kanan logo, sapaan, tombol **Masuk dengan SD-ERP** (gradasi Falah) dan **Google**. **Tidak ada pendaftaran** dan tidak ada form email/password: akses hanya lewat SSO. Kegagalan login kembali ke `/login?error=<kode>` dengan pesan Indonesia |
| **Kalender tanggal** | Klik judul tanggal atau ikon kalender membuka popover kalender bulanan (komponen `Calendar` shadcn dari Fitcomp, minggu mulai Minggu seperti Meet). Hari terpilih bergradasi Falah, hari ini diberi cetak tebal. Memilih tanggal menutup popover dan memindahkan strip mingguan |
| **Animasi tanggal** | Penanda hari terpilih satu elemen yang bergeser (`translateX`, 500 ms, ease-out) agar mulus, bukan latar per tombol. Pindah minggu: strip meluncur dari arah perpindahan (400 ms), judul tanggal berganti dengan fade + naik. Mati bila `prefers-reduced-motion` |
| **Menu profil & setelan** | Avatar di pojok kanan atas membuka kartu (nama, email, penyedia login) dengan tombol **Keluar** (hapus sesi + cache, `location.replace('/login')`). Ikon roda gigi membuka dialog **Setelan** bergaya Meet: navigasi kiri (Audio/Video, pill aktif membulat kanan), isi kanan dengan label biru. Audio: pilih mikrofon + indikator level suara (lingkaran biru, Web Audio API), pilih pengeras suara + tombol **Tes** (nada pendek via `setSinkId`). Video: pilih kamera + pratinjau langsung. Mikrofon/kamera disimpan LiveKit di localStorage (dipakai layar pra-gabung); pengeras suara disimpan `vmeet-audio-output` dan dipakai `LiveKitRoom` (`audioOutput`). Tab "Histori panggilan" dan "Umum" milik Meet tidak diadaptasi |
| **Tombol** | Komponen `Button` shadcn: tanpa `bg-clip-padding` dan dengan `bg-origin-border`. Border transparan 1px + `padding-box` membuat garis di tepi tombol bergradasi: putih di bawah (clip) dan biru tua di kiri (origin, gradasi terulang ke area border). Jangan ubah kembali |
| **Ilustrasi login** | Ilustrasi 3D clay dibuat dengan **Google Flow (Nano Banana 2.1)** dari prompt orisinal (2026-12-02): orang duduk di kursi pink memegang tablet, layar panggilan video dengan rekan melambai, ikon kalender/chat/mikrofon/grup melayang, rak tanaman, tulip. Tidak memakai gambar referensi myEdlinks sebagai input (aset pihak lain). File `web/public/login-illustration.webp` (1200×1178, ±43 KB, dipotong dari unduhan 2K), tepinya dipudarkan dengan CSS mask agar menyatu dengan gradasi panel. Project Flow tersimpan di akun Google pengguna. Ganti file ini bila ada ilustrasi resmi dari desainer |
| **Ruang rapat** | Memakai UI **bawaan Vmeet** (komponen LiveKit: `@livekit/components-react`), bukan meniru tampilan ruang rapat Meet. Hanya di-*theme* (warna, logo, font) agar serasi dengan beranda |
| Tombol **Baru** | Pilihan membuat rapat instan atau menjadwalkan rapat (modul `room` dan `meeting`) |
| **Gabung** | Menerima kode rapat atau tautan, lalu masuk lewat layar pra-gabung (cek kamera/mikrofon) bawaan LiveKit |
| **Warna brand** | Gradasi khas Falah dari Company Profile CMS (`_tokens.scss`): `linear-gradient(135deg, #38bdf8 0%, #1f7ae0 100%)` + bayangan `0 10px 22px -12px rgb(31 122 224 / 0.8)` untuk tombol utama (termasuk tombol "Gabung sekarang" LiveKit). `--primary: #1f7ae0`, latar beranda memakai backdrop biru muda yang sama dengan CMS. Token di `web/src/app/globals.css` |
| **Logo** | `falah-icon.png` dari Company Profile CMS (`web/public/falah-icon.png`, favicon `web/src/app/icon.png`) |
| **Animasi halaman** | `PageTransition` dari Abtutor (`apps/web/src/components/motion.tsx`): fade + naik 18px + blur 8px, 500 ms, jeda bertahap 45 ms, menghormati `prefers-reduced-motion`. Dipindahkan tanpa `framer-motion` (cukup Web Animations API). Dipakai di beranda dan layar pra-gabung, tidak di dalam ruang rapat |
| Bagian lain di referensi | **Tidak diadaptasi**: banner paket premium/upgrade dan tab "Panggilan telepon" (telepon/SIP di luar MVP) |

Halaman beranda memakai Server Components (daftar rapat per tanggal); ruang rapat client component, sesuai keputusan stack di atas. Komponen UI mengikuti aturan SOP (UI tanpa logika, logika di custom hook, a11y wajib).

## Risiko utama

1. **Jaringan LiveKit (paling sering salah).** Media jalan lewat UDP/TCP langsung, bukan HTTP. Butuh port RTC (UDP 50000-60000 atau mux 7882, TCP 7881 fallback), TURN (443/TLS dan 3478/UDP), dan IP publik. Traefik/Ingress k3s tidak bisa me-route media. **Jangan taruh LiveKit di balik ingress biasa**; pakai `hostNetwork` atau VM sendiri dengan IP publik/NAT yang benar. API Vmeet dan web boleh tetap di k3s.
2. **SD-ERP jadi single point of failure.** ERP mati = tidak ada yang bisa masuk meeting baru. Sesi yang sudah berjalan tidak terdampak. Bungkus di belakang adapter (`auth/oidc-provider`) supaya bisa pindah ke Keycloak (standar di skill deploy tim) tanpa ubah modul lain.
3. **Issuer `http://` dan tanpa discovery.** Perbaiki di sisi proxy SD-ERP (`X-Forwarded-Proto: https`) sebelum integrasi, atau tetapkan endpoint manual dan matikan pengecekan issuer dengan sadar (dicatat sebagai pengecualian).
4. **Tamu eksternal.** Orang di luar perusahaan tidak punya akun ERP. Putuskan sejak awal: hanya internal, atau ada link tamu (token LiveKit tanpa SSO, TTL pendek, host harus menyetujui).
5. **Recording** (Egress) memakai Chrome headless, berat di CPU dan butuh Redis. Tunda ke fase 2 kecuali memang wajib.
6. **Secret**: API key/secret LiveKit dan client secret OAuth hanya di secret manager/env, tidak masuk repo.

## Yang sengaja ditunda (MVP)

Recording, Ingress (RTMP/WHIP), breakout room, transkrip, chat persisten (chat bawaan lewat data channel cukup), aplikasi mobile native, multi-region.

## Langkah awal

1. Di SD-ERP buat **OAuth Client** (scope `openid email profile`, redirect `https://<vmeet>/api/auth/callback`), simpan secret ke env.
2. Perbaiki issuer https di proxy SD-ERP.
3. Jalankan LiveKit lokal (`livekit-server --dev`) dan buat spike: login SSO, token, join room 2 peserta.
4. Tentukan host LiveKit (VM + IP publik) sebelum staging.

## Pertanyaan terbuka

- Target peserta bersamaan per room dan total? (menentukan ukuran server dan perlu Redis multi-node atau tidak)
- Perlu recording? Tamu eksternal?
- Siapa yang boleh membuat room: semua user ERP atau role tertentu?
- Hosting LiveKit: VM terpisah atau LiveKit Cloud sementara waktu?

## Referensi

- [LiveKit: tokens & grants](https://docs.livekit.io/frontends/reference/tokens-grants.md)
- [LiveKit: self-hosting Egress](https://docs.livekit.io/transport/self-hosting/egress.md), [Ingress](https://docs.livekit.io/transport/self-hosting/ingress.md)
- [Frappe OAuth provider](https://docs.frappe.io/framework/user/en/guides/integration/rest_api/oauth-2)
