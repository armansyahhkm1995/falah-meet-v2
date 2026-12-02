# Python + FastAPI + Django + Frappe / ERPNext

> Dokumen ini adalah turunan dari [Parent SOP — Backend Engineering Common Standard](../00-parent/SOP-COMMON.md). Semua aturan parent berlaku kecuali bagian ini menyatakan pengecualian teknis secara eksplisit.

## 1. Ruang lingkup dan referensi

Digunakan untuk backend Python dengan FastAPI atau Django, serta pengembangan custom app pada Frappe Framework/ERPNext.

Referensi resmi:

* [Python Documentation](https://docs.python.org/3/)
* [PEP 8 — Style Guide for Python Code](https://peps.python.org/pep-0008/)
* [PEP 257 — Docstring Conventions](https://peps.python.org/pep-0257/)
* [FastAPI Tutorial](https://fastapi.tiangolo.com/tutorial/)
* [FastAPI Dependencies](https://fastapi.tiangolo.com/tutorial/dependencies/)
* [FastAPI Testing](https://fastapi.tiangolo.com/tutorial/testing/)
* [Django Documentation](https://docs.djangoproject.com/)
* [Django Models](https://docs.djangoproject.com/en/stable/topics/db/models/)
* [Django Testing](https://docs.djangoproject.com/en/stable/topics/testing/)
* [Frappe Framework Documentation](https://docs.frappe.io/framework/user/en)
* [Frappe — Apps](https://docs.frappe.io/framework/user/en/basics/apps)
* [Frappe — Directory Structure](https://docs.frappe.io/framework/user/en/basics/directory-structure)
* [Frappe — DocTypes](https://docs.frappe.io/framework/user/en/basics/doctypes)
* [Frappe — REST API](https://docs.frappe.io/framework/user/en/guides/integration/rest_api)
* [ERPNext Documentation](https://docs.erpnext.com/)

> Catatan: ERPNext adalah aplikasi ERP yang dibangun di atas Frappe Framework. Untuk pengembangan custom module/integrasi ERPNext, aturan platform Frappe tetap menjadi acuan teknis.

## 2. Aturan naming Python

### 2.1 File, module, dan package

* File module Python menggunakan `snake_case.py`: `user_repository.py`, `create_user.py`, `user_router.py`.
* Package Python menggunakan nama pendek `snake_case` dan memiliki `__init__.py` jika struktur package memerlukannya.
* Hindari module bernama terlalu umum seperti `utils.py` atau `common.py`; gunakan nama yang mencerminkan konteks domain.
* File test menggunakan pola `test_*.py` atau `*_test.py`; pilih satu pola per repository dan ikuti konfigurasi test runner.

### 2.2 Function, variable, class, dan constant

* Function dan method: `snake_case`: `find_user_by_id`, `create_user`.
* Variable dan parameter: `snake_case`: `user_id`, `full_name`.
* Class, exception, dan type: `PascalCase`: `User`, `UserRepository`, `UserNotFoundError`.
* Constant module: `UPPER_SNAKE_CASE`: `MAX_LOGIN_ATTEMPTS`.
* Nama attribute internal yang tidak menjadi API publik dapat diawali underscore (`_connection`).
* Hindari nama yang menimpa built-in Python seperti `list`, `type`, `id`, `email` (gunakan nama yang lebih spesifik bila berpotensi shadowing).

```python
MAX_LOGIN_ATTEMPTS = 5


class UserService:
    def __init__(self, user_repository):
        self.user_repository = user_repository

    def find_user_by_id(self, user_id: str):
        return self.user_repository.find_by_id(user_id)
```

## 3. Request, response, dan database mapping

* Default payload API Python menggunakan `snake_case` sesuai standar tim.
* Gunakan schema terpisah untuk input/output; jangan menjadikan ORM model sebagai kontrak API tanpa alasan yang disetujui.
* Pada FastAPI, gunakan Pydantic model untuk parsing dan validasi struktur request/response.
* Pada Django, gunakan serializer/form/schema sesuai stack API yang dipakai (misalnya Django REST Framework jika proyek menggunakannya).
* Nama kolom database mengikuti parent: `snake_case`.
* Untuk integrasi yang kontraknya `camelCase`, gunakan alias/serializer di boundary. Jangan mengubah nama variable internal Python menjadi camelCase.

Contoh Pydantic/FastAPI:

```python
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class CreateUserRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr


class UserResponse(BaseModel):
    id: str
    full_name: str
    email: EmailStr
```

Jika API eksternal harus memakai `camelCase`, definisikan alias secara eksplisit dan uji serialization/deserialization. Kontrak OpenAPI tetap menjadi sumber kebenaran.

## 4. Struktur project umum

Contoh struktur layered untuk FastAPI. Untuk Django, letakkan pembagian layer di dalam app/domain yang sesuai dan ikuti discovery framework.

```text
project-root/
├── app/
│   ├── main.py
│   ├── config/
│   │   └── settings.py
│   ├── presentation/
│   │   └── http/
│   │       ├── routers/
│   │       │   └── user_router.py
│   │       ├── schemas/
│   │       │   ├── user_request.py
│   │       │   └── user_response.py
│   │       └── dependencies.py
│   ├── application/
│   │   └── users/
│   │       └── create_user.py
│   ├── domain/
│   │   └── users/
│   │       ├── entities.py
│   │       ├── repositories.py
│   │       └── exceptions.py
│   └── infrastructure/
│       └── persistence/
│           └── sqlalchemy_user_repository.py
├── migrations/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── pyproject.toml
├── .env.example
└── README.md
```

Aturan:

* Router/view menerima request dan memanggil application layer.
* Application mengatur use case dan transaksi.
* Domain berisi entity, value object, business rule, dan port.
* Infrastructure berisi ORM adapter, database session, cache, message broker, storage, serta HTTP client.
* Dependency injection digunakan untuk menghubungkan implementasi infrastructure ke application.
* Jangan menaruh semua kode proyek dalam satu file `main.py`, `views.py`, atau `models.py` saat kompleksitas mulai bertambah.

## 5. FastAPI

### 5.1 Router dan dependency

* Gunakan `APIRouter` per resource/domain, lalu gabungkan di entry point aplikasi.
* Route handler berfungsi sebagai adapter HTTP: parsing request, dependency, panggil use case, dan hasilkan response.
* Gunakan FastAPI dependency injection untuk session, repository, authentication context, dan dependency request-scoped.
* Dependency tidak boleh menjadi tempat business logic besar.

### 5.2 Pydantic validation

* Buat request schema dan response schema secara terpisah jika kebutuhan field berbeda.
* Batasi panjang string, rentang angka, enum, format email/URL, nested object, dan ukuran list sesuai kebutuhan.
* Pertimbangkan menolak extra/unknown fields agar client tidak mengirim field yang tidak didukung.
* Pydantic validation hanya memastikan bentuk dan tipe input; aturan bisnis harus tetap diperiksa di application/domain.
* Jangan mengembalikan object database secara otomatis tanpa memastikan field yang aman untuk diekspos.

### 5.3 Async dan database

* Gunakan `async def` jika call chain dan driver yang dipakai benar-benar asynchronous.
* Jangan memanggil blocking I/O secara langsung di event loop async.
* Gunakan session/transaction lifecycle yang jelas per request atau use case.
* Atur lifespan untuk startup/shutdown dependency dan tutup connection pool dengan benar.

### 5.4 Error handling

* Definisikan exception handler global untuk menerjemahkan error domain/application ke response contract parent.
* Jangan mengirim Python traceback ke production client.
* Jangan mengubah semua exception menjadi HTTP 400; bedakan validation, authentication, authorization, not found, conflict, dan internal error.

## 6. Django

* Gunakan Django app untuk memisahkan domain/fungsi bisnis, bukan satu app besar yang menampung seluruh sistem.
* `urls.py` berisi URL mapping; `views.py`/viewset berfungsi sebagai presentation boundary.
* `models.py` berisi model persistence dan perilaku yang memang melekat pada entity; jangan menaruh seluruh orchestration lintas repository/integrasi pada model.
* Business use case yang kompleks diletakkan pada application/service module khusus, misalnya `services/create_user.py` atau `application/create_user.py`.
* Gunakan migration Django untuk perubahan schema.
* Gunakan Form/Serializer/Schema untuk validasi request sesuai komponen API proyek.
* Gunakan Django permissions, authentication backend, dan object-level authorization bila dibutuhkan.
* Hindari query berulang; gunakan `select_related`, `prefetch_related`, pagination, dan index sesuai pola akses.
* Pisahkan settings per environment tanpa memasukkan secret ke repository.
* Uji view, permission, model behavior, use case, dan migration yang berdampak.

Contoh pembagian file:

```text
users/
├── models.py
├── urls.py
├── views.py
├── serializers.py
├── permissions.py
├── application/
│   └── create_user.py
├── domain/
│   └── user_rules.py
├── infrastructure/
│   └── user_repository.py
└── tests/
    ├── test_views.py
    └── test_application.py
```

## 7. Frappe Framework / ERPNext

Frappe/ERPNext mempunyai model metadata dan struktur yang ditentukan framework. Terapkan layered architecture secara adaptif; jangan melawan struktur DocType yang menjadi fondasi platform.

### 7.1 DocType dan database

* DocType adalah building block utama Frappe yang mendeskripsikan data dan perilakunya.
* Nama DocType mengikuti konvensi Frappe: singular dan biasanya title case seperti `Article` atau `Purchase Request`.
* Frappe menggunakan prefix `tab` pada nama tabel fisik DocType, misalnya `tabArticle`. Ini adalah pengecualian framework terhadap naming table parent.
* Fieldname DocType dan metadata harus mengikuti konvensi Frappe serta kompatibilitas aplikasi. Jangan memaksa rename core DocType/table milik ERPNext.
* Gunakan custom app untuk fitur tambahan; jangan mengedit source code core `frappe` atau `erpnext` langsung.

### 7.2 Struktur custom app

Pertahankan struktur hasil `bench new-app`, termasuk `hooks.py`, `modules.txt`, doctype metadata, fixtures, dan patches. Tempatkan service/use case tambahan pada module Python `snake_case` di dalam custom app.

Contoh konseptual:

```yaml
apps/my_custom_app/
└── my_custom_app/
    ├── hooks.py
    ├── modules.txt
    └── my_custom_app/
        ├── __init__.py
        ├── services/
        │   └── create_training_session.py
        └── doctype/
            └── training_session/
                ├── training_session.json
                └── training_session.py
```

### 7.3 Controller, hooks, dan API

* DocType controller digunakan untuk perilaku yang melekat pada dokumen tersebut.
* `hooks.py` digunakan sebagai titik integrasi dengan lifecycle/event framework, bukan tempat menaruh seluruh business logic.
* Pindahkan use case yang kompleks/reusable ke service module agar dapat dipanggil dari hook, API, scheduler, atau background job.
* Method yang diekspos melalui API harus diberi whitelist sesuai mekanisme Frappe dan diperiksa authorization/permission-nya.
* Frappe menyediakan REST API resource melalui `/api/resource/{doctype}` dan RPC melalui `/api/method/...`. API bawaan tersebut mengikuti kontrak Frappe; endpoint custom yang dikelola tim dapat diberi versioning sesuai kebutuhan sistem.
* Gunakan permission DocType/role/permission query dengan benar. Whitelisting sebuah method bukan berarti otomatis aman untuk semua user.

### 7.4 Patch dan deployment

* Perubahan schema dan data upgrade ditulis sebagai patch/migration mekanisme Frappe.
* Patch harus aman untuk dijalankan ulang atau memiliki kontrol agar tidak merusak data.
* Uji custom app pada site non-production sebelum dipasang ke production.
* Hindari menimpa core hooks atau mengubah source ERPNext tanpa strategi upgrade yang terdokumentasi.

## 8. Testing dan quality gate Python

* Unit test untuk domain dan application use case.
* Integration test untuk ORM/database/cache/broker.
* API test untuk validasi, serialization, authentication, dan authorization.
* Django menggunakan test framework bawaannya atau tooling yang disepakati.
* FastAPI dapat menggunakan TestClient/HTTPX sesuai versi dependency.
* Frappe custom app diuji pada bench/site test yang terisolasi.
* Gunakan formatter/linter/type checking sesuai repository (misalnya Ruff, Black, mypy/pyright); jangan memasang beberapa tool yang bertumpang tindih tanpa kebutuhan.
* Jalankan test dan static check di CI, bukan hanya di laptop developer.

Contoh command (sesuaikan tooling):

```bash
ruff check .
ruff format --check .
pytest
```

## 9. Contoh naming ringkas

| Keperluan | Nama yang dianjurkan |
|----|----|
| File router | `user_router.py` |
| File use case | `create_user.py` |
| File repository | `user_repository.py` |
| Function | `find_user_by_id` |
| Variable | `user_id`, `full_name` |
| Class | `UserRepository`, `CreateUserRequest` |
| Constant | `MAX_LOGIN_ATTEMPTS` |
| JSON field | `user_id`, `full_name` |
| Database column | `user_id`, `full_name` |
| Frappe DocType | `Training Session` (singular) |

\

