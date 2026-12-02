# PHP + Laravel + Backpack for Laravel 3.x

> Dokumen ini adalah turunan dari [Parent SOP — Backend Engineering Common Standard](../00-parent/SOP-COMMON.md). Semua aturan parent berlaku kecuali bagian ini menyatakan pengecualian teknis secara eksplisit.

## 1. Ruang lingkup dan referensi

Digunakan untuk aplikasi backend PHP dengan Laravel, termasuk panel administrasi menggunakan Backpack for Laravel 3.x.

Referensi resmi:

* [PHP Manual](https://www.php.net/manual/en/)
* [PHP namespaces](https://www.php.net/manual/en/language.namespaces.definition.php)
* [PHP-FIG PSR-1](https://www.php-fig.org/psr/psr-1/)
* [PHP-FIG PSR-4](https://www.php-fig.org/psr/psr-4/)
* [PHP-FIG PSR-12](https://www.php-fig.org/psr/psr-12/)
* [Laravel Documentation](https://laravel.com/docs)
* [Laravel Directory Structure](https://laravel.com/docs/structure)
* [Laravel Validation](https://laravel.com/docs/validation)
* [Laravel Database Transactions](https://laravel.com/docs/database#database-transactions)
* [Laravel Testing](https://laravel.com/docs/testing)
* [Backpack for Laravel 3.6 Documentation](https://backpackforlaravel.com/docs/3.6)
* [Backpack 3.6 CRUD Basics](https://backpackforlaravel.com/docs/3.6/crud-basics)
* [Backpack 3.6 CRUD Operations](https://backpackforlaravel.com/docs/3.6/crud-operations)

> **Peringatan versi:** dokumentasi Backpack 3.6 disediakan karena kebutuhan kompatibilitas proyek. Versi ini sudah bukan versi terkini dan bergantung pada stack Laravel/PHP yang lama. Untuk proyek baru, gunakan versi Laravel dan Backpack yang masih mendapat security update. Untuk proyek existing, catat risiko, batas kompatibilitas, dan rencana upgrade.

## 2. Aturan naming PHP

### 2.1 File dan namespace

* File PHP non-class yang tidak digunakan untuk PSR-4 autoloading menggunakan `camelCase.php`, misalnya `registerRoutes.php`.
* File yang berisi class, interface, trait, atau enum dan di-autoload Composer/PSR-4 menggunakan `PascalCase.php`, sama dengan nama deklarasinya: `UserRepository.php`, `CreateUser.php`.
* Namespace mengikuti mapping PSR-4 dan case direktori proyek. Jangan mengubah kapitalisasi nama file class yang sudah di-autoload.
* File yang dibuat Artisan/Backpack atau dikenali oleh framework mengikuti nama hasil generator dan kontrak framework.
* File test menggunakan suffix `Test.php`, misalnya `CreateUserTest.php`.

### 2.2 Class, method, variable, dan constant

* Class/interface/trait/enum: `PascalCase`, singular dan deskriptif.
* Method dan function: `camelCase`, menggunakan kata kerja yang menjelaskan tindakan: `findUserById`, `createUser`.
* Variable dan property: `camelCase`: `$userId`, `$fullName`, `$databaseConnection`.
* Constant class: `UPPER_SNAKE_CASE`: `MAX_LOGIN_ATTEMPTS`.
* Parameter harus memiliki type declaration dan return type bila memungkinkan.
* Gunakan property/method visibility (`private`, `protected`, `public`) secara sadar. Jangan membuka API public jika hanya dipakai internal class.

```php
<?php

namespace App\Application\Users;

final class CreateUser
{
    public function __construct(
        private UserRepositoryInterface $userRepository,
    ) {
    }

    public function execute(string $fullName, string $email): User
    {
        // Business flow berada di application layer.
    }
}
```

### 2.3 Mengapa file class tidak camelCase?

Permintaan standar tim adalah `camelCase` untuk file PHP. Namun Composer PSR-4 menghubungkan namespace dengan direktori dan nama class dengan nama file. Untuk class yang di-autoload, `CreateUser.php` lebih aman dan sesuai standar daripada `createUser.php`. Karena itu:

* `camelCase.php`: file non-class/prosedural yang tidak menjadi target PSR-4.
* `PascalCase.php`: file class/interface/trait/enum yang menjadi target autoloading.

Pengecualian ini wajib dipertahankan agar autoloading berjalan konsisten di Linux yang case-sensitive.

## 3. Request, response, dan database mapping

* Default JSON API PHP menggunakan `camelCase`: `userId`, `fullName`, `createdAt`.
* Gunakan Form Request untuk validasi request pada Laravel.
* Gunakan API Resource/DTO untuk membentuk response; jangan mengembalikan Eloquent model mentah untuk semua endpoint.
* Gunakan `$fillable` atau `$guarded` secara eksplisit untuk mengendalikan mass assignment. Jangan memasukkan seluruh request body ke model tanpa allowlist.
* Nama kolom database mengikuti parent: `snake_case`, misalnya `user_id`, `full_name`, `created_at`.
* Eloquent menggunakan mapping/cast/relationship secara jelas jika nama attribute domain/API berbeda dengan kolom database.

```php
// app/Http/Requests/CreateUserRequest.php
public function rules(): array
{
    return [
        'fullName' => ['required', 'string', 'min:2', 'max:120'],
        'email' => ['required', 'email', 'max:254'],
    ];
}

// app/Http/Resources/UserResource.php
public function toArray($request): array
{
    return [
        'id' => $this->id,
        'fullName' => $this->full_name,
        'email' => $this->email,
        'createdAt' => $this->created_at?->toISOString(),
    ];
}
```

Jika API yang dibuat menjadi bagian dari kontrak lintas bahasa, serializer wajib mengikuti format yang ditetapkan OpenAPI, bukan otomatis mengikuti contoh `camelCase` di atas.

## 4. Struktur project Laravel dengan layered architecture

Laravel memiliki struktur default yang boleh diperluas. Berikut contoh struktur saat kebutuhan domain dan use case mulai berkembang:

```text
app/
├── Domain/
│   └── Users/
│       ├── Entities/
│       │   └── User.php
│       ├── Contracts/
│       │   └── UserRepositoryInterface.php
│       └── Exceptions/
│           └── UserAlreadyExistsException.php
├── Application/
│   └── Users/
│       ├── CreateUser.php
│       └── DTOs/
│           └── CreateUserData.php
├── Infrastructure/
│   └── Persistence/
│       └── Eloquent/
│           └── EloquentUserRepository.php
├── Http/
│   ├── Controllers/Api/V1/
│   │   └── UserController.php
│   ├── Requests/
│   │   └── CreateUserRequest.php
│   ├── Resources/
│   │   └── UserResource.php
│   └── Middleware/
├── Models/
│   └── User.php
└── Providers/
    └── RepositoryServiceProvider.php

database/
├── migrations/
├── factories/
└── seeders/
routes/
└── api.php
tests/
├── Unit/
└── Feature/
```

Panduan:

* Controller menerima request dan memanggil use case.
* Form Request memvalidasi bentuk/format input.
* Application class menjalankan use case.
* Domain menjaga invariant/aturan bisnis yang tidak bergantung pada HTTP/ORM.
* Repository interface diletakkan di layer yang membutuhkan kontrak; implementasi Eloquent berada di Infrastructure.
* Service provider/container mendaftarkan binding interface ke implementasi.
* Jangan membuat service class yang hanya meneruskan satu baris tanpa menambahkan orkestrasi atau batas tanggung jawab.
* Untuk aplikasi sederhana, gunakan struktur Laravel standar dan mulai memisahkan layer saat kompleksitas domain menuntutnya. Layering bukan alasan untuk membuat folder kosong atau abstraksi semu.

## 5. Implementasi Laravel

### 5.1 Controller dan route

* Gunakan route API dengan prefix versi, contoh `/v1/users`.
* Gunakan resource route bila sesuai dengan semantik resource.
* Controller tidak boleh menjadi tempat business logic panjang atau query database yang kompleks.
* Hindari route closure untuk business flow utama; arahkan ke controller agar mudah diuji dan ditinjau.

### 5.2 Validation dan response

* Gunakan Form Request untuk validasi request yang reusable atau memiliki aturan cukup banyak.
* Gunakan Rule object/custom validation rule untuk aturan validasi kompleks yang dapat digunakan ulang.
* Authorization tetap dilakukan melalui Policy/Gate atau application authorization; validasi bukan pengganti otorisasi.
* Gunakan API Resource untuk response contract dan mencegah field internal ikut terekspos.
* Tetapkan cara menangani validation exception dan domain exception secara terpusat.

### 5.3 Database dan transaksi

* Gunakan migration, factory, dan seeder untuk mengelola schema/data pengembangan.
* Gunakan `DB::transaction()` untuk operasi atomik yang mencakup beberapa perubahan.
* Jangan melakukan network request lambat saat transaksi DB sedang terbuka.
* Periksa eager loading untuk mencegah N+1 query.
* Gunakan queue untuk pekerjaan yang tidak harus selesai pada request saat itu.

### 5.4 Dependency injection

* Gunakan Laravel Service Container untuk constructor injection.
* Bind interface ke implementasi pada Service Provider.
* Jangan mengakses facade global di Domain jika dependency tersebut dapat diinjeksi melalui Application/Infrastructure.
* Dependency framework boleh digunakan di Presentation/Infrastructure; jaga Domain tetap independen.

## 6. Implementasi Backpack for Laravel 3.x

Backpack adalah lapisan admin/CRUD di atas Laravel. Jangan menjadikannya tempat seluruh business logic aplikasi.

* Satu CRUD Controller mewakili satu entity/resource dan mengikuti nama singular: `UserCrudController`, bukan `UsersCrudController`.
* Gunakan Form Request untuk validasi create/update.
* Route CRUD ditempatkan di file route Backpack yang ditetapkan versi proyek, umumnya `routes/backpack/custom.php` untuk konfigurasi custom route.
* CRUD operation/access harus diperiksa berdasarkan role/permission. Menyembunyikan tombol di UI saja bukan authorization.
* Controller CRUD mengatur konfigurasi operasi/administrasi; business flow yang dipakai banyak kanal sebaiknya ada di Application service/use case.
* Minimalkan publish/override view vendor. Lebih baik membuat custom field/column/button daripada menyalin dan mengubah file vendor yang menghambat upgrade.
* Gunakan generator Backpack, kemudian review file hasil generator agar naming, request validation, authorization, dan layering sesuai standar tim.
* Jangan mengubah file core Backpack/vendor secara langsung.

Contoh penamaan:

```text
app/Http/Controllers/Admin/UserCrudController.php
app/Http/Requests/CreateUserRequest.php
app/Http/Requests/UpdateUserRequest.php
app/Models/User.php
routes/backpack/custom.php
```

### Catatan pemeliharaan versi 3.x

Backpack 3.6 dokumentasinya menyebut kebutuhan stack lama (Laravel 5.8 dan PHP 7.1.3+), serta menyatakan versi tersebut bukan versi terbaru. Gunakan dokumentasi 3.6 hanya untuk memelihara aplikasi yang memang memakai Backpack 3.x. Jangan menganggap contoh API/fitur dari Backpack 7.x otomatis tersedia di versi 3.x.

## 7. Error handling, security, dan operasi

* Gunakan exception/domain error khusus untuk kondisi bisnis yang memang dapat ditangani.
* Centralize exception rendering; jangan menampilkan trace ke API production.
* Pastikan authorization diterapkan pada resource dan operasi Backpack.
* Gunakan Laravel authentication/authorization mechanism sesuai kebutuhan, dan jangan menganggap user login otomatis boleh mengakses semua resource.
* Simpan secret melalui environment/secret manager, bukan source code.
* Set timeout untuk HTTP client, queue worker, dan dependency eksternal.
* Queue job harus idempotent atau memiliki mekanisme mencegah pemrosesan ganda.
* Jalankan scheduler/queue worker sebagai process terkelola; siapkan graceful restart setelah deployment.
* Production dijalankan dengan konfigurasi production, debug dinonaktifkan, dependency dipasang sesuai lockfile, dan cache konfigurasi/route dikelola melalui pipeline.

## 8. Testing dan quality gate PHP/Laravel

* Unit test untuk Domain/Application tanpa bootstrapping HTTP penuh jika memungkinkan.
* Feature test untuk route, middleware, validation, authorization, database, dan response contract.
* Gunakan Pest atau PHPUnit sesuai standar repository.
* Gunakan factory dan database testing yang terisolasi.
* Jalankan formatter/linter seperti Laravel Pint/PHP_CodeSniffer sesuai tooling proyek.
* Jalankan static analysis (misalnya PHPStan/Larastan) pada level yang disepakati.
* Test CRUD Backpack untuk memastikan access control, validation, dan operasi data sesuai role.

Contoh command umum (sesuaikan tooling proyek):

```bash
php artisan test
./vendor/bin/pint --test
```

## 9. Contoh naming ringkas

| Keperluan | Nama yang dianjurkan |
|----|----|
| File non-class | `registerRoutes.php` |
| File class | `CreateUser.php` |
| Class | `UserRepository`, `UserController` |
| Method/function | `findUserById`, `createUser` |
| Variable/property | `$userId`, `$fullName` |
| Constant | `MAX_LOGIN_ATTEMPTS` |
| JSON field | `userId`, `fullName` |
| Database column | `user_id`, `full_name` |

\

