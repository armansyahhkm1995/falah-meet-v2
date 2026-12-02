# Node.js + Express.js + Strapi

> Dokumen ini adalah turunan dari [Backend Engineer Common Standard](https://wiki.falahtech.com/doc/parent-sop-backend-engineering-common-standard-MWmvfCwGtk). Semua aturan parent berlaku kecuali bagian ini menyatakan pengecualian teknis secara eksplisit.

## 1. Ruang lingkup dan referensi

Digunakan untuk backend Node.js dengan Express.js atau pengembangan API/content platform menggunakan Strapi.

Referensi resmi:

* [Node.js Learn](https://nodejs.org/learn)
* [Node.js API Documentation](https://nodejs.org/api/)
* [Node.js Test Runner](https://nodejs.org/api/test.html)
* [Express.js Guide](https://expressjs.com/en/guide/)
* [Express.js Routing](https://expressjs.com/en/guide/routing/)
* [Express.js Middleware](https://expressjs.com/en/guide/using-middleware/)
* [Express.js Error Handling](https://expressjs.com/en/guide/error-handling/)
* [Strapi 5 Documentation](https://docs.strapi.io/)
* [Strapi 5 Routes](https://docs.strapi.io/cms/backend-customization/routes)
* [Strapi 5 Controllers](https://docs.strapi.io/cms/backend-customization/controllers)
* [Strapi 5 Policies](https://docs.strapi.io/cms/backend-customization/policies)

## 2. Aturan naming Node.js

### 2.1 File dan folder

* File JavaScript/TypeScript milik aplikasi menggunakan `camelCase`: `userController.js`, `createUser.js`, `userRepository.js`.
* Folder domain menggunakan `camelCase` atau nama domain lowercase yang konsisten: `users`, `paymentGateway`.
* File test mengikuti pola yang dipilih repository, misalnya `createUser.test.js` atau `createUser.spec.js`.
* File konfigurasi/package/framework-generated yang memiliki nama wajib harus mengikuti kontrak tool, contohnya `package.json`, `tsconfig.json`, file schema atau file generator Strapi.
* File CommonJS/ESM mengikuti module system yang sudah dipilih proyek. Jangan mencampur `require/module.exports` dengan `import/export` tanpa alasan dan konfigurasi yang jelas.

### 2.2 Variable, function, class, dan constant

* Variable, parameter, function, dan method: `camelCase`, misalnya `userId`, `fullName`, `findUserById`.
* Class: `PascalCase`, misalnya `UserController`, `CreateUser`.
* Constant: `UPPER_SNAKE_CASE`, misalnya `MAX_LOGIN_ATTEMPTS`.
* Nama function diawali kata kerja yang menjelaskan tindakan: `createUser`, `findUserById`, `publishTrainingResult`.
* Gunakan `const` sebagai default. Gunakan `let` bila nilai memang akan diubah. Hindari `var` untuk kode baru.
* Hindari callback anonim yang kompleks dan nested terlalu dalam; ekstrak function dengan nama yang menjelaskan tujuan.

```javascript
const MAX_LOGIN_ATTEMPTS = 5;

class UserService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async findUserById(userId) {
    return this.userRepository.findById(userId);
  }
}
```

## 3. JSON, validation, dan database mapping

* Default JSON request/response Node.js menggunakan `camelCase` sesuai standar tim.
* Buat schema/DTO request dan response yang terpisah dari entity/model persistence.
* Validasi dilakukan di boundary sebelum use case dijalankan. Pilih satu library validation per proyek (misalnya Joi, Zod, atau validator yang menjadi standar stack); jangan membuat beberapa cara validasi yang saling bertentangan.
* Validasi bentuk data tidak menggantikan authorization dan business rule.
* Terapkan allowlist field untuk create/update; jangan langsung spread seluruh `req.body` ke model/database.
* Nama kolom database mengikuti parent: `snake_case`. Mapping dilakukan oleh ORM/query adapter.

```javascript
const createUserSchema = Joi.object({
  fullName: Joi.string().min(2).max(120).required(),
  email: Joi.string().email().max(254).required(),
}).unknown(false);

const userResponse = {
  id: user.id,
  fullName: user.full_name,
  email: user.email,
  createdAt: user.created_at,
};
```

Untuk API lintas bahasa, format JSON mengikuti kontrak OpenAPI yang disepakati; gunakan serializer/mapper jika kontrak berbeda dari `camelCase`.

## 4. Struktur project Express.js dengan layered architecture

```text
project-root/
├── storage-local/
├── src/
│   ├── app.js
│   ├── config/
│   │   └── config.js
│   ├── application/
│   │   └── usecases/
│   │       ├── courses/
│   │       │   └── createCourse.js
│   │       │   └── updateCourse.js
│   │       │   └── findCourseCollection.js
│   │       │   └── findCoursePaginated.js
│   │       │   └── deleteCourseById.js
│   ├── frameworks/
│   │   └── database/
│   │   │   └── postgresql/
│   │   │       └── models/
│   │   │       │   └── courseModel.js
│   │   │       ├── repositories/
│   │   │       │   └── courseRepositories.js
│   │   │       └── connection.js
│   │   ├── helpers/
│   │       └── generate-md5.js
│   │   ├── webserver/
│   │   │   ├── routes/
│   │   │   │   └── courseRoutes.js
│   │   │   ├── middlewares/
│   │   │   │   └── rateLimiter.js
│   │   │   │   └── validation.js
│   │   │   ├── socket/
│   │   │   │   └── handler/
│   │   │   │       └── users/
│   │   │   │           └── paginated.js/
│   │   │   ├── server.js
│   │   │   ├── redis.js
│   │   │   ├── express.js
│   │   │   ├── rabbitmq.js
│   │   │   └── errorHandler.js
│   ├── adapters/
│   │   ├── sockets/
│   │   │   ├── event/
│   │   │   │   ├── index.js
│   │   │   │   ├── coursesEvent.js
│   │   │   │   └── parentCourseEvent.js
│   │   └── controllers/
│   │       └── courseController.js
├── migrations/
├── tests/
├── package.json
├── package-lock.json
├── Dockerfile
├── dev.docker-compose.yaml
├── .dockerignore
├── .gitignore
├── .env.example
├── .env
├── staging.docker-compose.yaml
├── productio.docker-compose.yaml
├── .gitlab-ci.yml
└── README.md
```

* Route mendaftarkan HTTP method dan menghubungkan middleware/controller.
* Controller hanya menangani transport HTTP.
* Application use case menjalankan business flow.
* Domain menyimpan aturan bisnis inti dan kontrak yang diperlukan.
* Infrastructure mengimplementasikan database, cache, queue, storage, dan HTTP client.
* `app.js` merakit middleware/router; `server.js` bertanggung jawab menjalankan listener dan shutdown lifecycle.

\
## 5. Implementasi Express.js

### 5.1 Routes dan middleware

* Pisahkan route per resource dan versi API.
* Gunakan middleware untuk autentikasi, authorization, request ID, validation, logging, rate limit, dan error handling.
* Middleware yang tidak mengakhiri response harus meneruskan alur dengan `next()`.
* Jangan menggabungkan registrasi banyak route dan business logic dalam satu file `route.js` yang besar.
* Jangan menganggap middleware autentikasi sudah melakukan authorization terhadap setiap resource.

### 5.2 Controller dan async flow

* Controller menerima request, mengambil field yang sudah divalidasi, memanggil use case, dan membentuk response.
* Gunakan `async/await` dan pastikan rejection diteruskan ke error handler.
* Untuk Express 5, rejected Promise dari handler/middleware async diteruskan ke `next` oleh framework. Untuk Express 4, gunakan wrapper/helper atau `try/catch` yang konsisten agar rejection tidak terlewat.
* Jangan menjalankan operasi CPU-bound berat secara blocking di event loop. Pindahkan pekerjaan berat ke worker/queue/worker thread sesuai kebutuhan.

### 5.3 Error handler

* Error-handling middleware harus diletakkan setelah seluruh route/middleware biasa.
* Signature Express error handler memiliki empat parameter: `(err, req, res, next)`.
* Buat satu translator untuk domain/application error ke HTTP status dan response contract.
* Jika `res.headersSent` sudah true, teruskan ke default handler dengan `next(err)`.
* Jangan mengirim `err.stack` ke client production.

### 5.4 Process lifecycle

* Tangani SIGTERM/SIGINT dengan menghentikan penerimaan request baru dan menyelesaikan request aktif secara wajar.
* Tutup koneksi database, queue, dan resource lain saat shutdown.
* Set timeout untuk inbound request dan outbound network call.
* Gunakan logger terstruktur; jangan menggunakan `console.log` sebagai satu-satunya logging strategy production.

## 6. Implementasi Strapi

Strapi memiliki struktur dan generator sendiri. Pertahankan file schema, route, controller, service, policy, middleware, dan lifecycle yang diharapkan Strapi. Jangan mengganti nama file generated jika hal tersebut membuat Strapi tidak dapat menemukannya.

* Content Type/schema mendefinisikan struktur konten dan relasi.
* Route menentukan endpoint dan middleware/policy yang dipakai.
* Controller bertanggung jawab menangani request/action. Untuk logic yang makin kompleks atau reusable, delegasikan ke service.
* Service berisi operasi reusable yang tidak perlu melekat pada satu HTTP action.
* Policy digunakan untuk pemeriksaan akses/authorization sebelum controller dijalankan.
* Middleware digunakan untuk concern request lifecycle yang berlaku lintas route.
* Validasi dan sanitasi query/input wajib dipertimbangkan, terutama untuk menghindari kebocoran field privat.
* Jangan menaruh seluruh business logic di controller hanya karena generator Strapi menyediakan controller secara default.
* Jangan mengubah file package/internal Strapi secara langsung; gunakan extension point resmi dan custom code.
* Pahami perbedaan API native Strapi dan custom API. Jika custom API perlu versioning, definisikan route versioned sesuai kebijakan sistem.

Contoh pola struktur Strapi (konseptual; nama file yang dihasilkan CLI tetap mengikuti generator versi yang digunakan):

```text
src/
└── api/
    └── user/
        ├── content-types/
        │   └── user/
        │       └── schema.json
        ├── controllers/
        │   └── user.js
        ├── routes/
        │   └── user.js
        └── services/
            └── user.js
```

Untuk Strapi 5, periksa dokumentasi versi 5. Jangan mengambil contoh dari Strapi v4/v3 tanpa memeriksa API dan perubahan kompatibilitas.

## 7. Asynchronous work, queue, dan database

* Jangan melakukan blocking I/O yang tidak perlu di event loop.
* Selalu `await` operasi asynchronous yang hasilnya dibutuhkan dan tangani rejection.
* Hindari fire-and-forget Promise tanpa observability dan error handling.
* Gunakan pool koneksi dan batasi jumlah koneksi sesuai kapasitas database.
* Letakkan transaksi pada use case yang mengatur operasi atomik.
* Queue consumer harus idempotent atau menggunakan deduplication/idempotency key.
* Atur retry dengan backoff, batas percobaan, dan dead-letter strategy.

## 8. Testing dan quality gate Node.js

* Unit test untuk domain dan use case.
* Integration test untuk repository, database, cache, dan queue.
* API test untuk route, middleware, validation, authorization, dan error contract.
* Contract test untuk integrasi antar service.
* Gunakan Node.js built-in test runner atau test framework yang telah distandarkan repository.
* Jalankan formatter, linter, type checking bila TypeScript digunakan, dependency audit, dan test pada CI.

Contoh command (bergantung pada package script proyek):

```bash
npm test
npm run lint
npm audit
```

## 9. Contoh naming ringkas

| Keperluan | Nama yang dianjurkan |
|----|----|
| File route | `userRoutes.js` |
| File controller | `userController.js` |
| File use case | `createUser.js` |
| File repository | `postgresUserRepository.js` |
| Function | `findUserById` |
| Variable | `userId`, `fullName` |
| Class | `UserController`, `CreateUser` |
| Constant | `MAX_LOGIN_ATTEMPTS` |
| JSON field | `userId`, `fullName` |
| Database column | `user_id`, `full_name` |

\
\

