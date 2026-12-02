# Backend Engineer Common Standard

> Dokumen ini adalah sumber aturan lintas bahasa (parent). Semua dokumen Go, PHP, Python, dan Node.js mewarisi aturan di sini. Aturan khusus bahasa ditulis pada dokumen child.

* **Status:** Draft untuk review dan adopsi tim
* **Pemilik:** Backend Engineering
* **Cakupan:** REST API, worker, scheduled job, integrasi layanan, dan backend berbasis database
* **Berlaku untuk:** Go, PHP, Python, Node.js serta framework terkait

## 1. Cara membaca aturan

Kata **WAJIB** berarti harus dipenuhi. **SEBAIKNYA** berarti rekomendasi yang perlu diikuti kecuali ada alasan teknis. **BOLEH** berarti pilihan yang dapat digunakan sesuai kebutuhan.

Urutan penerapan:


1. Ketentuan keamanan, hukum, kontrak eksternal, dan batasan runtime.
2. Ketentuan wajib bahasa atau framework (misalnya PSR-4, mekanisme generator, atau aturan identifier Go yang diekspor).
3. Dokumen child bahasa/framework.
4. Dokumen parent ini.

Setiap pengecualian terhadap urutan tersebut harus ditulis dalam ADR atau catatan teknis proyek, bukan hanya disampaikan secara lisan.

## 2. Prinsip desain backend

### 2.1 Layered architecture

Gunakan layered architecture. Pemisahan folder boleh menyesuaikan bahasa/framework, tetapi tanggung jawab dan arah dependensi harus tetap jelas.

```text
Client / External System
        |
        v
Presentation  : route, handler/controller, request DTO, response serializer
        |
        v
Application   : use case, application service, command/query, orchestration
        |
        v
Domain        : entity, value object, domain rule, domain error, repository port
        ^
        |
Infrastructure: database adapter, ORM, cache, queue, object storage, HTTP client
```

**Tanggung jawab tiap layer:**

| Layer | Bertanggung jawab atas | Tidak boleh menjadi tempat untuk |
|----|----|----|
| Presentation | Menerima request, autentikasi/otorisasi tingkat transport, validasi bentuk input, memanggil use case, membentuk HTTP response | Query database langsung, aturan bisnis inti, transaksi bisnis yang kompleks |
| Application | Menjalankan alur bisnis/use case, mengatur transaksi, memanggil domain dan port, mengorkestrasi beberapa repository/service | Detail SQL, detail HTTP framework, konfigurasi driver database |
| Domain | Entitas, value object, invariant, aturan bisnis inti, domain event/error, kontrak repository yang diperlukan domain | Import framework web, ORM, Redis, SDK vendor, atau detail deployment |
| Infrastructure | Implementasi repository, ORM, client API eksternal, cache, message broker, file/object storage | Menentukan aturan bisnis baru yang seharusnya berada di domain/application |

Aturan dependensi mengarah ke dalam: Presentation boleh mengenal Application; Infrastructure mengimplementasikan kontrak yang dibutuhkan Application/Domain; Domain tidak bergantung pada framework atau Infrastructure.

### 2.2 Kapan perlu membuat layer atau abstraksi?

* Buat use case ketika ada satu tujuan bisnis yang jelas, misalnya `CreateUser` atau `ApprovePurchaseOrder`.
* Buat repository interface/port ketika application/domain perlu mengakses data tanpa terikat ORM tertentu.
* Buat adapter untuk integrasi eksternal agar SDK/vendor tidak menyebar ke seluruh aplikasi.
* Jangan membuat interface, factory, manager, atau wrapper hanya untuk menambah jumlah file. Abstraksi harus menyelesaikan kebutuhan nyata: isolasi dependency, testability, variasi implementasi, atau batas domain.
* Satu file sebaiknya mempunyai satu tanggung jawab utama. File boleh berisi beberapa deklarasi kecil yang sangat erat kaitannya jika hal itu lebih mudah dibaca dan sesuai idiom bahasa.

## 3. Aturan penamaan umum

### 3.1 Aturan dasar

