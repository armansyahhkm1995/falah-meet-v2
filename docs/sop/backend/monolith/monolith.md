# Monolith

# Struktur


:::info
Yang sudah di gabung dari: 

language: PHP (Laravel | Backpack For Laravel), Python (FastApi), Nodejs (Strapi)

project: Badiklat, AI Question, Bahan Ajar BN

:::

## Standart

```yaml
<service-root>/
├── src/
│   ├── main                         # titik masuk: menyusun aplikasi
│   │   ├── app                      #   membentuk aplikasi
│   │   └── server                   #   menjalankan aplikasi dan membuka | menutup koneksi saat berhenti
│   ├── core/
│   │   ├── config                   # sumber konfigurasi tunggal
│   │   └── dependencies             # composition root: pembuat koneksi/client dan penghubung dependency
│   ├── modules/
│   │   └── <modul>/                 # satu modul bisnis
│   │       ├── routes/              # peta path ke controller
│   │       │   └── <audiens>
│   │       ├── schemas/             # bentuk input request tiap endpoint
│   │       ├── controllers/         # entry per audiens
│   │       │   └── <audiens>
│   │       ├── usecases/            # ★ proses bisnis
│   │       │   ├── index            # factory use case modul
│   │       │   ├── <aksi>           # satu proses bisnis per file
│   │       │   └── internal/        # use case yang boleh dipanggil modul lain
│   │       │       └── <aksi>
│   │       ├── models/              # definisi data milik modul
│   │       ├── serialize/           # bentuk response json agar tidak membawa semua data
│   │       └── repository/          # akses ke sumber non-ORM milik modul
│   ├── frameworks|shared/           # mendefinisikan file file yang terlepas dari semua proses bisnis, logic apapun
│   │   ├── jobs/                    # (kondisional) pemicu async
│   │   ├── helpers/                 # fungsi murni & client teknis lintas modul
│   │   ├── errors/                  # definisi error aplikasi
│   │   ├── resources/               # (kondisional) transformer lintas modul
│   │   └── middlewares/             # pemeriksaan umum sebelum controller
│           └── <penerjemah-error>   # mengubah error aplikasi menjadi response
├── database/                        # data dan struktur database (bukan runtime)
│   ├── migrations/                  #   (opsional) perubahan struktur database
│   └── seeds/                       #   seed data awal
└── config/                          # file konfigurasi per lingkungan dan tenant
```

# Penjelasan

| **Path** | **SRP: satu tanggung jawab** | **DI: cara mendapat dependency** |
|----|----|----|
| ```javascript
main
``` | Hanya menyusun aplikasi. | Memanggil```javascript
core/dependencies
```, tidak membuat dependency sendiri. |
| ```javascript
main/app
``` | Hanya merakit middleware dan route. | Menerima route yang sudah terhubung dari composition root. |
| ```javascript
main/server
``` | Hanya menjalankan aplikasi dan menutup koneksi. | Memakai koneksi yang dibuat di```javascript
core/dependencies
``` |
| ```javascript
core/config
``` | Hanya membaca dan memeriksa konfigurasi. | Tidak bergantung pada komponen lain; nilainya diberikan ke komponen lewat composition root. |
| ```javascript
core/dependencies
``` | Hanya membuat dan menghubungkan dependency. | Satu-satunya tempat objek dibuat; hasilnya diberikan lewat constructor atau parameter. |
| ```javascript
modules/<modul>
``` | Hanya mewakili satu domain bisnis. | Semua dependency modul datang dari composition root. |
| ```javascript
routes
``` | Hanya memetakan path ke controller. | Memakai controller yang sudah dibuat, tidak membuatnya. |
| ```javascript
routes/<audiens>
``` | Hanya memetakan path untuk satu audiens. | Sama dengan```javascript
routes
```. |
| ```javascript
schemas
``` | Hanya menetapkan bentuk input. | Tanpa dependency; dipasang di route sebelum controller. |
| ```javascript
controllers
``` | Hanya membaca input, memanggil use case, dan mengembalikan response. | Menerima use case lewat constructor. |
| ```javascript
controllers/<audiens>
``` | Sama, untuk satu audiens. | Sama dengan```javascript
controllers
```. |
| ```javascript
usecases
``` | Hanya menjalankan proses bisnis. | Menerima repository, model, dan client lewat constructor atau parameter. |
| ```javascript
usecases/index
``` | Hanya merangkai use case milik modul. | Menerima dependency dari composition root, lalu meneruskannya ke tiap use case. |
| ```javascript
usecases/<aksi>
``` | Hanya satu proses bisnis. | Dependency masuk dari```javascript
usecases/index
```. |
| ```javascript
usecases/internal
``` | Hanya aksi yang dibuka untuk modul lain. | Modul lain memanggilnya lewat composition root, tidak lewat model modul ini. |
| ```javascript
models
``` | Hanya mendefinisikan data modul. | Tidak bergantung pada use case atau controller. |
| ```javascript
serialize
``` | Hanya membentuk response. | Fungsi murni, tanpa dependency data. |
| ```javascript
repository
``` | Hanya mengakses satu sumber data non-ORM. | Menerima client lewat constructor dari composition root. |
| ```javascript
errors
``` | Hanya mendefinisikan jenis error aplikasi. | Tanpa dependency. |
| ```javascript
jobs
``` | Hanya memicu use case secara async. | Menerima use case lewat constructor. |
| ```javascript
helpers
``` | Hanya fungsi murni atau client teknis lintas modul. | Tidak bergantung pada modul bisnis; client dibuat di composition root. |
| ```javascript
resources
``` | Hanya transformer lintas modul. | Fungsi murni, tanpa dependency data. |
| ```javascript
middlewares
``` | Hanya pemeriksaan umum sebelum controller. | Menerima kebutuhan (misalnya konfigurasi) dari composition root; tidak memanggil use case bisnis. |
| ```javascript
middlewares/<penerjemah-error>
``` | Hanya mengubah error aplikasi menjadi response. | Memakai jenis error dari```javascript
errors
```. |
| ```javascript
database
``` | Hanya menyimpan data dan struktur database di luar runtime. | Tidak dipakai kode runtime. |
| ```javascript
database/migrations
``` | Hanya perubahan struktur database. | Dijalankan terpisah dari aplikasi. |
| ```javascript
database/seeds
``` | Hanya data awal. | Dijalankan terpisah dari aplikasi. |
| ```javascript
config
``` | Hanya nilai konfigurasi per lingkungan dan tenant. | Dibaca hanya oleh```javascript
core/config
``` |

\

