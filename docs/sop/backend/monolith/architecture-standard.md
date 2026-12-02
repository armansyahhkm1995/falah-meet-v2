# Monolithic Architecture Standard


| Item | Keterangan |
|----|----|
| Status | Draft v1.0 — untuk direview Principal Engineer & Tech Lead |
| Tanggal analisis | 11 November 2026 |
| Berlaku untuk | Backend monolith: Badiklat (Laravel), AI Generative Question (FastAPI), Bahan Ajar Bela Negara (Strapi) |
| Di luar cakupan | Coding/naming convention, REST API, HTTP status code, logging, security, validation, testing, CI/CD, deployment, code quality umum (sudah diatur di Engineering Standard terpisah) |

Dokumen ini disusun dari pembacaan source code aktual ketiga repository. Setiap bagian memisahkan **Verified Findings** (fakta dari kode), **Architectural Assessment** (penilaian), **Recommendations** (usulan standar), dan **Open Decisions** (belum bisa diputuskan karena informasi belum lengkap).


---

## Daftar Isi


 1. [Executive Summary](#1-executive-summary)
 2. [Background and Objectives](#2-background-and-objectives)
 3. [Architecture Reference Overview](#3-architecture-reference-overview)
 4. [Existing Architecture Assessment](#4-existing-architecture-assessment)
 5. [Architecture Comparison](#5-architecture-comparison)
 6. [Architecture Evaluation](#6-architecture-evaluation)
 7. [Recommended Monolithic Architecture](#7-recommended-monolithic-architecture)
 8. [Standard Project Directory Structure](#8-standard-project-directory-structure)
 9. [Layer and Component Responsibilities](#9-layer-and-component-responsibilities)
10. [Dependency and Communication Rules](#10-dependency-and-communication-rules)
11. [Modular Organization Guidelines](#11-modular-organization-guidelines)
12. [Cross-Application Architecture Standard](#12-cross-application-architecture-standard)
13. [Application-Specific Architecture Considerations](#13-application-specific-architecture-considerations)
14. [Architecture Improvement Recommendations](#14-architecture-improvement-recommendations)
15. [Architecture Decision Records](#15-architecture-decision-records)
16. [Conclusion](#16-conclusion)
17. [Lampiran: Open Decisions & Bukti Pemeriksaan](#17-lampiran-open-decisions--bukti-pemeriksaan)


---

## 1. Executive Summary

**Temuan utama.** Ketiga aplikasi adalah monolith yang mengikuti struktur bawaan framework masing-masing, dan ketiganya sudah punya alur yang sama: *entry point (route/controller) → lapisan logika (use case / service) → akses data (ORM, entity service, graph DB, atau API sistem lain)*. Dua dari tiga aplikasi sudah memakai konsep **use case** secara eksplisit: Badiklat punya `app/UseCases`, Bahan Ajar punya `src/api/<modul>/usecases`. AI Generative Question memakai kelas service dengan method `run()` yang perannya sama.

**Keputusan standar.** Organisasi menetapkan **Pragmatic Layered Monolith dengan Use Case Layer**:

* **Tiga peran wajib**: Entry (route/controller/endpoint), Use Case (proses bisnis), Data Access & Integration (ORM/entity service/graph/klien HTTP).
* **Domain layer terpisah, repository pattern, dan DDD penuh tidak diwajibkan.** Semuanya kondisional, dipakai hanya bila ada kebutuhan nyata. Contohnya repository HTTP di Badiklat yang memang membungkus API aplikasi SISFO lain.
* **Struktur direktori tetap mengikuti framework**, tidak diseragamkan. Yang diseragamkan adalah *peran komponen* dan *arah dependency*.

**Masalah yang paling perlu diperbaiki** (semuanya inkremental, tanpa refactor besar):

| # | Masalah | Aplikasi |
|----|----|----|
| 1 | Proses bisnis masih ditulis di controller/endpoint (pembuatan akun, rebuild graph, query knex mentah) | Semua |
| 2 | Dua gaya implementasi hidup berdampingan: controller *legacy* yang memanggil DB langsung vs controller baru lewat use case | Bahan Ajar (`report.js`, `question-note-base.js`) |
| 3 | Integrasi eksternal (RabbitMQ, HTTP Last Activity, LLM) dibuat langsung di observer/helper/service tanpa titik integrasi yang jelas | Badiklat, Bahan Ajar, AI GenQ |
| 4 | Lapisan logika bergantung ke lapisan HTTP (service melempar `HTTPException`; local package bergantung ke `App\`) | AI GenQ, Badiklat |
| 5 | Kode mati/duplikat di dalam source tree (`single/`, `utils/file_utils.py`, `EmailBrodcastService`, 13 salinan `CheckSerialKey`) | AI GenQ, Badiklat |

**Dampak bagi management:** tidak ada migrasi framework, tidak ada perubahan ke microservices, dan tidak ada restrukturisasi direktori besar. Perbaikan dilakukan setiap kali modul terkait disentuh (*boy-scout rule*), ditambah beberapa perbaikan kecil prioritas tinggi (§14).


---

## 2. Background and Objectives

### 2.1 Latar Belakang

Organisasi memiliki tiga backend monolith yang dikembangkan oleh tim dan pada waktu yang berbeda. Belum ada dokumen yang menjelaskan bagaimana struktur kode, layer, modul, dan dependency seharusnya diatur. Akibatnya setiap aplikasi, bahkan setiap modul di dalam satu aplikasi, punya gaya sendiri.

### 2.2 Tujuan


1. Mengidentifikasi pola arsitektur aktual tiap aplikasi.
2. Menemukan kesamaan dan perbedaan yang punya alasan teknis.
3. Menetapkan satu standar bersama dengan **perubahan seminimal mungkin**.
4. Menetapkan batas tanggung jawab layer dan aturan dependency.
5. Memberi acuan struktur project yang langsung bisa dipakai engineer.

### 2.3 Prinsip Penyusunan

* Kode aktual lebih diutamakan daripada template arsitektur generik.
* Pola yang sudah konsisten dan bekerja baik dipertahankan.
* Perubahan diusulkan hanya bila ada masalah nyata, dan setiap usulan menjawab: *masalah apa, kondisi sekarang, mengapa diperbaiki, manfaat, dan apakah aman diterapkan*.


---

## 3. Architecture Reference Overview

### 3.1 Repository yang Diperiksa

|    | Service 1 | Service 2 | Service 3 |
|----|----|----|----|
| Nama | Badiklat (SSO/Portal & admin akses lintas aplikasi SISFO) | AI Generative Question (RAG pembuat soal) | Bahan Ajar Bela Negara (CMS & API bahan ajar) |
| Repository | `sisfo-remake/pusbahasa/badiklat` | `2025/belanegara/ai-generative-question` | `2025/belanegara/bahan-ajar-bela-negara` |
| Branch / commit | `master` / `9955275` (5 Okt 2026) | `neo4j_version` / `46a048c` (2 Mar 2026) | `staging` / `e43cded` (11 Feb 2026) |
| Bahasa & framework | PHP 8.0.2, Laravel 9, Backpack CRUD 5 + Pro 1.2.1, Livewire 2 | Python 3.11, FastAPI 0.115.0, Pydantic 2.10.0, LangChain 0.2, Ollama | Node 18 (Docker `node:18.20.5`), Strapi 4.14.0, Joi, Lodash, Moment |
| Penyimpanan data | RDBMS via Eloquent (lokal) + **API aplikasi SISFO lain** via HTTP | **Neo4j** (graph + vector index), filesystem `uploads/` | PostgreSQL/RDBMS via Strapi Entity Service + knex, AWS S3 |
| Integrasi lain | RabbitMQ (php-amqplib), Redis, Keycloak (Socialite), WebSocket, Prometheus | Ollama LLM & embedding | Last Activity service (axios), S3, wkhtmltopdf |
| Ukuran kode aplikasi | 113 file di `app/` (+ `packages/src`) | ±1.000 baris di `app/` (+ 1.236 baris prototipe di `single/`) | 156 file di `backend/src/` |

Akses: ketiga repository berhasil di-clone dan diperiksa langsung (clone `--depth 1` pada branch yang ditentukan).

### 3.2 Karakter Masing-masing Aplikasi

```mermaid
flowchart LR subgraph S1["Service 1 — Badiklat (Laravel)"] A1[Backpack Admin & Livewire] --> A2[Controller] A2 --> A3[UseCases] A3 --> A4[Repository HTTP] A2 --> A5[Eloquent Model]
    end A4 -->|HTTP| X1[(Aplikasi SISFO lain:\nsiswa, akademik, alumni, cbt, pengajaran)] A5 --> DB1[(RDBMS)] A5 -. Observer .-> MQ[(RabbitMQ)]

    subgraph S2["Service 2 — AI GenQ (FastAPI)"] B1[api/endpoints] --> B2[services] B2 --> B3[core/dependencies]
    end B3 --> N4J[(Neo4j englishdb / indonesiandb)] B2 --> LLM[(Ollama LLM)] B1 --> FS[(uploads/)]

    subgraph S3["Service 3 — Bahan Ajar (Strapi)"] C1[routes] --> C2[controllers] C2 --> C3[usecases] C3 --> C4[strapi.entityService] C2 --> C5[serialize]
    end C4 --> DB3[(PostgreSQL)] C3 --> S3B[(S3)] C2 -. helper .-> LA[(Last Activity API)]
```


---

## 4. Existing Architecture Assessment

### 4.1 Service 1 — Badiklat (Laravel + Backpack)

#### Verified Findings

**Struktur utama** (layout bawaan Laravel, dikelompokkan per tipe teknis):

```text
app/
├── Backpack/                 # ekstensi Backpack: RepositoryAdapter, DataTemplator, Traits (PopupOperation, RealtimeTrait, InlineComplete)
│   └── Traits/UseCases/      # ConvertAccountUseCases.php — trait yang mendaftarkan route + memanggil use case
├── Console/                  # Commands + generated/<13 sub-aplikasi>/CheckSerialKey.php
├── Enums/ Events/ Exceptions/ Helper/ Jobs/ Observers/ Prometheus/ Rules/
├── Http/
│   ├── Controllers/Admin/    # *CrudController (Backpack) — 8 controller
│   ├── Controllers/Api/      # UserContoller, NewsController, Internal/UserInternalController
│   ├── Livewire/             # komponen UI (ShowCalendar, SHowNotification, ...)
│   ├── Middleware/ Requests/ Resources/
├── Models/                   # Eloquent: User, Role, Article, Category, Attribute, AcademicCalender
├── Repository/               # BaseRepository + Access/Role/Diklat/Profile/Alumni/Notification Repository
├── Services/                 # InterRoleService (cek peran user login)
└── UseCases/                 # AccsessService, ConvertAccountService, EmailBrodcastService
packages/src/                 # local package CreativeCard\DataCard (DataCardConnector extends CrudController)
routes/ api.php, web.php, backpack/custom.php
```

**Repository = klien HTTP ke aplikasi SISFO lain, bukan akses database.** `app/Repository/BaseRepository.php` membangun `Http::baseUrl($this->config['internal'])` berdasarkan pasangan `(instansi, app)` dari `config/services.php` → `sisfo_app` (baris 45 dst.):

```php
// app/Repository/BaseRepository.php
static function load($instansi, $app) { return new static($instansi, $app); }

function __construct(protected $instansi, protected $app) {
    $app = config("services.sisfo_app.{$this->instansi}.app.{$this->app}");
    $this->config = !is_null($app) ? $app : config("services.sisfo_app.default.{$this->app}");
    ...
}
protected function httpFactory() {
    return Http::baseUrl($this->config['internal'])->withoutVerifying()->connectTimeout(100);
}
```

Turunannya (`AccessRepository`, `RoleRepository`, `ProfileRepository`, `DiklatRepository`, `AlumniRepository`, `NotificationRepository`) mewakili resource remote (`api/v1/access`, `api/v1/role`, `api/profil`, ...). `IRepository` adalah interface kosong dan tidak dipakai sebagai kontrak.

**Use case ada, tetapi tersebar di tiga tempat:**

| Lokasi | Isi | Pemanggil |
|----|----|----|
| `app/UseCases/AccsessService.php` | Orkestrasi "broadcast akun": iterasi semua aplikasi di `sisfo_app.{instansi}.app`, cari role per aplikasi (cache), lalu `AccessRepository::createOrUpdate` | `Api/UserContoller` → `Jobs/ProcessBrodcastAccount` |
| `app/UseCases/ConvertAccountService.php` | Konversi siswa → alumni: ambil profil (`ProfileRepository`), kirim ke `AlumniRepository`, ubah status diklat | `Backpack/Traits/UseCases/ConvertAccountUseCases`, `Jobs/ProcessChangeDiklat` |
| `app/UseCases/EmailBrodcastService.php` | Kelas kosong tanpa namespace | Tidak dipakai |
| `app/Services/InterRoleService.php` | Helper statis cek peran `backpack_user()` | `UsersCrudController` |
| `app/Backpack/Traits/UseCases/ConvertAccountUseCases.php` | Trait controller: mendaftarkan route dan memanggil `ConvertAccountService` | `AccountConvertionCrudController` |

**Controller menggabungkan data lokal dan remote.** `AccessCrudController::repositoryList()` mengambil `User` lokal (Eloquent, `whereJsonContains('instansi', ...)`) lalu memanggil `AccessRepository::getAll()` dan menggabungkan keduanya. `AccessCrudController::store()` membuat `User` lalu memanggil `accessRepository->createOrUpdate()` langsung.

**Proses bisnis di API controller.** `app/Http/Controllers/Api/UserContoller.php` (`upsert`, `store`, `generate`) memuat validasi, pemetaan role ke `pre_role`, hashing password (`HashHelper::hashJavaFormat`), `User::create`, dan dispatch `ProcessBrodcastAccount`. Logika `store` dan `upsert` hampir identik.

**Dependency dibuat manual.** Repository dan use case dibuat dengan `new` atau `::load()` di controller (`setup()`), job, Livewire, dan use case. `AppServiceProvider::register()` kosong, tidak ada binding container.

**Infrastruktur di dalam observer model.** `app/Models/User.php:34` → `static::observe(new UserObserver())`. `UserObserver::publishQueue()` membuka `AMQPStreamConnection` langsung dengan `env('MQ_HOST')` dan seterusnya, men-declare exchange/queue, lalu publish secara sinkron di setiap `created/updated/deleted`. Padahal `vladimir-yuldashev/laravel-queue-rabbitmq` sudah ada di `composer.json`.

**Tenant/instansi ditulis langsung.** `"bela_negara"` di-*hardcode* di `ConvertAccountUseCases::convertAccountById`, `AccountConvertionCrudController::setup`, dan `Jobs/ProcessChangeDiklat::handle`.

**Arah dependency package terbalik.** `packages/src/DataCardConnector.php` (namespace `CreativeCard\DataCard`) melakukan `use App\Backpack\RepositoryAdapter;`, sehingga package lokal bergantung pada kode aplikasi.

#### Architectural Assessment

* **Pola aktual:** *Framework-native layered* (Laravel + Backpack) dengan dua sumber data: Eloquent lokal dan repository HTTP remote. Use case layer sudah dirintis tetapi belum konsisten.
* **Yang baik:** `BaseRepository` adalah abstraksi yang **bernilai nyata**. Ia menyembunyikan resolusi URL per instansi/aplikasi dan membuat controller tidak perlu tahu endpoint aplikasi lain. `AccsessService` dan `ConvertAccountService` adalah contoh use case yang benar: satu proses bisnis, memanggil beberapa repository, dan bisa dijalankan dari controller maupun job.
* **Masalah aktual:** proses bisnis di `UserContoller` dan `AccessCrudController::store`, observer yang mengurus koneksi broker, use case tersebar di tiga direktori, dan package yang bergantung ke `App\`.

### 4.2 Service 2 — AI Generative Question (FastAPI)

#### Verified Findings

```text
app/                         # di-run sebagai root (Dockerfile WORKDIR /app, import "from core.config ...")
├── main.py                  # FastAPI(), CORS, mount /uploads, include_router ×5
├── api/endpoints/           # query.py, upload.py, delete.py, files.py, health.py
├── core/
│   ├── config.py            # env: OLLAMA_*, NEO4J_*, UPLOAD_DIR
│   └── dependencies.py      # factory: get_graph(), get_graph_upload(lang), get_vector_retriever(), get_vector_retriever_en()
├── models/schemas.py        # Pydantic request/response (QueryRequest, EssayRequest, UploadResponse, ...)
├── services/
│   ├── essay_services.py    # class EssayService(language).run(query)
│   ├── mcq_services.py      # class MCQService(language).run(query)
│   ├── pdf_processing.py    # load_pdf(), store_documents_for_file() → LLMGraphTransformer → Neo4j
│   ├── neo4j_operations.py  # flush_db(), delete_data_from_neo4j(), ...
│   └── test.py              # skrip uji koneksi Ollama
└── utils/                   # helpers.py, mcq_json.py, file_utils.py, profanity_words.py
single/                      # prototipe monolitik lama (main.py, neo_api.py, neo_mcq.py — 1.236 baris)
backup/  venv/ (860 file ter-commit)  requirements.txt (root, versi berbeda dari app/requirements.txt)
```

**Endpoint tipis untuk query.** `api/endpoints/query.py`:

```python
@router.post("/query-essay")
def generate_essay(request: EssayRequest): service = EssayService(request.language)
    return service.run(request.query)
```

**Endpoint tebal untuk upload/delete.** `api/endpoints/upload.py::process_pdf_background` dan `api/endpoints/delete.py::_rebuild_graph_for_language_background` memuat orkestrasi lengkap: rename file `.tmp`, `load_pdf`, `get_graph_upload`, `store_documents_for_file`, `flush_db`, lalu rebuild seluruh folder bahasa. `utils/file_utils.py::recompile_folder_synchronously` berisi logika serupa dan tidak di-import di mana pun.

**Service bergantung ke HTTP dan membangun dependency sendiri.** `EssayService.__init__` membuat `ChatOllama(...)`, prompt, dan `get_vector_retriever*()` (koneksi Neo4j + embedding) di **setiap request**. Service melempar `fastapi.HTTPException` (`essay_services.py:153,179,262`; juga `utils/mcq_json.py`).

**Duplikasi.** `EssayService` dan `MCQService` memiliki struktur yang hampir sama (topic relevance check, daftar kata kasar ±60 kata yang ditulis ulang di masing-masing `run()`, pembentukan chain). `get_vector_retriever()` dan `get_vector_retriever_en()` hanya berbeda nama database.

**Partisi data per bahasa.** `core/dependencies.py` memetakan `language` ke database Neo4j `englishdb`/`indonesiandb` dan folder `uploads/english|indonesian`.

**DI framework belum dipakai.** `query.py` meng-import `get_graph`, `get_vector_retriever` tetapi tidak memakainya. Tidak ada `Depends(...)` untuk dependency.

#### Architectural Assessment

* **Pola aktual:** *Layered by technical type* yang ringan (endpoint → service → dependency factory). Untuk aplikasi sekecil ini (±1.000 baris), pola ini **sudah tepat** dan tidak perlu modul fitur.
* **Yang baik:** pemisahan `core/config.py` dan `core/dependencies.py` sudah menjadi titik infrastruktur yang jelas. Pola `Service(language).run(query)` adalah use case yang mudah dipahami.
* **Masalah aktual:** orkestrasi ingest/rebuild berada di endpoint, service bergantung ke `HTTPException`, terdapat duplikasi antar-service, dan ada kode mati/prototipe di dalam repository (`single/`, `services/test.py`, `utils/file_utils.py`, `utils/profanity_words.py` yang mencetak saat di-import).
* **Potensi risiko:** pembuatan retriever/LLM per request (latensi dan jumlah koneksi). Delete satu file memicu `flush_db` + re-ingest seluruh dokumen bahasa tersebut (biaya LLM besar bila dokumen bertambah).

### 4.3 Service 3 — Bahan Ajar Bela Negara (Strapi v4)

#### Verified Findings

```text
backend/src/
├── api/<modul>/                       # 13 modul: answer, answer-sheet, asset, dashboard, flag, history,
│   ├── content-types/<x>/schema.json  #   last-activity, last-seens, log, module, report, user-detail,
│   ├── controllers/                   #   overwrite-user-permissions
│   ├── routes/
│   ├── services/                      # semuanya createCoreService(...) default — tidak ada logika kustom
│   ├── usecases/index.js + <aksi>.js  # use case per aksi, di-bind ke strapi
│   └── serialize/                     # pembentuk response per modul
├── extensions/users-permissions/      # override plugin: controller/, routes/, usecases/{user,role,permission}
├── helpers/                           # last-activity.js (axios), role-hierarchy.js, s3.js
├── resources/                         # transformer lintas modul (report-resource, flag-resource, ...)
├── middlewares/ExposeHeader.js
└── index.js                           # register/bootstrap kosong
backend/database/                      # knex seeds, factories, excel — terpisah dari runtime Strapi
```

**Pola use case yang konsisten.** Setiap `usecases/index.js` mengikat fungsi ke instance `strapi`:

```js
// src/api/module/usecases/index.js module.exports = (strapi) => ({
  findAll: findAll.bind(null, strapi),
  findOne: findOne.bind(null, strapi),
  update:  update.bind(null, strapi),
  deleted: deleted.bind(null, strapi),
  updateAssets: uploadAssets.bind(null, strapi),
});

// src/api/module/controllers/module.js
const useCases = require("../usecases/index")(strapi);
...
const result = await useCases.findAll(serviceName, option, findModule, {
  filters: { $and: [{ module_parent: null }, searchModule ? { title: { $containsi: searchModule } } : {}] },
  populate: { content: true },
});
```

**Dua generasi controller hidup berdampingan.**

| Gaya | File | Akses data |
|----|----|----|
| Baru (controller → usecases → entityService) | `module/controllers/*`, `report/controllers/report-app.js`, `report-base.js`, `history`, `last-seens`, `dashboard`, `extensions/users-permissions/controller/*` | Lewat use case |
| Legacy (controller → entityService/knex langsung) | `report/controllers/report.js` (965 baris, 22 akses `entityService`/`strapi.db.connection`), `flag/controllers/question-note-base.js` (579 baris, 12 akses), `asset/controllers/asset.js` | Langsung dari controller, termasuk query knex mentah (`report.js:104` dst.) |

Kedua gaya dipakai untuk resource yang sama. Contohnya route report: `routes/custom.js` (`/v1/base/reports` → `report.find`, legacy) dan `routes/report-app.js` (`/v2/app/reports` → `report-app.create`, baru).

**Use case generik vs use case bisnis.** Sebagian use case hanya membungkus CRUD generik dengan parameter `serviceName` (`module/usecases/findAll.js`), sehingga aturan bisnis seperti `type: "Non Asset"` dan `module_parent: null` ditulis di controller. Use case lain sudah berisi aturan domain (`dashboard/usecases/count-module.js`, `report/usecases/generate.js`, `history/usecases/upsert-one.js`).

**Pemisahan audiens dalam satu modul.** Modul `module` dan `report` memecah controller per konsumen: `*-base` / `content.js` untuk admin (`/v1/base/...`) dan `*-app` untuk aplikasi klien (`/v1/app/...`).

**Interaksi antar-modul.** Use case mengakses content-type modul lain langsung via `strapi.entityService` (misalnya `report` → `answer-sheet`, `asset`, `history`, `log`; `dashboard` → `module`, `flag`, `answer-sheet`). Ada satu pola eksplisit untuk pemanggilan lintas modul: `extensions/users-permissions/usecases/user/create-one.js` me-*require* `api/user-detail/usecases/internal/upsert-by-user-id.js`.

**Integrasi eksternal di helper.** `helpers/last-activity.js` mengirim `axios.post(process.env.Last_Activity, ...)` dan dipanggil dari controller setelah update/delete. `axios` tidak dideklarasikan di `package.json` (hanya tersedia transitif di `yarn.lock`). Selain itu juga ada modul internal `api/last-activity`.

#### Architectural Assessment

* **Pola aktual:** *Modular monolith berbasis modul Strapi* dengan use case layer. Ini yang **paling matang** di antara ketiganya.
* **Yang baik:** modul per domain (`api/<modul>`), use case per aksi (satu file satu aksi), `serialize/` untuk bentuk response, folder `internal/` untuk use case yang hanya dipanggil modul lain, dan pemisahan audiens base/app.
* **Masalah aktual:** controller legacy yang besar dengan knex mentah, aturan bisnis yang masih berada di controller pada use case generik, dua tempat transformer (`resources/` vs `serialize/`) tanpa aturan, dan integrasi Last Activity dari controller.
* **Tidak perlu repository pattern.** `strapi.entityService` sudah merupakan abstraksi data, dan menambah repository di atasnya hanya menambah lapisan tanpa manfaat.


---

## 5. Architecture Comparison

| Architecture Aspect | Service 1 — Badiklat | Service 2 — AI GenQ | Service 3 — Bahan Ajar | Analysis |
|----|----|----|----|----|
| **Architecture Pattern** | Layered, framework-native (Laravel/Backpack), use case parsial | Layered by type, ringan | Modular monolith (modul Strapi) + use case | Ketiganya *layered framework-native*. Use case adalah benang merahnya. |
| **Project Structure** | Per tipe teknis (`Http/`, `Models/`, `Repository/`, `UseCases/`) | Per tipe teknis (`api/`, `core/`, `services/`, `models/`, `utils/`) | Per modul (`api/<modul>/{controllers,routes,usecases,...}`) | Struktur mengikuti framework. **Dipertahankan**: memaksa satu bentuk berarti melawan konvensi framework. |
| **Layer Organization** | Controller → (UseCase) → Repository HTTP / Eloquent | Endpoint → Service → core/dependencies | Route → Controller → Usecase → entityService | Tiga peran yang sama dengan nama berbeda. **Distandarkan sebagai peran**, bukan nama folder. |
| **Controller Responsibility** | Tebal: setup Backpack + logika bisnis + merge data | Query: tipis; upload/delete: tebal | Baru: parsing query + panggil use case; legacy: tebal | Inkonsisten di semua aplikasi. **Distandarkan**: controller tidak boleh berisi proses bisnis multi-langkah. |
| **Service Responsibility** | `UseCases/*Service` = use case; `Services/` = helper otorisasi | `*Service.run()` = use case + pembangunan dependency + HTTP error | `services/` default Strapi (tidak dipakai); logika di `usecases/` | Istilah "service" punya arti berbeda di tiap aplikasi. **Distandarkan** lewat peran "Use Case"; folder lama tetap dipakai. |
| **Repository Pattern** | Ada, sebagai **gateway HTTP** ke aplikasi SISFO lain | Tidak ada; fungsi Neo4j di `services/neo4j_operations.py` | Tidak ada; `entityService` dipakai langsung | Repository hanya bernilai di S1 karena sumber datanya remote dan multi-instansi. **Kondisional.** |
| **Domain Organization** | Model Eloquent + konstanta di repository (`STATUS_ALUMNI`) | Pydantic model output (`MCQ`, `Essay`) di dalam file service | Content-type schema.json + aturan di use case | Tidak ada domain layer terpisah, dan kompleksitas domain belum membutuhkannya. **Tidak dipaksakan.** |
| **Infrastructure Organization** | `config/services.php` + BaseRepository; MQ di Observer; Redis via Cache facade | `core/config.py`, `core/dependencies.py` | `config/`, `helpers/s3.js`, `helpers/last-activity.js` | S2 paling rapi (titik tunggal). S1 & S3: integrasi tersebar. **Distandarkan**: satu tempat per integrasi. |
| **Dependency Management** | Manual `new` / `::load()`; container tidak dipakai | Manual call factory; `Depends` tidak dipakai | Factory `usecases/index.js(strapi)` + global `strapi` | S3 paling konsisten. **Distandarkan**: dependency dibuat di satu titik (provider/factory), bukan di controller. |
| **Module Boundaries** | Tidak ada modul; batas berdasarkan instansi/app di config | Tidak ada modul (aplikasi kecil) | Modul jelas; akses lintas modul via entityService + `usecases/internal` | Batas modul hanya relevan di S3 (dan S1 bila tumbuh). |
| **Shared Components** | `Helper/`, `Backpack/Traits`, `packages/src` (local package) | `utils/` | `helpers/`, `resources/`, `middlewares/` | Semua punya tempat shared, tetapi aturan isinya belum ada. **Distandarkan** (§11.4). |
| **Database Access Pattern** | Eloquent di controller/Livewire/use case + HTTP repository | LangChain `Neo4jGraph`/`Neo4jVector` | `strapi.entityService` (utama), knex mentah (legacy & laporan) | Akses data mengikuti ORM bawaan framework. **Dipertahankan**; aturannya adalah *siapa* yang boleh memanggil. |

### 5.1 Penjelasan Perbedaan Utama

| Perbedaan | Mengapa terjadi (sejauh dapat diketahui) | Kelebihan | Kekurangan | Dibutuhkan karakter aplikasi? | Keputusan |
|----|----|----|----|----|----|
| **Struktur per tipe (S1, S2) vs per modul (S3)** | Mengikuti scaffolding framework: Laravel & FastAPI default per tipe, Strapi default per `api/<modul>` | Familiar bagi engineer framework tersebut; dokumentasi resmi relevan | Per tipe: file satu fitur tersebar di banyak folder | Ya. Strapi mewajibkan `api/<modul>`. S1 dominan Backpack CRUD yang konvensinya per tipe. S2 terlalu kecil untuk dimodulkan. | **Pertahankan** |
| **Repository HTTP (S1) vs entityService langsung (S3)** | S1 adalah hub akses yang mengelola akun & peran di banyak aplikasi SISFO per instansi | Menyembunyikan URL/instansi; controller tidak tahu topologi | Error ditelan (`getResourceCollection` mengembalikan `collect([])` saat gagal) | Ya, S1 memang bergantung pada sistem lain | **Pertahankan** di S1; **jangan tambahkan** di S3 |
| **Use case: kelas (S1, S2) vs fungsi per file (S3)** | Gaya bahasa: PHP/Python berbasis kelas, Node berbasis modul fungsi | Keduanya mudah diuji dan dipanggil dari banyak entry point | — | Gaya bahasa, bukan arsitektur | **Pertahankan** bentuknya; standarkan perannya |
| **Partisi per bahasa (S2) vs per instansi (S1)** | Kebutuhan domain: dokumen EN/ID dipisah; S1 multi-instansi | Isolasi data | Duplikasi factory (`get_vector_retriever` ×2) | Ya | **Pertahankan**; rapikan factory menjadi berparameter |
| **Audiens base/app per controller (S3)** | Satu modul melayani admin CMS dan aplikasi klien (Unity/app) | Kontrak per konsumen terpisah tanpa memecah modul | Route ganda bila tidak disiplin | Ya | **Pertahankan** & jadikan pola rekomendasi bila konsumen > 1 |


---

## 6. Architecture Evaluation

Skala: ✅ baik · ⚠️ sebagian/inkonsisten · ❌ bermasalah

| Kriteria | S1 Badiklat | S2 AI GenQ | S3 Bahan Ajar | Catatan bukti |
|----|----|----|----|----|
| Separation of Concerns | ⚠️ | ⚠️ | ⚠️ | S1: `UserContoller::upsert`; S2: `delete.py` rebuild; S3: `report.js` knex |
| Single Responsibility | ⚠️ | ⚠️ | ✅ (baru) / ❌ (legacy) | S3 use case satu-file-satu-aksi; `report.js` 13 aksi + PDF + knex |
| Dependency Direction | ❌ | ⚠️ | ✅ | S1: `packages/src` → `App\`; S2: service → `HTTPException`, `utils` → `services` |
| Modularity | ⚠️ | ✅ (sesuai ukuran) | ✅ | S3 per modul; S1 tanpa modul |
| Encapsulation | ✅ (repository remote) | ⚠️ | ⚠️ | S3: modul membaca content-type modul lain langsung |
| Maintainability | ⚠️ | ⚠️ | ⚠️ | Kode mati & duplikasi (S1 `generated/` ×13, S2 `single/`, S3 dua generasi controller) |
| Reusability | ✅ use case dipakai controller & job | ⚠️ duplikasi Essay/MCQ | ✅ `usecases/internal` | — |
| Coupling & Cohesion | ⚠️ observer ↔ RabbitMQ | ⚠️ service ↔ LLM client | ⚠️ controller ↔ Last Activity | Integrasi menempel di komponen yang bukan tempatnya |
| Testability | ⚠️ `new` di dalam kelas | ❌ dependency dibuat di `__init__` | ✅ use case menerima `strapi` | Diukur dari kemudahan mengganti dependency, bukan dari jumlah test |
| Business Logic Isolation | ⚠️ | ⚠️ | ⚠️ | Lihat §6.2 |

### 6.1 Pola yang Berjalan Baik dan Dipertahankan

| Pola | Lokasi | Alasan dipertahankan |
|----|----|----|
| Use case sebagai satu proses bisnis yang bisa dipanggil dari controller **dan** job | S1 `UseCases/AccsessService` ← `Jobs/ProcessBrodcastAccount` | Memisahkan "apa yang dilakukan" dari "siapa yang memicu" |
| Repository sebagai gateway sistem eksternal berparameter tenant | S1 `Repository/BaseRepository::load($instansi, $app)` | Menyembunyikan topologi multi-instansi |
| Factory dependency terpusat | S2 `core/dependencies.py`, S3 `usecases/index.js(strapi)` | Titik tunggal untuk membuat koneksi |
| Modul per domain dengan sub-folder peran | S3 `api/<modul>/{controllers,routes,usecases,serialize}` | Kohesi tinggi, mudah dinavigasi |
| `usecases/internal/` untuk API antar-modul | S3 `api/user-detail/usecases/internal/upsert-by-user-id.js` | Kontrak lintas modul yang eksplisit |
| Controller per audiens dalam satu modul | S3 `report-app.js` / `report-base.js` | Kontrak per konsumen terpisah |
| `serialize/` untuk bentuk response | S3 `api/module/serialize/*` | Menjaga use case tetap bebas format HTTP |
| Konfigurasi tenant/aplikasi di config, bukan di kode | S1 `config/services.php` → `sisfo_app` | Menambah instansi tidak mengubah kode |

### 6.2 Masalah Aktual (Verified)

| ID | Masalah | Bukti | Jenis |
|----|----|----|----|
| F-01 | Proses pembuatan akun (hash password, pemetaan role, create, broadcast) ada di controller dan diduplikasi di `store`, `upsert`, `generate` | S1 `Http/Controllers/Api/UserContoller.php`, `Admin/AccessCrudController::store` | Penempatan business logic, duplikasi |
| F-02 | Observer model membuka koneksi RabbitMQ sinkron memakai `env()` langsung | S1 `Observers/UserObserver::publishQueue` | Tight coupling infrastruktur |
| F-03 | Use case tersebar di `UseCases/`, `Services/`, `Backpack/Traits/UseCases/`; `EmailBrodcastService` kosong tanpa namespace | S1 | Inkonsistensi organisasi |
| F-04 | Local package bergantung pada `App\Backpack\RepositoryAdapter` | S1 `packages/src/DataCardConnector.php` | Arah dependency terbalik |
| F-05 | Instansi `"bela_negara"` di-hardcode di trait, controller, job | S1 `ConvertAccountUseCases`, `AccountConvertionCrudController`, `ProcessChangeDiklat` | Konfigurasi bocor ke kode |
| F-06 | Repository menelan error remote (mengembalikan koleksi kosong), sehingga use case tidak bisa membedakan "tidak ada data" dan "sistem lain gagal" | S1 `BaseRepository::getResourceCollection` | Kontrak repository tidak jujur |
| F-07 | Orkestrasi ingest & rebuild graph berada di endpoint; versi duplikat yang tidak terpakai ada di `utils/file_utils.py` | S2 `api/endpoints/upload.py`, `delete.py`, `utils/file_utils.py` | Penempatan business logic, duplikasi |
| F-08 | Service melempar `HTTPException` dan membangun LLM/retriever sendiri per request | S2 `services/essay_services.py`, `mcq_services.py`, `utils/mcq_json.py` | Dependency direction, testability |
| F-09 | Duplikasi besar Essay vs MCQ (filter kata, topic check, chain) | S2 `services/*_services.py` | Duplikasi tanggung jawab |
| F-10 | Prototipe & artefak di repo: `single/`, `backup/`, `venv/`, `services/test.py`, dua `requirements.txt` berbeda versi | S2 | Architectural debt (kebingungan sumber kebenaran) |
| F-11 | Controller legacy memanggil `entityService`/knex langsung, berdampingan dengan versi use case | S3 `report/controllers/report.js`, `flag/controllers/question-note-base.js`, `asset/controllers/asset.js` | Inkonsistensi, SRP |
| F-12 | Aturan domain (`type: "Non Asset"`, `module_parent: null`) disusun di controller lalu dioper ke use case generik | S3 `module/controllers/module.js`, `sub-module.js` | Business logic di presentation |
| F-13 | Integrasi Last Activity (HTTP) dipanggil dari controller lewat helper; dependency `axios` tidak dideklarasikan | S3 `helpers/last-activity.js`, `package.json` | Coupling, dependency implisit |
| F-14 | Dua tempat transformer tanpa aturan: `src/resources/` (saat ini hanya dipakai modul `report`) dan `api/*/serialize/` | S3 | Inkonsistensi shared component |

### 6.3 Potensi Risiko (Belum Terbukti Bermasalah)

| ID | Risiko | Kondisi pemicu |
|----|----|----|
| R-01 | Delete satu PDF memicu flush & re-ingest seluruh dokumen bahasa (S2) | Jumlah dokumen bertambah → biaya LLM & waktu rebuild naik linier |
| R-02 | Koneksi Neo4j + embedding dibuat per request (S2) | Beban concurrent naik |
| R-03 | Akses lintas modul via `entityService` ke content-type modul lain (S3) | Perubahan schema satu modul diam-diam merusak modul lain |
| R-04 | Publish MQ sinkron di observer (S1) | Broker lambat/mati → simpan user ikut gagal/lambat |
| R-05 | 13 salinan `Console/generated/*/CheckSerialKey.php` di `app/` (S1) | Perubahan logika lisensi harus diulang 13 kali |


---

## 7. Recommended Monolithic Architecture

### 7.1 Keputusan: Pragmatic Layered Monolith dengan Use Case Layer

**Mengapa pola ini:**


1. **Berasal dari kondisi aktual.** Ketiga aplikasi sudah punya alur entry → logika → data. Dua di antaranya sudah menamai lapisan tengahnya "usecases".
2. **Tidak memerlukan restrukturisasi.** Standar menetapkan *peran*, bukan nama folder, sehingga setiap aplikasi cukup memetakan folder yang sudah ada.
3. **Mudah dipahami.** Satu pertanyaan cukup untuk menentukan lokasi kode: *apakah ini menerima request, menjalankan proses bisnis, atau berbicara dengan sistem penyimpanan/eksternal?*
4. **Bisa tumbuh.** Domain layer dan repository bisa ditambahkan secara lokal ketika kebutuhan nyata muncul (§7.3), tanpa mengubah aturan dasar.

**Pola yang ditolak:**

| Alternatif | Alasan ditolak |
|----|----|
| Clean/Hexagonal Architecture penuh (entities, ports, adapters di setiap modul) | Kompleksitas domain ketiga aplikasi didominasi CRUD + orkestrasi. Port/adapter menambah file tanpa masalah nyata yang diselesaikan. |
| DDD penuh (aggregate, value object, domain event) | Tidak ditemukan invarian domain kompleks yang membutuhkannya. |
| Repository pattern di semua aplikasi | Di S3 dan sebagian S1 (Eloquent), ORM sudah menjadi abstraksi data. |
| Satu struktur direktori identik untuk semua | Bertentangan dengan konvensi Laravel/Strapi/FastAPI dan memaksa refactor besar. |
| Microservices | Di luar batasan; tidak ada kebutuhan skalabilitas independen yang terbukti. |

### 7.2 Model Lapisan

```mermaid
flowchart TB subgraph P["① Entry Layer (Presentation)"] R[Routes] --> M[Middleware / Policy] M --> C["Controller / Endpoint / Livewire / Job handler"] C --> SER["Serializer / Resource / Response Schema"]
    end
    subgraph A["② Use Case Layer (Application)"] UC["Use Case\n(satu proses bisnis)"] DR["Domain Rules — kondisional\n(fungsi/kelas murni)"] UC --> DR end
    subgraph I["③ Data Access & Integration Layer (Infrastructure)"] ORM["ORM / Entity Service\n(Eloquent, strapi.entityService)"] REPO["Repository / Gateway — kondisional\n(HTTP ke sistem lain, Neo4j)"] INT["Integration Client\n(MQ, LLM, S3, Last Activity)"]
    end SH["Shared Components\n(helpers, utils, config, base classes)"] C -->|memanggil| UC
    UC -->|memakai| ORM
    UC -->|memakai| REPO
    UC -->|memakai| INT
    C -. boleh .-> ORM
    P -.-> SH
    A -.-> SH
    I -.-> SH
```

> Garis putus-putus `Controller → ORM`: **diizinkan hanya untuk operasi baca/CRUD tunggal tanpa aturan bisnis** (lihat aturan D-03 di §10). Ini mengakomodasi Backpack CRUD dan core controller Strapi tanpa memaksa use case kosong.

### 7.3 Kapan Komponen Kondisional Diaktifkan

| Komponen | Aktifkan bila | Contoh existing |
|----|----|----|
| **Repository / Gateway** | Sumber data bukan ORM bawaan (API sistem lain, graph DB, file) **atau** satu sumber data diakses oleh ≥2 use case dengan logika akses yang sama | S1 `Repository/*` (HTTP SISFO) — sudah tepat |
| **Domain Rules** (kelas/fungsi murni tanpa I/O) | Aturan bisnis yang sama dipakai ≥2 use case, **atau** aturan cukup rumit untuk diuji terpisah | S3 `helpers/role-hierarchy.js` adalah kandidat (dipakai use case user) |
| **Job / Background task** | Proses > beberapa detik atau memanggil banyak sistem eksternal | S1 `Jobs/ProcessBrodcastAccount`, S2 `BackgroundTasks` |
| **Serializer terpisah** | Bentuk response berbeda dari bentuk data, atau ada >1 audiens | S3 `serialize/`, S1 `Http/Resources` |


---

## 8. Standard Project Directory Structure

Standar ini **tidak memperkenalkan direktori baru** kecuali yang disebut "kondisional" dan memiliki alasan. Setiap tree di bawah menunjukkan struktur existing yang direkomendasikan.

### 8.1 Pemetaan Peran → Direktori

| Peran | Laravel (S1) | FastAPI (S2) | Strapi (S3) | Wajib? |
|----|----|----|----|----|
| Routes | `routes/*.php`, `routes/backpack/custom.php` | `api/endpoints/*.py` (`APIRouter`) | `api/<m>/routes/*.js` | Wajib |
| Controller / Endpoint | `app/Http/Controllers/{Admin,Api}` , `app/Http/Livewire` | `api/endpoints/*.py` | `api/<m>/controllers/*.js` | Wajib |
| Request schema / DTO | `app/Http/Requests` | `models/schemas.py` | (Joi di use case/controller) | Wajib bila ada input |
| Serializer / Resource | `app/Http/Resources` | `models/schemas.py` (response model) | `api/<m>/serialize/` | Kondisional |
| Use Case | `app/UseCases` | `services/` | `api/<m>/usecases/` | **Wajib** untuk proses bisnis |
| Domain Rules | (di use case; ekstrak ke `app/UseCases/<Fitur>/` bila perlu) | (di service) | `helpers/` (murni) | Kondisional |
| Model / Schema data | `app/Models` | (Neo4j schemaless) | `api/<m>/content-types/` | Wajib bila ada DB |
| Repository / Gateway | `app/Repository` | `services/neo4j_operations.py` → *graph gateway* | — (tidak dipakai) | Kondisional |
| Integration Client | `app/Jobs`, (`app/Repository` untuk HTTP) | `core/dependencies.py` | `helpers/s3.js`, `helpers/last-activity.js` | Kondisional |
| Background Job | `app/Jobs` | `BackgroundTasks` → fungsi di `services/` | (belum ada) | Kondisional |
| Config | `config/` | `core/config.py` | `config/` | Wajib |
| Shared | `app/Helper`, `app/Backpack`, `packages/` | `utils/` | `helpers/`, `resources/`, `middlewares/` | Wajib (minimal) |

### 8.2 Service 1 — Badiklat (Laravel)

```text
app/
├── Http/
│   ├── Controllers/
│   │   ├── Admin/                    # Backpack CrudController: konfigurasi panel + delegasi ke UseCase
│   │   └── Api/                      # API controller: validasi request → UseCase → Resource
│   ├── Livewire/                     # komponen UI; baca data boleh via Model, aksi tulis via UseCase
│   ├── Middleware/
│   ├── Requests/                     # FormRequest
│   └── Resources/                    # bentuk response API
├── UseCases/                         # ★ SATU-SATUNYA tempat proses bisnis
│   ├── AccsessService.php            #   (existing) broadcast akses lintas aplikasi
│   ├── ConvertAccountService.php     #   (existing) konversi siswa → alumni
│   └── CreateAccountService.php      #   (baru, dari F-01) pembuatan akun + broadcast
├── Repository/                       # gateway HTTP ke aplikasi SISFO (per instansi/app)
├── Models/                           # Eloquent + relasi + scope; tanpa I/O eksternal
├── Observers/                        # hanya dispatch Job/Event, tidak membuka koneksi
├── Jobs/                             # pemicu async untuk UseCase & integrasi (MQ publish)
├── Events/ Enums/ Rules/ Helper/
├── Backpack/                         # ekstensi Backpack (trait operasi, adapter)
│   └── Traits/                       # trait operasi CRUD; memanggil UseCase, tidak berisi logika
└── Services/ → digabung ke UseCases/ atau Helper/ (lihat §14 IMP-03)
packages/src/                         # local package — TIDAK boleh `use App\...`
config/services.php                   # sisfo_app: daftar instansi & aplikasi (sumber kebenaran tenant)
```

| Wajib | Kondisional |
|----|----|
| `Http/Controllers`, `Http/Requests`, `UseCases`, `Models`, `config` | `Repository` (karena integrasi SISFO — aktif), `Jobs`, `Observers`, `Livewire`, `packages` |

### 8.3 Service 2 — AI Generative Question (FastAPI)

```text
app/
├── main.py                       # komposisi aplikasi: middleware, mount, include_router
├── api/endpoints/                # HTTP: parsing request, Depends, mapping error → HTTP, jadwalkan BackgroundTasks
│   ├── query.py  upload.py  delete.py  files.py  health.py
├── core/
│   ├── config.py                 # env & konstanta
│   └── dependencies.py           # ★ factory koneksi: graph(language), retriever(language), llm()
├── models/
│   └── schemas.py                # DTO request/response API
├── services/                     # ★ use case: tanpa import fastapi
│   ├── essay_services.py         #   EssayService.run()
│   ├── mcq_services.py           #   MCQService.run()
│   ├── question_guard.py         #   (baru, dari F-09) filter kata & topic relevance bersama
│   ├── document_ingestion.py     #   (baru, dari F-07) ingest file & rebuild graph per bahasa
│   ├── pdf_processing.py         #   loader & transformasi PDF → graph
│   └── neo4j_operations.py       #   graph gateway (query Cypher)
└── utils/                        # fungsi murni tanpa import services/
    ├── helpers.py  mcq_json.py
```

Dihapus dari repository (setelah dikonfirmasi, lihat Open Decisions): `single/`, `backup/`, `venv/`, `services/test.py`, `utils/file_utils.py`, `utils/profanity_words.py`, salah satu `requirements.txt`.

| Wajib | Kondisional |
|----|----|
| `api/endpoints`, `core/config.py`, `core/dependencies.py`, `models/schemas.py`, `services/` | `utils/`, background task |

### 8.4 Service 3 — Bahan Ajar Bela Negara (Strapi)

```text
backend/src/
├── api/<modul>/
│   ├── content-types/<x>/schema.json   # model data (milik modul ini)
│   ├── routes/                         # <audiens>.js: base (admin) / app (klien) / custom
│   ├── controllers/                    # <audiens>.js: baca ctx → use case → serialize → ctx.body
│   ├── usecases/
│   │   ├── index.js                    # factory: (strapi) => { aksi: fn.bind(null, strapi) }
│   │   ├── <aksi>.js                   # satu proses bisnis per file
│   │   └── internal/                   # use case yang boleh dipanggil modul lain
│   ├── serialize/                      # bentuk response khusus modul
│   └── services/                       # createCoreService default (biarkan, jangan diisi logika)
├── extensions/users-permissions/       # pola sama: controller/ routes/ usecases/
├── helpers/                            # integrasi teknis & fungsi murni lintas modul (s3, last-activity, role-hierarchy)
├── resources/                          # transformer lintas modul (dipakai ≥2 modul)
├── middlewares/
└── index.js
backend/database/                       # seed & factory (knex) — bukan runtime
```

| Wajib | Kondisional |
|----|----|
| `routes`, `controllers`, `usecases/index.js`, `content-types` (bila modul punya data) | `serialize/`, `usecases/internal/`, controller per audiens, `resources/` |

**Contoh file dan penempatan:**

| Kebutuhan | Letakkan di | Bukan di |
|----|----|----|
| Hitung statistik dashboard | `api/dashboard/usecases/count-module.js` ✅ (existing) | controller |
| Query laporan per tahun (knex) | `api/report/usecases/find-all-year.js` | `api/report/controllers/report.js` (kondisi sekarang) |
| Filter "modul = Non Asset tanpa parent" | `api/module/usecases/find-modules.js` | `api/module/controllers/module.js` (kondisi sekarang) |
| Upload ke S3 | `helpers/s3.js` (dipanggil use case) | controller |
| Buat user-detail saat user dibuat | `api/user-detail/usecases/internal/upsert-by-user-id.js` ✅ (existing) | memanggil `entityService` user-detail dari modul user |


---

## 9. Layer and Component Responsibilities

### 9.1 Presentation / Entry Layer

| Komponen | Tanggung jawab | Tidak boleh | Status |
|----|----|----|----|
| Routes | Memetakan path & method ke handler; memasang middleware/policy | Berisi logika (S1 `routes/api.php` closure `/role` yang melempar `Error`) | Wajib |
| Middleware | Cross-cutting: auth, header, tenant context | Memanggil use case bisnis | Wajib bila ada |
| Controller / Endpoint | Membaca input, memanggil **satu** use case (atau ORM untuk CRUD sederhana), memilih serializer, mengembalikan response, memetakan error aplikasi ke HTTP | Proses multi-langkah, memanggil >1 sistem eksternal, membangun koneksi, query SQL mentah | Wajib |
| Backpack CrudController (S1) | Konfigurasi kolom/field/operasi panel | Logika `store/update` yang menyentuh sistem lain → delegasikan ke UseCase | Wajib di S1 |
| Livewire (S1) | State UI & event | Aksi tulis multi-langkah | Kondisional |
| Serializer / Resource | Mengubah hasil use case ke bentuk response | Query DB | Kondisional |

### 9.2 Application Layer (Use Case)

| Komponen | Tanggung jawab | Tidak boleh | Status |
|----|----|----|----|
| Use Case | Satu proses bisnis: menegakkan aturan, mengorkestrasi data access & integrasi, menentukan transaksi | Bergantung pada objek HTTP (`Request`, `ctx`, `HTTPException`); format response | **Wajib** untuk proses bisnis |
| DTO / Input schema | Struktur data masuk/keluar use case | — | Kondisional (Pydantic/FormRequest sudah cukup) |
| Background job | Memicu use case secara async | Berisi logika selain memanggil use case | Kondisional |

**Kapan wajib membuat use case** (minimal satu terpenuhi):


1. Mengubah data di lebih dari satu entitas/content-type.
2. Memanggil sistem eksternal (API lain, MQ, LLM, S3).
3. Mengandung aturan bisnis (status, hierarki, filter domain).
4. Dipanggil dari lebih dari satu entry point (controller + job, base + app).

Bila tidak ada yang terpenuhi (misalnya `GET` daftar artikel), controller boleh memanggil ORM langsung.

### 9.3 Domain Layer (Kondisional)

| Komponen | Kapan | Bentuk |
|----|----|----|
| Domain rules | Aturan dipakai ≥2 use case | Fungsi/kelas murni tanpa I/O (contoh: `helpers/role-hierarchy.js`) |
| Konstanta status domain | Dipakai lintas use case | `app/Enums` (S1); konstanta di modul (S3) |
| Entity / Value Object | **Tidak diwajibkan**. Model ORM & content-type sudah berperan sebagai entitas. | — |
| Repository contract (interface) | Hanya bila ada >1 implementasi nyata | `IRepository` kosong di S1 tidak memenuhi syarat → hapus atau isi kontrak |

### 9.4 Infrastructure Layer

| Komponen | Tanggung jawab | Lokasi standar |
|----|----|----|
| ORM / Entity Service | Akses DB utama | Eloquent `Models/`, `strapi.entityService` |
| Query builder mentah (knex/SQL) | Query laporan/agregasi yang tidak bisa dengan ORM | **Hanya di use case** (S3) atau repository |
| Repository / Gateway | Membungkus sumber data non-ORM | S1 `Repository/`, S2 `services/neo4j_operations.py` |
| Integration client | MQ, LLM, S3, HTTP pihak lain | S1 `Jobs/` + `config`, S2 `core/dependencies.py`, S3 `helpers/` |
| Cache | Cache hasil gateway | Di repository/use case (S1 `RoleRepository`, `AccsessService` — sudah) |
| File storage | Upload/download | S2 `core/config.py` (path) + service; S3 `helpers/s3.js` |

### 9.5 Contoh Alur Request sampai Database

**S1 — Membuat akun via API dan broadcast akses (target setelah IMP-01):**

```mermaid
sequenceDiagram
    participant Client participant R as routes/api.php participant C as Api/UserContoller participant UC as UseCases/CreateAccountService participant M as Models/User (Eloquent)
    participant J as Jobs/ProcessBrodcastAccount participant A as UseCases/AccsessService participant RR as Repository/RoleRepository participant AR as Repository/AccessRepository participant S as Aplikasi SISFO

    Client->>R: POST /akun/upsert
    R->>C: upsert(UserStoreApiRequest) C->>UC: handle(validated data) UC->>M: User::create(...) UC->>J: dispatch(instansi, userId, roles) UC-->>C: user
    C-->>Client: UserResource
    J->>A: initiateBrodcast(roles)
    loop setiap aplikasi di sisfo_app.{instansi} A->>RR: getAll(role) (cache) RR->>S: GET api/v1/role
        A->>AR: createOrUpdate(ssoId, roles) AR->>S: PUT api/v1/access/{ssoId}
    end
```

**S2 — Generate soal esai:**

```mermaid
sequenceDiagram
    participant Client participant E as api/endpoints/query.py participant S as services/EssayService participant G as services/question_guard participant D as core/dependencies participant N as Neo4j (indonesiandb/englishdb)
    participant L as Ollama

    Client->>E: POST /api/query-essay
    E->>D: Depends(get_retriever(language)), Depends(get_llm()) E->>S: EssayService(retriever, llm).run(query) S->>G: check_profanity / check_topic
    S->>N: retriever.get_relevant_documents
    S->>L: chain.invoke
    S-->>E: Essay result / raise QuestionRejected
    E-->>Client: 200 JSON / mapping QuestionRejected → 400
```

**S3 — Daftar modul (base):**

```mermaid
sequenceDiagram
    participant Client participant R as module/routes/module-base.js participant C as module/controllers/module.js participant U as module/usecases/find-modules.js participant ES as strapi.entityService participant SZ as module/serialize/module/findPaginate.js participant DB as PostgreSQL

    Client->>R: GET /v1/base/module?search[module]=...
    R->>C: find(ctx) C->>U: findModules({ search, sort, page, pageSize }) U->>ES: findPage("api::module.module", { filters: Non Asset & parent null }) ES->>DB: SELECT ...
    U-->>C: page result
    C->>SZ: serialize(result) C-->>Client: { results, pagination }
```


---

## 10. Dependency and Communication Rules

### 10.1 Arah Dependency

```mermaid
flowchart LR
    E[Entry Layer] --> U[Use Case Layer] U --> I[Data Access & Integration] E -. CRUD sederhana .-> I
    E --> SH[Shared] U --> SH
    I --> SH
    U -. "✗ dilarang" .-> E
    I -. "✗ dilarang" .-> U
    SH -. "✗ dilarang" .-> U
```

### 10.2 Aturan

| ID | Aturan | Pelanggaran existing |
|----|----|----|
| D-01 | Dependency hanya mengarah ke bawah: Entry → Use Case → Data Access/Integration. | — |
| D-02 | Use case **tidak** meng-import objek framework HTTP (`Illuminate\Http\Request`, `ctx`, `fastapi.HTTPException`, `JSONResponse`). Use case melempar error aplikasi, lalu entry layer memetakannya ke HTTP. | S2 `essay_services.py`, `mcq_services.py`, `utils/mcq_json.py` |
| D-03 | Controller boleh memanggil ORM langsung **hanya** untuk CRUD/baca tunggal tanpa aturan bisnis. Selain itu wajib lewat use case. | S1 `UserContoller`, S3 `report.js`, `question-note-base.js` |
| D-04 | Query SQL/knex/Cypher mentah hanya boleh di use case atau repository/gateway, tidak di controller. | S3 `report.js:104`, `:128`, `:201` |
| D-05 | Koneksi ke sistem eksternal (MQ, HTTP, LLM, DB sekunder) dibuat di satu titik factory/provider per aplikasi, bukan di model, observer, atau controller. | S1 `UserObserver`; S2 `EssayService.__init__` |
| D-06 | Shared component (`utils/`, `helpers/`, `Helper/`, `packages/`) tidak boleh bergantung pada use case atau modul bisnis. | S2 `utils/file_utils.py` → `services`; S1 `packages/src` → `App\Backpack` |
| D-07 | Use case boleh memanggil use case lain **di modul yang sama** secara langsung. Lintas modul hanya lewat `usecases/internal/` (S3) atau use case publik yang jelas (S1). | — (S3 sudah benar di `user-detail`) |
| D-08 | Nilai tenant/instansi/bahasa berasal dari request atau config, tidak di-hardcode di use case/controller. | S1 `"bela_negara"` ×3 |
| D-09 | Repository/gateway harus memberi tahu kegagalan sistem eksternal kepada pemanggil (exception atau result eksplisit), tidak diubah diam-diam menjadi data kosong. | S1 `BaseRepository::getResourceCollection` |

### 10.3 Pembuatan Dependency per Framework

| Framework | Mekanisme standar | Sudah ada | Penyesuaian |
|----|----|----|----|
| Laravel | Factory statis `Repository::load($instansi, $app)` dipanggil **di dalam use case**; use case di-resolve lewat container (constructor injection) atau dibuat di controller dengan parameter tenant | `::load()` ✅ | Pindahkan `new XRepository(...)` dari controller/Livewire ke use case secara bertahap |
| FastAPI | `Depends()` ke fungsi di `core/dependencies.py`; objek berat (LLM, retriever) di-cache per bahasa (`functools.lru_cache`) | factory ✅, `Depends` ❌ | Service menerima retriever/llm lewat constructor |
| Strapi | `usecases/index.js` → `(strapi) => ({ ... bind })` | ✅ | Pertahankan; controller legacy dimigrasikan ke pola ini |


---

## 11. Modular Organization Guidelines

### 11.1 Klasifikasi Komponen

| Jenis | Definisi | S1 | S2 | S3 |
|----|----|----|----|----|
| **Application Module** | Titik masuk/aplikasi pembungkus: bootstrap, routing utama, panel | `routes/`, `Providers/`, Backpack panel | `main.py` | `src/index.js`, `config/`, `admin/` |
| **Business Domain Module** | Kumpulan fitur satu domain bisnis dengan data & aturan sendiri | Akun & Akses, Konversi Alumni, Kalender Akademik, Artikel (implisit, per tipe folder) | Generasi Soal (essay, mcq), Dokumen Pengetahuan (upload/delete) | `api/module`, `api/report`, `api/flag`, `api/asset`, ... |
| **Shared Technical Component** | Utilitas murni lintas domain | `Helper/HashHelper`, `Backpack/Traits`, `packages/src` | `utils/` | `helpers/role-hierarchy`, `resources/`, `middlewares/` |
| **Infrastructure Component** | Penghubung ke sistem luar | `Repository/`, `Observers` (MQ), `Prometheus/` | `core/dependencies.py`, `neo4j_operations.py` | `helpers/s3.js`, `helpers/last-activity.js`, `config/database.js` |

### 11.2 Kapan Sebuah Modul Dibentuk

Bentuk Business Domain Module baru **hanya** bila:


1. Memiliki data sendiri (tabel/content-type/node label) **dan**
2. Memiliki minimal satu aturan bisnis atau proses yang tidak dimiliki modul lain **dan**
3. Bisa dijelaskan dengan satu kalimat tanpa kata "dan".

Bila tidak terpenuhi, gabungkan ke modul yang sudah ada sebagai controller/use case tambahan. Contoh existing yang benar: `module`, `sub-module`, dan `content` adalah satu modul `api/module` dengan tiga controller karena ketiganya memakai content-type yang sama (`module` dengan `module_parent` dan `type`).

### 11.3 Organisasi File dalam Modul

* **Strapi (S3):** mengikuti §8.4. Satu file use case per aksi. Nama file use case mengikuti aksi bisnis, bukan aksi CRUD generik, bila ada aturan domain.
* **Laravel (S1):** tidak dimodulkan per folder. Satu domain diwakili oleh *satu use case class atau lebih* di `app/UseCases/` dan dapat dikelompokkan dengan sub-folder (`app/UseCases/Account/`) **bila** jumlah use case satu domain ≥3.
* **FastAPI (S2):** satu file service per kemampuan (essay, mcq, ingestion).

### 11.4 Shared Functionality

| Masuk ke shared bila | Tetap di modul bila |
|----|----|
| Dipakai ≥2 modul **dan** tidak tahu aturan bisnis modul mana pun | Hanya dipakai satu modul |
| Fungsi murni atau klien teknis (S3 upload, hash password) | Mengandung filter/status domain |

Aturan khusus S3: `src/resources/` hanya untuk transformer yang dipakai ≥2 modul, dan `api/<m>/serialize/` untuk transformer satu modul. Kondisi saat ini: `resources/report-resource.js` (beserta `flag-resource.js` yang dipanggilnya) hanya dipakai modul `report` (`report/usecases/{create,generate}.js` dan `report/serialize/*`), sehingga secara aturan termasuk transformer modul. Pindahkan ke `report/serialize/` ketika disentuh, kecuali modul lain akan memakainya.

### 11.5 Mencegah Ketergantungan Silang

```mermaid
flowchart LR subgraph user["users-permissions (extension)"] UU[usecases/user/create-one]
    end
    subgraph ud["api/user-detail"] UDI[usecases/internal/upsert-by-user-id] UDC[(content-type user-detail)]
    end
    subgraph rep["api/report"] RU[usecases/*]
    end
    subgraph as["api/answer-sheet"] ASC[(content-type answer-sheet)]
    end UU -->|✅ lewat internal use case| UDI --> UDC
    RU -->|⚠️ langsung ke content-type modul lain| ASC
```


1. **Tulis lintas modul** wajib lewat `usecases/internal/` milik modul pemilik data (S3) atau use case publik pemilik data (S1).
2. **Baca lintas modul** via `entityService` dengan `populate` relasi diizinkan, karena relasi Strapi memang dideklarasikan di schema. Baca yang memuat filter/aturan milik modul lain sebaiknya lewat `internal/`.
3. Tidak boleh ada `require` ke `controllers/` modul lain.
4. Dependency melingkar antar-modul (A → B → A) tidak diizinkan. Bila muncul, ekstrak bagian yang sama ke modul pemilik data.


---

## 12. Cross-Application Architecture Standard

| Architecture Component | Classification | Service 1 | Service 2 | Service 3 | Recommendation |
|----|----|----|----|----|----|
| Monolith tunggal per aplikasi | **A. Common** | ✅ | ✅ | ✅ | Pertahankan |
| Struktur direktori bawaan framework | **A. Common** | ✅ | ✅ | ✅ | Pertahankan; jangan diseragamkan |
| Tiga peran: Entry → Use Case → Data/Integration | **A. Common** | ⚠️ | ⚠️ | ⚠️ | Wajib; perbaiki pelanggaran bertahap |
| Use Case Layer untuk proses bisnis | **A. Common** | `app/UseCases` | `services/` | `api/<m>/usecases` | Wajib; satu lokasi per aplikasi |
| Use case bebas objek HTTP | **A. Common** | ✅ | ❌ | ✅ | Wajib (D-02) |
| Factory/provider dependency terpusat | **A. Common** | ⚠️ `::load` | ✅ `core/dependencies` | ✅ `usecases/index` | Wajib (D-05) |
| Config sebagai sumber tenant/partisi | **A. Common** | ✅ `sisfo_app` | ✅ `language` | n/a | Wajib (D-08) |
| Arah dependency shared → tidak ke bisnis | **A. Common** | ❌ | ❌ | ✅ | Wajib (D-06) |
| Gateway HTTP multi-instansi | **B. App-Specific** | ✅ | — | — | Pertahankan khusus S1 |
| Backpack CRUD controller | **B. App-Specific** | ✅ | — | — | Pertahankan; delegasi aksi tulis ke use case |
| Livewire UI | **B. App-Specific** | ✅ | — | — | Pertahankan |
| RAG pipeline (LangChain + Neo4j + Ollama) | **B. App-Specific** | — | ✅ | — | Pertahankan; LLM/retriever lewat `core/dependencies` |
| Partisi DB per bahasa | **B. App-Specific** | — | ✅ | — | Pertahankan |
| Modul Strapi `api/<m>` + extensions | **B. App-Specific** | — | — | ✅ | Pertahankan |
| Controller per audiens (base/app) | **B. App-Specific** | — | — | ✅ | Pertahankan; dipakai bila konsumen > 1 |
| Repository / Gateway | **C. Conditional** | aktif | aktif (Neo4j) | tidak | Hanya untuk sumber non-ORM (§7.3) |
| Domain rules terpisah | **C. Conditional** | belum | belum | parsial (`role-hierarchy`) | Bila aturan dipakai ≥2 use case |
| Background job | **C. Conditional** | `Jobs/` | `BackgroundTasks` | — | Bila proses lama/eksternal |
| Serializer/Resource terpisah | **C. Conditional** | `Http/Resources` | `schemas.py` | `serialize/` | Bila bentuk response ≠ data |
| `usecases/internal/` lintas modul | **C. Conditional** | n/a | n/a | ✅ | Wajib bila modul menulis data modul lain |
| Message broker publish | **C. Conditional** | ✅ (Observer) | — | — | Lewat Job, bukan Observer langsung |
| Query mentah (knex/SQL) | **C. Conditional** | — | Cypher | knex | Hanya di use case/gateway (D-04) |


---

## 13. Application-Specific Architecture Considerations

### 13.1 Service 1 — Badiklat

* **Karakter:** hub akun & akses untuk banyak aplikasi SISFO lintas instansi (`bahasa`, `bela_negara`, `tekfunghan`, ...). Sebagian besar "data" yang dikelola sebenarnya tinggal di aplikasi lain.
* **Dipertahankan:** `Repository/` sebagai gateway, `config/services.php → sisfo_app` sebagai registry aplikasi, Backpack sebagai admin panel, job untuk broadcast.
* **Penyesuaian:** UseCase menjadi satu-satunya tempat aksi tulis yang menyentuh lebih dari `User` lokal. Observer hanya dispatch job. Package lokal tidak bergantung ke `App\`.
* **Tidak direkomendasikan:** memecah `app/` menjadi `Modules/` per domain. Biayanya besar karena Backpack, route, dan namespace, sementara manfaatnya kecil pada 113 file.

### 13.2 Service 2 — AI Generative Question

* **Karakter:** layanan RAG kecil. Biaya utama ada di LLM & ingest, bukan di kompleksitas domain.
* **Dipertahankan:** struktur `api/ core/ models/ services/ utils/`, pemisahan DB per bahasa, background task untuk ingest.
* **Penyesuaian:** pindahkan orkestrasi ingest/rebuild ke `services/`, service tidak meng-import FastAPI, objek LLM/retriever di-inject dan di-cache, serta hapus prototipe & artefak.
* **Tidak direkomendasikan:** menambah repository/domain layer. `neo4j_operations.py` + LangChain sudah cukup sebagai gateway.

### 13.3 Service 3 — Bahan Ajar Bela Negara

* **Karakter:** CMS bahan ajar dengan hierarki modul → sub-modul → konten (satu content-type `module` self-referencing), penilaian (`answer-sheet`, `flag`), dan laporan PDF.
* **Dipertahankan:** seluruh pola modul Strapi + `usecases/` + `serialize/` + `internal/`, controller per audiens.
* **Penyesuaian:** migrasi bertahap controller legacy (`report.js`, `question-note-base.js`, `asset.js`) ke use case, pindahkan aturan filter domain dari controller ke use case, dan panggil integrasi Last Activity dari use case.
* **Tidak direkomendasikan:** mengisi `services/` dengan logika (akan menciptakan dua tempat logika), atau menambah repository di atas `entityService`.


---

## 14. Architecture Improvement Recommendations

Prioritas: **P1** = kerjakan dalam sprint terdekat (kecil, risiko tinggi bila dibiarkan) · **P2** = saat modul terkait disentuh · **P3** = opsional

| ID | Prioritas | App | Masalah | Kondisi saat ini | Mengapa diperbaiki | Perubahan | Manfaat | Aman tanpa ganggu karakter app? |
|----|----|----|----|----|----|----|----|----|
| IMP-01 | P1 | S1 | F-01 | `UserContoller::upsert/store/generate` & `AccessCrudController::store` membuat user + broadcast sendiri-sendiri | Logika pembuatan akun ada di 4 tempat; perubahan aturan (hash, pre_role) mudah tidak sinkron | Ekstrak `app/UseCases/CreateAccountService` (create user + map pre_role + dispatch broadcast); controller memanggilnya | Satu sumber kebenaran pembuatan akun | Ya. Perilaku tetap, hanya lokasi kode yang pindah |
| IMP-02 | P1 | S1 | F-02, R-04 | Observer membuka koneksi AMQP sinkron dengan `env()` | Simpan user tergantung ketersediaan broker; `env()` di luar `config/` tidak terbaca saat config di-cache | Observer → `dispatch(new PublishUserEvent($type, $user))` di `app/Jobs`; nilai MQ dibaca dari `config/` | Simpan user tidak ikut gagal; publish bisa di-retry | Ya. Memakai `Jobs/` yang sudah ada |
| IMP-03 | P2 | S1 | F-03 | Use case di `UseCases/`, `Services/`, `Backpack/Traits/UseCases/` | Engineer tidak tahu harus menaruh logika di mana | `UseCases/` = proses bisnis; `InterRoleService` (helper otorisasi statis) → `Helper/`; trait di `Backpack/Traits/` hanya mendaftarkan operasi & memanggil use case; hapus `EmailBrodcastService` | Satu lokasi use case | Ya |
| IMP-04 | P2 | S1 | F-04 | `packages/src` meng-import `App\Backpack\RepositoryAdapter` | Package tidak bisa dipakai/diuji terpisah; arah dependency terbalik | Pindahkan `RepositoryAdapter` ke dalam `packages/src` **atau** pindahkan `DataCardConnector` ke `app/Backpack` | Batas package jelas | Ya |
| IMP-05 | P2 | S1 | F-05 | `"bela_negara"` di-hardcode | Konversi alumni tidak bisa dipakai instansi lain tanpa ubah kode | Instansi menjadi parameter route/config (`config('badiklat.alumni_instansi')`) | Konsisten dengan `sisfo_app` | Ya, default tetap `bela_negara` |
| IMP-06 | P2 | S1 | F-06 | Gagal remote → koleksi kosong | Use case/UI menganggap "tidak ada data" padahal sistem lain gagal | `BaseRepository` melempar exception khusus (misalnya `RemoteServiceException`) saat gagal; controller memutuskan tampilan | Kegagalan terlihat | Perlu uji per pemanggil. Terapkan per repository |
| IMP-07 | P1 | S2 | F-07 | Ingest & rebuild di `upload.py`/`delete.py`; duplikat di `utils/file_utils.py` | Endpoint sulit dibaca; dua versi logika rebuild | Pindahkan ke `services/document_ingestion.py` (`ingest_file`, `rebuild_language`); endpoint hanya menyimpan file & menjadwalkan task; hapus `utils/file_utils.py` | Satu tempat proses ingest | Ya |
| IMP-08 | P1 | S2 | F-08, R-02 | `EssayService/MCQService` membuat LLM/retriever per request & melempar `HTTPException` | Biaya koneksi per request; service terikat ke HTTP | Service menerima `retriever`, `llm` via constructor; endpoint memakai `Depends` ke `core/dependencies` yang di-cache per bahasa; service melempar `QuestionRejected`, endpoint memetakan ke 400 | Latensi turun; service dapat dipakai dari background/CLI | Ya, kontrak API tetap |
| IMP-09 | P2 | S2 | F-09 | Filter kata kasar & topic check diduplikasi | Perubahan daftar kata harus dilakukan dua kali | `services/question_guard.py` dipakai kedua service | Konsistensi | Ya |
| IMP-10 | P1 | S2 | F-10 | `single/`, `backup/`, `venv/`, `services/test.py`, dua `requirements.txt` | Tidak jelas mana kode/dependency yang berlaku | Hapus dari repo (setelah konfirmasi Open Decision OD-04); satu `requirements.txt` | Sumber kebenaran tunggal | Ya |
| IMP-11 | P2 | S3 | F-11 | `report.js` (965 baris) & `question-note-base.js` (579 baris) akses DB langsung | Dua gaya untuk resource yang sama; sulit dirawat | Migrasi **per aksi** ketika disentuh: query knex → `report/usecases/<aksi>.js`; controller lama memanggil use case | Satu gaya | Ya, inkremental per endpoint |
| IMP-12 | P2 | S3 | F-12 | Filter `Non Asset`/`module_parent` di controller | Aturan hierarki modul tersebar di `module.js`, `sub-module.js`, `content.js`, `dashboard` | Use case bisnis: `find-modules`, `find-sub-modules`, `find-contents` yang memuat filter tersebut | Aturan hierarki di satu tempat | Ya |
| IMP-13 | P2 | S3 | F-13 | `lastActivity()` dipanggil dari controller; `axios` implisit | Integrasi tersebar; dependency bisa hilang saat lockfile berubah | Panggil dari use case setelah aksi berhasil; deklarasikan `axios` di `package.json` | Coupling turun | Ya |
| IMP-14 | P3 | S3 | F-14 | `resources/` vs `serialize/` | Aturan penempatan belum ada | Terapkan aturan §11.4 saat disentuh | Kejelasan | Ya |
| IMP-15 | P3 | S1 | R-05 | 13 salinan `CheckSerialKey` di `app/Console/generated` | Duplikasi hasil generator di source tree | Hasil generate diletakkan di luar `app/` atau dibuat saat build | Source tree bersih | Perlu konfirmasi proses lisensi (OD-02) |
| IMP-16 | P3 | S2 | R-01 | Delete satu file → flush & re-ingest semua | Biaya meningkat seiring dokumen | Pakai `delete_data_from_neo4j(filename, language)` (sudah ada di `neo4j_operations.py`) untuk hapus per file | Delete O(1 file) | Perlu verifikasi node dari `LLMGraphTransformer` punya properti `title/language` (OD-05) |

### 14.1 Roadmap

```mermaid
gantt dateFormat  YYYY-MM-DD
    title Roadmap Penerapan Standar (inkremental) section P1
    S1 IMP-01 CreateAccountService :a1, 2026-11-16, 5d
    S1 IMP-02 Observer → Job :a2, 2026-11-16, 3d
    S2 IMP-07 Ingestion service :a3, 2026-11-16, 4d
    S2 IMP-08 DI & error mapping :a4, after a3, 4d
    S2 IMP-10 Bersihkan artefak :a5, 2026-11-16, 1d
    section P2 (saat modul disentuh) S1 IMP-03..06 :b1, 2026-12-01, 20d
    S2 IMP-09 :b2, 2026-12-01, 3d
    S3 IMP-11..13 :b3, 2026-12-01, 30d
    section P3
    IMP-14..16 :c1, 2027-01-05, 15d
```


---

## 15. Architecture Decision Records

### ADR-001 — Pertahankan monolith dengan struktur bawaan framework

* **Status:** Accepted
* **Konteks:** Tiga aplikasi dengan framework berbeda (Laravel, FastAPI, Strapi). Struktur masing-masing mengikuti scaffolding framework.
* **Keputusan:** Setiap aplikasi tetap monolith dan memakai struktur direktori bawaan framework. Standar mengatur *peran komponen*, bukan nama folder.
* **Konsekuensi:** (+) tanpa refactor besar, dokumentasi framework tetap relevan; (−) tree antar-aplikasi terlihat berbeda, sehingga engineer memakai tabel pemetaan §8.1.

### ADR-002 — Use Case Layer wajib untuk proses bisnis

* **Status:** Accepted
* **Konteks:** S1 (`app/UseCases`) dan S3 (`usecases/`) sudah memakai use case. S2 memakai `*Service.run()`. Proses bisnis yang tidak lewat use case menjadi sumber masalah F-01, F-07, F-11, F-12.
* **Keputusan:** Proses yang memenuhi kriteria §9.2 wajib berada di use case. Lokasi: S1 `app/UseCases`, S2 `services/`, S3 `api/<m>/usecases`.
* **Konsekuensi:** (+) logika bisa dipanggil dari controller, job, atau audiens lain; (−) CRUD sederhana tetap boleh tanpa use case agar tidak ada use case kosong.

### ADR-003 — Repository pattern bersifat kondisional

* **Status:** Accepted
* **Konteks:** Repository S1 membungkus API remote multi-instansi dan memberi manfaat nyata. S3 memakai `entityService`, yang sudah merupakan abstraksi.
* **Keputusan:** Repository/gateway hanya untuk sumber data non-ORM atau akses yang dipakai bersama ≥2 use case. Tidak menambah repository di atas Eloquent/entityService. Interface repository hanya dibuat bila ada >1 implementasi.
* **Konsekuensi:** (+) tanpa lapisan kosong; (−) `IRepository` kosong di S1 dihapus atau diisi kontrak nyata.

### ADR-004 — Tanpa domain layer/DDD penuh

* **Status:** Accepted
* **Konteks:** Domain ketiga aplikasi didominasi CRUD, orkestrasi antar-sistem, dan pipeline LLM. Tidak ditemukan invarian kompleks yang membutuhkan aggregate/value object.
* **Keputusan:** Model ORM/content-type berperan sebagai entitas. Aturan domain yang dipakai ≥2 use case diekstrak sebagai fungsi/kelas murni.
* **Konsekuensi:** (+) sederhana; (−) perlu ditinjau ulang bila muncul aturan bisnis kompleks (misalnya perhitungan nilai yang lintas modul).

### ADR-005 — Organisasi modul mengikuti framework

* **Status:** Accepted
* **Keputusan:** S3 memakai modul per domain (`api/<m>`). S1 dan S2 tetap per tipe teknis. Pengelompokan per domain di S1 hanya di dalam `app/UseCases/<Domain>/` bila ≥3 use case.
* **Konsekuensi:** (+) tanpa migrasi namespace Backpack; (−) di S1 file satu fitur tetap tersebar, dikompensasi dengan use case sebagai titik masuk fitur.

### ADR-006 — Komunikasi lintas modul lewat use case internal/publik

* **Status:** Accepted
* **Konteks:** S3 sudah punya `usecases/internal/upsert-by-user-id.js`, tetapi modul lain menulis langsung ke content-type modul lain.
* **Keputusan:** Tulis lintas modul wajib lewat use case `internal/` milik modul pemilik data. Baca via relasi `populate` diizinkan.
* **Konsekuensi:** (+) perubahan schema terlokalisasi; (−) perlu membuat use case internal saat ada kebutuhan tulis baru.

### ADR-007 — Integrasi eksternal di titik tunggal & dipanggil dari use case

* **Status:** Accepted
* **Konteks:** Koneksi RabbitMQ di observer (S1), LLM per request di service (S2), HTTP Last Activity dari controller (S3).
* **Keputusan:** Pembuatan klien integrasi berada di factory/provider (S1: Job + `config/`; S2: `core/dependencies.py`; S3: `helpers/`). Pemanggilan dilakukan dari use case atau job, bukan dari model, observer, atau controller.
* **Konsekuensi:** (+) bisa diganti/di-mock, kegagalan terisolasi; (−) sedikit penambahan kelas job/factory.

### ADR-008 — Migrasi kode legacy secara inkremental

* **Status:** Accepted
* **Keputusan:** Tidak ada sprint refactor besar. Kode yang melanggar standar diperbaiki ketika aksi/endpoint tersebut diubah (*boy-scout rule*), kecuali item P1 di §14.
* **Konsekuensi:** (+) risiko regresi rendah; (−) dua gaya masih akan hidup berdampingan sementara waktu, sehingga perlu daftar legacy yang dipantau Tech Lead.


---

## 16. Conclusion

Ketiga backend sudah berbagi pola yang sama walaupun ditulis dengan framework berbeda: **entry → use case → data/integrasi**. Standar ini mengangkat pola tersebut menjadi aturan resmi, tanpa memperkenalkan framework, pola, atau struktur direktori baru.

* **Yang diseragamkan:** peran komponen, lokasi proses bisnis (use case), arah dependency, titik tunggal integrasi, dan cara komunikasi lintas modul.
* **Yang dibiarkan berbeda:** struktur direktori, bentuk use case (kelas vs fungsi), gateway multi-instansi S1, pipeline RAG S2, dan modul + audiens Strapi S3.
* **Yang kondisional:** repository, domain rules, job, serializer, use case internal.

Pola terbaik yang menjadi rujukan: **S3 untuk organisasi modul & use case**, **S1 untuk gateway sistem eksternal**, **S2 untuk factory dependency terpusat**. Perbaikan dimulai dari 5 item P1 yang kecil dan berdampak langsung, lalu dilanjutkan secara inkremental.


---

## 17. Lampiran: Open Decisions & Bukti Pemeriksaan

### 17.1 Open Decisions

| ID | Pertanyaan | Mengapa belum bisa diputuskan | Yang dibutuhkan |
|----|----|----|----|
| OD-01 | S1 memakai MySQL atau PostgreSQL? | `.env.example` & default `config/database.php` = `mysql`, tetapi kode memakai operator `ilike` (khusus PostgreSQL) di `AccessCrudController`, `UsersCrudController` | Konfigurasi environment production/staging |
| OD-02 | Bagaimana proses lisensi (`Console/generated/*/CheckSerialKey.php`) dijalankan? | Tidak ada dokumentasi; 13 salinan hasil generator | Penjelasan pemilik fitur lisensi |
| OD-03 | Apakah `api/last-activity` (internal) dan `process.env.Last_Activity` (eksternal) adalah sistem yang sama? | `Last_Activity` hanya ada di `.env.production`, tidak di `.env.example`; nilainya tidak dapat dipastikan menunjuk ke instance ini atau layanan lain | Konfirmasi pemilik infrastruktur |
| OD-04 | Apakah `single/`, `backup/`, root `requirements.txt` (FastAPI 0.110.0) masih dipakai? | `app/Dockerfile` memakai `app/requirements.txt` (FastAPI 0.115.0); root `docker-compose.yaml` hanya menjalankan Neo4j | Konfirmasi pemilik repo S2 |
| OD-05 | Apakah node hasil `LLMGraphTransformer` menyimpan `title`/`language`, sehingga delete per file (IMP-16) aman? | `delete_data_from_neo4j` memfilter `n.title` & `n.language`, tetapi ingest tidak menetapkan properti itu secara eksplisit | Inspeksi data Neo4j |
| OD-06 | Apakah S1 akan tumbuh signifikan (domain baru di luar akun/akses)? | Menentukan perlu/tidaknya sub-folder domain di `app/UseCases` | Roadmap produk |
| OD-07 | Siapa konsumen `/unity/reports` dan `/v1/app/*` di S3? | Mempengaruhi apakah controller legacy `report.js` bisa dimigrasikan tanpa koordinasi klien | Daftar klien API |

### 17.2 Ringkasan Bukti yang Diperiksa

| Repository | File/direktori kunci yang dibaca |
|----|----|
| badiklat@`9955275` | `composer.json`, `config/services.php`, `routes/{api,web}.php`, `routes/backpack/custom.php`, `app/Repository/*`, `app/UseCases/*`, `app/Services/InterRoleService.php`, `app/Backpack/{RepositoryAdapter.php,Traits/UseCases/*}`, `app/Http/Controllers/Admin/{Access,AccountConvertion,Role,Users}CrudController.php`, `app/Http/Controllers/Api/UserContoller.php`, `app/Http/Livewire/*`, `app/Jobs/*`, `app/Observers/UserObserver.php`, `app/Models/User.php`, `app/Providers/AppServiceProvider.php`, `packages/src/DataCardConnector.php` |
| ai-generative-question@`46a048c` | `app/main.py`, `app/core/{config,dependencies}.py`, `app/api/endpoints/*`, `app/services/*`, `app/models/schemas.py`, `app/utils/*`, `app/Dockerfile`, `app/requirements.txt`, `requirements.txt`, `docker-compose.yaml`, `single/*` (header) |
| bahan-ajar-bela-negara@`e43cded` | `backend/package.json`, `backend/Dockerfile`, `backend/config/database.js`, `backend/src/api/*/{routes,controllers,usecases,serialize,services}`, `backend/src/extensions/users-permissions/*`, `backend/src/helpers/*`, `backend/src/resources/report-resource.js`, `backend/src/index.js`, `backend/database/knex.js` |

# 