Setiap nama file, folder, class/type, fungsi, method, variable, constant, route, dan database object WAJIB:

* Menggambarkan tujuan atau data yang diwakili.
* Menggunakan istilah domain yang konsisten dengan istilah produk/bisnis.
* Menghindari singkatan internal yang tidak umum (`usr`, `usrMngr`, `doIt`, `data1`). Singkatan umum seperti `ID`, `URL`, `HTTP`, dan `API` boleh digunakan sesuai konvensi bahasa.
* Tidak menggunakan nama yang terlalu luas seperti `Helper`, `Common`, `Manager`, atau `Utils` tanpa batas tanggung jawab yang jelas.
* Menggunakan bentuk singular untuk nama entity/class/type yang mewakili satu objek, bukan daftar objek.

Contoh:

```text
Baik:    UserRepository, CreateUser, PaymentGateway, user_id
Hindari: TakeRepository, CanRepository, DataManager, doProcess
```

### 3.2 Matriks naming lintas bahasa

| Elemen | Go | Python | PHP | Node.js |
|----|----|----|----|----|
| File kode | `snake_case.go` | `snake_case.py` | `camelCase.php`; file class PSR-4: `PascalCase.php` | `camelCase.js` / `.mjs` / `.ts` |
| Folder/package/module | package Go huruf kecil, satu kata bila memungkinkan | package/module `snake_case` atau nama app yang deskriptif | namespace/class folder mengikuti PSR-4 dan konvensi proyek | folder `camelCase` atau nama domain yang konsisten |
| Variable lokal | `snake_case` | `snake_case` | `$camelCase` | `camelCase` |
| Function/method | `snake_case` untuk identifier internal; exported Go mengikuti `MixedCaps` | `snake_case` | `camelCase` | `camelCase` |
| Class / struct / type | `PascalCase` untuk type; struct menggantikan konsep class | `PascalCase` | `PascalCase` | `PascalCase` untuk class |
| Constant | mengikuti aturan identifier Go; exported memakai `PascalCase` | `UPPER_SNAKE_CASE` | `UPPER_SNAKE_CASE` untuk constant | `UPPER_SNAKE_CASE` untuk constant |
| Private/internal | unexported (huruf awal kecil), nama `snake_case` sesuai kebijakan internal | awalan `_` untuk internal bila relevan | `private`/`protected` visibility | awalan `_` hanya bila konvensi tim membutuhkannya; gunakan module boundary |
| JSON/API field default | `snake_case` | `snake_case` | `camelCase` | `camelCase` |

Pengecualian wajib dicatat:

* Identifier Go yang diekspor harus diawali huruf kapital. Go idiomatis menggunakan `MixedCaps`/`mixedCaps`, bukan underscore; karena itu function/type/field publik menggunakan `PascalCase`/`MixedCaps`. `snake_case` untuk identifier internal adalah kebijakan khusus tim yang berbeda dari idiom Go dan harus diterapkan secara konsisten.
* PHP class file yang di-autoload melalui PSR-4 harus cocok dengan namespace dan nama class. Gunakan `PascalCase.php` untuk file berisi class/interface/trait/enum, walaupun file PHP non-class boleh memakai `camelCase.php`.
* File yang dibuat atau dibaca otomatis oleh framework (contohnya file route, config, schema, hooks, atau migration tertentu) harus mengikuti format yang dikenali framework. Jangan merusak discovery/autoloading hanya untuk mengejar format nama internal.

### 3.3 Kontrak API lintas bahasa

Aturan default child adalah Go/Python memakai `snake_case` dan PHP/Node.js memakai `camelCase` untuk JSON request/response. Namun, **format API adalah kontrak eksternal, bukan sekadar pantulan nama variable internal**.

* Untuk satu API yang dikonsumsi beberapa client atau ditulis oleh beberapa bahasa, tetapkan satu format field di OpenAPI/JSON Schema dan konsisten untuk semua implementasi.
* Bila kontrak sistem memilih `camelCase`, implementasi Go/Python harus melakukan mapping di serialization boundary. Bila kontrak memilih `snake_case`, implementasi PHP/Node.js harus melakukan mapping di serialization boundary.
* Jangan mengubah nama field API secara diam-diam karena refactor bahasa/framework.
* Versioning API dipakai ketika ada perubahan kontrak yang tidak kompatibel.

