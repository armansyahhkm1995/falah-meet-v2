# Core-Standards

Dokumentasi standart backend untuk tim yang mengembangkan dengan Go, PHP, Python, dan Node.js.

## Struktur dokumen

* [Common](https://wiki.falahtech.com/doc/parent-sop-backend-engineering-common-standard-MWmvfCwGtk)
* [NodeJS](https://wiki.falahtech.com/doc/nodejs-expressjs-strapi-Ft14PsVuBF)
* [GO](https://wiki.falahtech.com/doc/go-gin-ySAOuE0eWE)

```yaml
Core-Standards/
├── README.md
├── 00-parent/
│   └── SOP-COMMON.md
├── 01-go/
│   └── SOP-GO-GIN.md
├── 02-php/
│   └── SOP-PHP-LARAVEL-BACKPACK.md
├── 03-python/
│   └── SOP-PYTHON-FASTAPI-DJANGO-ERPNEXT.md
└── 04-nodejs/
    └── SOP-NODEJS-EXPRESS-STRAPI.md
```

## Cara menggunakan dokumen (parent dan child/fork)


1. Baca `00-parent/SOP-COMMON.md` terlebih dahulu. Dokumen ini adalah sumber aturan lintas bahasa.
2. Pilih satu dokumen child sesuai bahasa dan framework proyek.
3. Dokumen child mewarisi seluruh aturan parent, kemudian menambahkan aturan khusus bahasa/framework. Child hanya boleh mengubah aturan parent jika terdapat kebutuhan teknis atau batasan framework yang nyata dan pengecualiannya ditulis secara eksplisit.
4. Jika ada aturan parent yang ingin diubah, ajukan perubahan pada parent lalu periksa dampaknya ke seluruh child. Jangan mengubah salinan aturan bersama secara diam-diam.
5. Jika satu sistem terdiri dari beberapa bahasa, tetapkan kontrak API dan standar database di level sistem. Jangan membiarkan format request/response berubah hanya karena implementasi endpoint berbeda bahasa.

## Dokumen turunan

| Bahasa | Framework / platform | Dokumen |
|----|----|----|
| Go | Gin | [SOP Go + Gin](go.md) |
| PHP | Laravel, Backpack for Laravel 3.x | [SOP PHP + Laravel + Backpack](php.md) |
| Python | FastAPI, Django, Frappe / ERPNext | [SOP Python + FastAPI + Django + ERPNext](python.md) |
| Node.js | Express.js, Strapi | [SOP Node.js + Express.js + Strapi](nodejs.md) |

## Ringkasan hasil review SOP awal

| Area | Kondisi pada SOP awal | Keputusan dalam revisi |
|----|----|----|
| Environment | Ada `dev`, `stag`, `prod`, `qa`, tetapi singkatan dan urutannya belum jelas | Distandarkan menjadi `dev`, `qa`, `stg`, `prod`; arti tiap environment dijelaskan |
| Database name | Format ada, tetapi placeholder `year-project` ambigu | Menjadi `{project_code}_{environment}_{project_year}`; tahun adalah tahun awal proyek, bukan tahun berjalan |
| Table name | Contoh singular dan plural bercampur | Standar tabel entity menggunakan singular `snake_case`; pivot mengikuti dua entity dan urutan alfabetis |
| Column name | `camelCase` | Direkomendasikan `snake_case` untuk konsistensi SQL dan ORM; lakukan mapping di persistence jika nama kontrak berbeda |
| Environment variable | Sudah UPPERCASE + underscore | Dipertahankan dan ditambah aturan secret management |
| File name | Node `kebab-case`, Laravel `PascalCase` | Mengikuti permintaan baru: Node `camelCase`; PHP `camelCase` untuk file non-class, tetapi file class PSR-4 tetap `PascalCase` |
| Function / variable | Belum dibedakan menurut bahasa | Go/Python `snake_case` dengan pengecualian identifier Go yang harus diekspor; PHP/Node.js `camelCase` |
| Class / type | Ada aturan class singular, tetapi tidak lengkap | Ditambah aturan per bahasa, interface, DTO, repository, dan pengecualian Go |
| Architecture | Baru menyebut use case secara sekilas | Ditambahkan batas tanggung jawab Presentation, Application, Domain, Infrastructure |
| Operasional | Belum ada standar terstruktur | Ditambahkan API, error, security, observability, resilience, testing, CI/CD, deployment, backup, dan dokumentasi |

## Prinsip penting

* Baca parent sebelum menerapkan child.
* Ikuti konvensi framework yang wajib untuk file hasil generator, autoloading, metadata, atau runtime. Jangan mengganti nama file framework-generated jika hal itu memutus discovery/autoloading.
* Aturan ini adalah standar engineering internal. Jika bertentangan dengan kebutuhan kontrak eksternal, standar regulator, atau konvensi framework yang wajib, catat pengecualian melalui ADR (Architecture Decision Record).
* Gunakan versi framework yang masih mendapat security update untuk proyek baru. Dokumen Backpack 3.x disertakan karena diminta, tetapi lini tersebut adalah dokumentasi versi lama dan tidak boleh dianggap sebagai rekomendasi versi baru.

## Status dokumen

* Status: Draft untuk review dan adopsi tim.
* Bahasa dokumen: Bahasa Indonesia.
* Terakhir disusun: 9 November 2026.

\