## 4. Environment dan konfigurasi

### 4.1 Environment

Gunakan nama environment berikut:

| Environment | Value | Tujuan |
|----|----|----|
| Development | `dev` | Pengembangan lokal dan integrasi awal |
| Quality Assurance | `qa` | Pengujian QA/SQA dan verifikasi acceptance |
| Staging | `stg` | Lingkungan pra-produksi yang sedekat mungkin dengan production |
| Production | `prod` | Layanan yang digunakan pengguna sebenarnya |

`stag` dari dokumen awal distandarkan menjadi `stg`. Jangan memakai `LD`, `FE`, atau `BE` sebagai nama environment karena bukan nama environment yang mandiri.

### 4.2 Format environment variable

Format: `UPPER_SNAKE_CASE`.

```env
APP_ENV=dev
APP_PORT=4000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=medical_tf_dev_2025
DB_USER=app_user
DB_PASSWORD=change-me
REDIS_HOST=localhost
REDIS_PORT=6379
```

Aturan:

* Nama variable terdiri dari huruf kapital, angka, dan underscore.
* Gunakan nama yang menjelaskan fungsi dan ruang lingkupnya (`PAYMENT_GATEWAY_TIMEOUT_SECONDS`, bukan `TIME`).
* Sertakan `.env.example` atau template konfigurasi tanpa credential asli.
* File `.env`, private key, token, password, dan credential produksi WAJIB masuk `.gitignore` dan tidak boleh disimpan dalam repository.
* Production secret disimpan melalui secret manager atau fasilitas secret platform deployment.
* Validasi konfigurasi saat aplikasi startup. Aplikasi harus gagal startup dengan pesan yang jelas jika konfigurasi wajib hilang atau formatnya salah.
* Hindari default credential atau default secret untuk production.

## 5. Database naming dan design

### 5.1 Nama database

Format yang dipertahankan dari SOP awal, dengan placeholder diperjelas:

```text
{project_code}_{environment}_{project_year}
```

Semua lowercase `snake_case`. `project_year` adalah tahun dimulainya proyek, bukan tahun berjalan yang harus diganti setiap Januari.

Contoh:

```text
medical_tf_dev_2025
disaster_pj_qa_2025
medical_tf_prod_2025
```

Jika organisasi memerlukan nama database yang tidak memuat tahun, perubahan format harus disetujui sebagai standar organisasi dan konsisten untuk semua environment.

### 5.2 Nama table

Gunakan `snake_case` dan nama entity singular untuk tabel utama.

```text
user
profile
role
permission
profile_user
permission_role
```

Untuk tabel pivot many-to-many, gunakan dua nama entity singular dalam urutan alfabetis: `{entity_a}_{entity_b}`. Contoh `role_user`, bukan `users_roles` di satu modul dan `user_role` di modul lain.

Tabel khusus framework yang dibuat otomatis (contohnya `tabArticle` di Frappe) merupakan pengecualian dan mengikuti framework.

### 5.3 Nama column

**Standar baru:** `snake_case` untuk nama kolom database. Contoh:

```text
id
user_id
full_name
email_address
created_at
updated_at
deleted_at
```

Alasan perubahan dari `camelCase` pada SOP awal:

* Lebih konsisten dengan konvensi SQL dan banyak ORM.
* Menghindari identifier campuran huruf besar-kecil yang dapat menimbulkan kebutuhan quoting pada PostgreSQL.
* Lebih mudah dipakai dalam migration, query SQL, indeks, constraint, dan tooling lintas bahasa.

Jangan menyamakan nama kolom dengan nama variable aplikasi. Mapping dilakukan di repository/ORM atau serializer.

### 5.4 Primary key, foreign key, index, dan constraint

* Primary key standar: `id`. Jika menggunakan UUID/ULID, pilih satu strategi per domain dan dokumentasikan.
* Foreign key: `{singular_entity}_id`, contoh `user_id`, `department_id`.
* Unique constraint: `uq_{table}_{column(s)}`.
* Index: `idx_{table}_{column(s)}`.
* Foreign key constraint: `fk_{table}_{referenced_table}`.
* Check constraint: `chk_{table}_{rule}`.
* Nama constraint harus singkat, deskriptif, dan unik dalam batasan engine database.
* Tambahkan index berdasarkan query/pola akses yang nyata, bukan pada setiap kolom secara otomatis.
* Tentukan tipe data, nullability, default, precision, dan uniqueness secara eksplisit.
* Hindari menyimpan nilai turunan yang dapat dihitung kecuali ada alasan performa/kebutuhan historis yang jelas.

### 5.5 Timestamp dan audit

Untuk tabel yang membutuhkan audit waktu, gunakan `created_at` dan `updated_at`. `deleted_at` hanya untuk soft delete yang memang diperlukan. Untuk kebutuhan audit bisnis, catat aktor, perubahan, dan alasan sesuai kebijakan data; jangan menganggap timestamp saja sudah merupakan audit log.

### 5.6 Migration dan transaksi

* Perubahan schema WAJIB melalui migration/versioned schema, bukan perubahan manual di production.
* Migration harus dapat diuji pada data representatif dan memiliki strategi rollback atau forward-fix.
* Migration destruktif (drop/rename kolom/tabel, penghapusan data) memerlukan review dan rencana pemulihan.
* Pisahkan perubahan schema besar menjadi langkah kompatibel: tambah kolom → dual read/write bila perlu → backfill → pindahkan pembacaan → hapus kolom lama setelah aman.
* Transaksi mengelompokkan operasi yang harus berhasil atau gagal bersama.
* Jangan menahan transaksi terlalu lama, melakukan HTTP call lambat saat transaksi terbuka, atau memproses file besar di dalam transaksi database.
* Perhatikan N+1 query, pagination, lock contention, dan query plan untuk endpoint bertrafik tinggi.

## 6. API standard

### 6.1 REST route

* Prefix API: `/v1` untuk API baru yang dikembangkan tim.
* Gunakan kata benda/resource, bukan kata kerja untuk route utama.
* Nama resource menggunakan plural lowercase: `/v1/users`, `/v1/roles`, `/v1/user-profiles`.
* Nested resource hanya jika hubungan hierarkinya jelas dan tidak terlalu dalam.
* Gunakan HTTP method sesuai semantik: `GET` membaca, `POST` membuat/action yang tidak idempotent, `PUT` mengganti resource, `PATCH` mengubah sebagian field, `DELETE` menghapus.
* Gunakan `PATCH` untuk partial update, misalnya satu atau beberapa kolom yang dikirim client.
* Hindari endpoint seperti `/getUsers`, `/createUser`, `/deleteUser`.

Contoh:

```http
GET    /v1/users
GET    /v1/users/{user_id}
POST   /v1/users
PATCH  /v1/users/{user_id}
DELETE /v1/users/{user_id}
```

Action khusus yang tidak cocok sebagai CRUD boleh menggunakan sub-resource atau action endpoint yang jelas, misalnya `POST /v1/orders/{order_id}/approve`.

### 6.2 HTTP status code

| Status | Penggunaan |
|----|----|
| `200 OK` | Request berhasil dan response memiliki body |
| `201 Created` | Resource baru berhasil dibuat; gunakan `Location` bila relevan |
| `202 Accepted` | Pekerjaan diterima untuk diproses asynchronous |
| `204 No Content` | Berhasil tanpa response body |
| `400 Bad Request` | Request tidak dapat diproses karena sintaks/parameter umum tidak valid |
| `401 Unauthorized` | Autentikasi tidak ada atau tidak valid |
| `403 Forbidden` | Identitas valid tetapi tidak memiliki izin |
| `404 Not Found` | Resource tidak ditemukan atau sengaja disamarkan sesuai kebijakan keamanan |
| `409 Conflict` | Konflik state, duplicate, atau optimistic concurrency |
| `422 Unprocessable Content` | Bentuk request valid tetapi gagal validasi semantik/business input |
| `429 Too Many Requests` | Rate limit tercapai |
| `500 Internal Server Error` | Kesalahan internal yang tidak diperkirakan |
| `502 Bad Gateway` | Gateway menerima respons tidak valid dari upstream |
| `503 Service Unavailable` | Layanan sementara tidak tersedia |
| `504 Gateway Timeout` | Upstream melewati batas waktu gateway |

Gunakan kode secara konsisten. Jangan selalu mengirim `200` untuk error atau `500` untuk kesalahan input client.

### 6.3 Response contract

Tentukan satu response envelope untuk satu API dan dokumentasikan pada OpenAPI. Contoh konseptual:

```json
{
  "success": true,
  "data": {
    "id": "user_123",
    "name": "Example User"
  },
  "meta": {
    "request_id": "req_abc123"
  }
}
```

Untuk error:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      {
        "field": "email",
        "code": "INVALID_FORMAT",
        "message": "Email format is invalid"
      }
    ]
  },
  "meta": {
    "request_id": "req_abc123"
  }
}
```

Contoh di atas menggunakan `snake_case` untuk ilustrasi. Nama field aktual mengikuti kontrak API yang disetujui: child Go/Python default `snake_case`, PHP/Node.js default `camelCase`. Jangan mengembalikan stack trace, SQL query, token, password, atau detail internal kepada client.

### 6.4 Request validation

Setiap endpoint WAJIB memvalidasi:

* Field wajib dan field opsional.
* Tipe data, panjang minimum/maksimum, format, enum, rentang angka, serta struktur nested.
* Identifier dan relasi yang dirujuk.
* Field yang boleh diubah oleh pengguna (allowlist); jangan melakukan mass assignment terhadap seluruh request body.
* Authorization terhadap resource yang sedang diakses, bukan hanya validitas format input.
* Ukuran payload, jumlah item dalam array, dan batas file upload.

Validasi payload ditempatkan pada request schema/DTO/validator di Presentation boundary. Validasi aturan bisnis/invariant tetap dijalankan di Domain/Application. Jangan mengandalkan validasi frontend.

### 6.5 Pagination, filtering, sorting

* Endpoint list harus memiliki limit maksimum yang ditetapkan.
* Gunakan pagination yang sesuai; cursor pagination lebih baik untuk dataset besar atau data yang terus berubah.
* Filter dan sort hanya menerima field yang diizinkan (allowlist). Jangan memasukkan nama kolom dari query client langsung ke SQL.
* Response list memiliki metadata pagination yang konsisten.

### 6.6 API documentation

* API baru WAJIB memiliki OpenAPI/Swagger atau dokumentasi kontrak setara.
* Dokumentasikan authentication, authorization, request, response, error code, pagination, rate limit, dan contoh.
* Setiap breaking change harus menggunakan versioning atau rencana deprecation yang disetujui.

## 7. Error handling

* Gunakan error type/code yang dapat dibedakan, bukan membandingkan seluruh message string.
* Tangani error pada boundary yang tepat. Controller/handler menerjemahkan application/domain error menjadi HTTP status.
* Tambahkan konteks pada error log tanpa membocorkan data sensitif.
* Jangan menelan error secara diam-diam. Jika error diabaikan memang disengaja, tambahkan alasan.
* Hindari `panic`, fatal exit, atau crash process untuk kesalahan bisnis yang dapat ditangani.
* Error response harus stabil untuk client; pesan internal boleh berbeda di log.
* Sertakan `request_id`/correlation ID agar request dapat ditelusuri di seluruh layanan.

## 8. Security standard

* Ikuti prinsip least privilege untuk database, service account, user, dan akses admin.
* Pisahkan authentication (siapa pengguna) dari authorization (apa yang boleh dilakukan).
* Terapkan authorization pada setiap akses resource yang sensitif.
* Gunakan HTTPS/TLS untuk komunikasi di luar trust boundary.
* Simpan password menggunakan password hashing yang sesuai; jangan pernah mengenkripsi password dengan reversible encryption untuk kebutuhan login.
* Jangan log credential, access token, refresh token, private key, data kartu, atau data pribadi berlebihan.
* Gunakan parameterized query/ORM yang aman; jangan menyusun SQL dari string input client.
* Terapkan rate limiting, payload limit, timeout, CORS allowlist, dan proteksi brute force sesuai risiko.
* Validasi upload: ukuran, content type aktual, extension, nama file, lokasi penyimpanan, dan hak akses.
* Periksa dependency vulnerability dan image/container vulnerability secara berkala.
* Untuk data pribadi, tentukan klasifikasi, retensi, masking, akses, dan audit trail.
* Jangan mengembalikan debug mode, stack trace, konfigurasi, atau detail infrastruktur ke production client.

## 9. Logging, metrics, dan tracing

* Gunakan structured logging (JSON untuk production bila memungkinkan).
* Level minimal: `debug`, `info`, `warn`, `error` dengan penggunaan yang konsisten.
* Setiap request log membawa `request_id`/trace ID, service name, environment, route, status code, latency, dan actor ID bila aman.
* Jangan menulis token/password atau payload rahasia secara penuh.
* Buat metrics untuk request count, latency, error rate, queue lag, database pool, cache, dan resource utilization.
* Gunakan distributed tracing untuk alur lintas service yang kompleks.
* Health endpoint dibedakan menjadi liveness dan readiness. Jangan membuat readiness selalu `200` ketika dependency wajib tidak siap.
* Log adalah alat diagnosis, bukan pengganti metrics atau audit log.

## 10. Resilience dan integrasi eksternal

* Semua outbound HTTP/database/queue operation yang berpotensi menunggu harus memiliki timeout.
* Retry hanya untuk kegagalan sementara dan operasi yang aman diulang (idempotent) atau dilindungi idempotency key.
* Terapkan exponential backoff dan jitter; batasi jumlah retry.
* Jangan retry error permanen seperti invalid input atau authorization failure.
* Gunakan circuit breaker/bulkhead bila kegagalan upstream dapat merambat.
* Untuk pekerjaan asynchronous, gunakan message acknowledgement, retry policy, dead-letter handling, dan idempotent consumer.
* Jangan mengirim email, memproses video, atau menjalankan tugas berat secara blocking di request lifecycle jika lebih tepat diproses worker.
* Sediakan graceful shutdown agar request aktif dan message yang sedang diproses dapat diselesaikan secara aman.

## 11. Testing dan quality gate

Minimal kategori test:

| Jenis | Tujuan |
|----|----|
| Unit | Menguji aturan domain dan use case secara terisolasi |
| Integration | Menguji repository, database, queue, cache, dan adapter dengan dependency nyata/test container |
| Contract | Memastikan API/event contract antar service tidak berubah tanpa disadari |
| End-to-end | Menguji alur penting dari entry point sampai hasil akhir |
| Performance/load | Menguji latency, throughput, concurrency, dan batas kapasitas pada endpoint penting |

Aturan:

* Test harus deterministik, dapat diulang, dan tidak bergantung pada urutan eksekusi.
* Gunakan test data/factory yang mudah dipahami; jangan menggunakan data production tanpa sanitasi dan izin.
* Uji skenario sukses, gagal, batas nilai, authorization, dan concurrency yang relevan.
* CI minimal menjalankan formatter, linter/static analysis, unit test, integration test yang ditentukan proyek, dan dependency/security scan.
* Target coverage ditentukan per proyek berdasarkan risiko; jangan mengejar angka coverage dengan assertion yang tidak menguji perilaku.
* Bug produksi yang diperbaiki sebaiknya ditambahkan regression test.

## 12. Git, code review, dan dependency

* Pull request harus memiliki tujuan, ringkasan perubahan, risiko, langkah test, dan bukti hasil test.
* Minimal satu reviewer yang memahami area perubahan; perubahan security, migration destruktif, atau arsitektur perlu reviewer yang relevan.
* Perubahan besar yang berdampak lintas tim memerlukan ADR.
* Jangan commit file hasil build, credential, local database dump, atau dependency cache.
* Gunakan lockfile dan review perubahan dependency.
* Hindari dependency yang tidak terpelihara atau tidak memiliki alasan yang jelas.
* Formatter dan linter dijalankan otomatis di local/CI.

## 13. Deployment dan operasi

* Build artifact/container harus reproducible dan dipromosikan antar environment tanpa rebuild dengan konfigurasi yang berbeda jika pipeline memungkinkan.
* Pisahkan konfigurasi dari image/artifact.
* Jalankan migration melalui langkah deployment yang terkontrol dan dapat diamati.
* Terapkan rolling/blue-green/canary sesuai kemampuan platform dan risiko perubahan.
* Sediakan rollback atau forward-fix plan sebelum rilis berisiko tinggi.
* Pastikan log, metrics, alert, health check, resource limit, dan autoscaling/replica strategy sesuai kebutuhan.
* Backup database dan object storage secara terjadwal; uji restore secara berkala. Backup yang belum pernah diuji restore belum dapat dianggap sebagai prosedur pemulihan yang tervalidasi.
* Sediakan runbook untuk incident, rollback, restore, rotasi secret, dan eskalasi.

## 14. Dokumentasi proyek

Setiap repository backend WAJIB memiliki minimal:

* `README.md`: ringkasan, prasyarat, cara menjalankan, konfigurasi, test, dan deployment.
* `.env.example`: daftar konfigurasi tanpa secret.
* Dokumentasi API/OpenAPI.
* Diagram arsitektur sederhana dan dependency eksternal.
* ADR untuk keputusan arsitektur yang berdampak panjang.
* Runbook operasional untuk service production.

Komentar kode menjelaskan alasan/konsekuensi yang tidak terlihat dari kode, bukan mengulang setiap baris.

## 15. Checklist sebelum merge/release

- [ ] Struktur folder mengikuti layered architecture dan dependency mengarah ke dalam.
- [ ] Nama file, function, variable, type, route, dan database object deskriptif.
- [ ] Request validation dan authorization sudah diterapkan.
- [ ] Error handling dan response contract konsisten.
- [ ] Query aman, transaksi tepat, dan migration sudah direview.
- [ ] Timeout, retry, dan idempotency dipertimbangkan untuk dependency eksternal.
- [ ] Tidak ada secret atau data sensitif di repository/log/response.
- [ ] Test relevan lulus dan regression test tersedia bila memperbaiki bug.
- [ ] OpenAPI/README/ADR diperbarui bila kontrak atau arsitektur berubah.
- [ ] Deployment, observability, backup, dan rollback plan siap.

## 16. Referensi resmi lintas bahasa

* [Go — Documentation](https://go.dev/doc/)
* [Go — Effective Go](https://go.dev/doc/effective_go)
* [Go — Organizing a Go module](https://go.dev/doc/modules/layout)
* [Python — PEP 8](https://peps.python.org/pep-0008/)
* [PHP — PHP Manual](https://www.php.net/manual/en/)
* [PHP — PSR-12 Coding Style](https://www.php-fig.org/psr/psr-12/)
* [Node.js — Learn](https://nodejs.org/learn)
* [Node.js — API Documentation](https://nodejs.org/api/)
* [PostgreSQL — Lexical Structure / Identifier Case](https://www.postgresql.org/docs/current/sql-syntax-lexical.html)
* [Laravel — Documentation](https://laravel.com/docs)
* [Backpack for Laravel 3.6 — Documentation](https://backpackforlaravel.com/docs/3.6)
* [FastAPI — Tutorial](https://fastapi.tiangolo.com/tutorial/)
* [Django — Documentation](https://docs.djangoproject.com/)
* [Frappe Framework — Documentation](https://docs.frappe.io/framework/user/en)
* [ERPNext — Documentation](https://docs.erpnext.com/)
* [Express.js — Guide](https://expressjs.com/en/guide/)
* [Strapi 5 — Documentation](https://docs.strapi.io/)

\

