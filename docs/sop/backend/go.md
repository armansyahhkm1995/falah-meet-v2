# Go + Gin

> Dokumen ini adalah turunan dari [Parent SOP — Backend Engineering Common Standard](../00-parent/SOP-COMMON.md). Semua aturan parent berlaku kecuali bagian ini menyatakan pengecualian teknis secara eksplisit.

## 1. Ruang lingkup dan referensi

Digunakan untuk backend service/API yang ditulis dengan Go dan menggunakan Gin sebagai HTTP framework.

Referensi resmi:

* [Go Documentation](https://go.dev/doc/)
* [Effective Go](https://go.dev/doc/effective_go)
* [Organizing a Go module](https://go.dev/doc/modules/layout)
* [Go Code Review Comments](https://go.dev/wiki/CodeReviewComments)
* [Go Testing](https://go.dev/doc/tutorial/add-a-test)
* [Gin Documentation](https://gin-gonic.com/en/docs/)
* [Gin Binding and Validation](https://gin-gonic.com/en/docs/binding/)
* [Gin Middleware](https://gin-gonic.com/en/docs/middleware/using-middleware/)

## 2. Aturan naming Go

### 2.1 File, folder, dan package

* File Go menggunakan `snake_case.go` sesuai standar tim: `user_handler.go`, `create_user.go`, `postgres_user_repository.go`.
* Nama package menggunakan huruf kecil, singkat, dan mudah dimengerti. Hindari underscore dan mixedCaps pada package name karena mengikuti idiom Go.
* Nama direktori sebaiknya menjadi nama package-nya.
* Jangan membuat package bernama `utils`, `common`, atau `helpers` yang mengumpulkan fungsi tidak berhubungan.
* File test menggunakan suffix `_test.go`, misalnya `user_handler_test.go`.

### 2.2 Variable dan function

* Variable lokal dan identifier internal mengikuti permintaan standar tim: `snake_case`, misalnya `user_id`, `created_at`, `database_connection`.
* Function/method internal (unexported) menggunakan `snake_case`, misalnya `find_user_by_id`.
* **Pengecualian bahasa Go:** function, method, type, dan field yang harus diakses dari package lain wajib diawali huruf kapital. Gunakan `PascalCase`/`MixedCaps`, misalnya `FindUserByID`, bukan `find_user_by_id`. Go tidak mendukung identifier exported dengan underscore di antara kata sebagai konvensi yang valid untuk akses package.
* Hindari prefix `Get` untuk accessor sederhana jika nama property/method sudah jelas; gunakan nama sesuai makna dan idiom Go.
* Jangan gunakan nama satu huruf di luar scope sangat pendek (seperti index loop) atau nama receiver yang tidak relevan.

```go
package user

import (
    "context"
    "time"
)

// User merupakan data domain pengguna.
type User struct {
    ID        string `json:"id" gorm:"column:id"`
    FullName  string `json:"full_name" gorm:"column:full_name"`
    Email     string `json:"email" gorm:"column:email"`
    created_at time.Time
}

// FindByID adalah kontrak publik yang dapat dipanggil package lain.
func FindByID(ctx context.Context, user_id string) (*User, error) {
    return find_user_by_id(ctx, user_id)
}

func find_user_by_id(ctx context.Context, user_id string) (*User, error) {
    // Implementasi internal.
    return nil, nil
}
```

> Catatan: contoh `created_at` pada struct hanya valid sebagai field internal. Field yang perlu diserialisasi atau diakses package lain harus menggunakan exported field `PascalCase`; tag JSON menentukan nama field wire. Jangan membuat field exported dengan `snake_case` karena tidak dapat diakses dari package lain.

### 2.3 Type, struct, interface, dan constant

* `struct`, interface, dan type alias menggunakan `PascalCase`: `User`, `UserRepository`, `CreateUserInput`.
* Nama type singular jika mewakili satu entitas.
* Interface sebaiknya mendeskripsikan perilaku dan, bila sesuai, memakai akhiran `-er`: `Reader`, `UserFinder`. Hindari interface besar dengan terlalu banyak method yang tidak selalu dibutuhkan.
* Constant internal mengikuti gaya identifier Go; constant exported menggunakan `PascalCase`. Untuk nilai konfigurasi environment, nama key tetap `UPPER_SNAKE_CASE`.
* Nama receiver method gunakan receiver pendek dan konsisten, misalnya `(u *User) IsActive()`.

## 3. JSON, validation, dan database mapping

* Default payload API Go menggunakan `snake_case` sesuai permintaan standar tim.
* Gunakan struct khusus request/response agar model database tidak terekspos langsung.
* Gunakan `json` tags secara eksplisit: `json:"full_name"`.
* Gunakan `binding` tags Gin untuk validasi bentuk input. Untuk response error yang konsisten, utamakan `ShouldBind`/`ShouldBindJSON` lalu terjemahkan error ke format parent SOP, bukan membiarkan handler Gin menentukan response yang berbeda-beda.
* Validasi invariant bisnis tetap dilakukan di application/domain, bukan hanya dari tag.
* Bila menggunakan GORM, mapping nama kolom harus eksplisit atau diuji agar sesuai standar database `snake_case` parent. Jangan mengandalkan default naming tanpa memeriksa hasil schema.

```go
type CreateUserRequest struct {
    FullName string `json:"full_name" binding:"required,min=2,max=120"`
    Email    string `json:"email" binding:"required,email,max=254"`
}

type UserResponse struct {
    ID        string `json:"id"`
    FullName  string `json:"full_name"`
    Email     string `json:"email"`
    CreatedAt string `json:"created_at"`
}
```

Jika API harus berkomunikasi dengan service yang kontraknya `camelCase`, mapping dilakukan pada DTO/serializer; jangan mengubah nama variable internal menjadi `camelCase` hanya demi kontrak tersebut.

## 4. Struktur project yang direkomendasikan

Struktur berikut cocok untuk service API ukuran kecil sampai menengah. Sesuaikan jumlah package dengan kompleksitas nyata.

```text
project-root/
├── cmd/
│   └── api/
│       └── main.go
├── internal/
│   ├── bootstrap/
│   │   └── app.go
│   ├── config/
│   │   └── config.go
│   ├── delivery/
│   │   └── http/
│   │       ├── middleware/
│   │       │   └── request_id.go
│   │       ├── handler/
│   │       │   └── user_handler.go
│   │       ├── request/
│   │       │   └── create_user_request.go
│   │       ├── response/
│   │       │   └── user_response.go
│   │       └── router.go
│   ├── application/
│   │   └── user/
│   │       └── create_user.go
│   ├── domain/
│   │   └── user/
│   │       ├── entity.go
│   │       ├── repository.go
│   │       └── errors.go
│   └── infrastructure/
│       └── persistence/
│           └── postgres/
│               └── user_repository.go
├── migrations/
├── tests/
├── go.mod
├── go.sum
└── README.md
```

* `cmd/` adalah entry point binary.
* `internal/` menampung implementasi yang tidak dimaksudkan untuk di-import oleh module lain.
* Handler hanya menerjemahkan HTTP ke input use case dan output use case ke HTTP.
* Application mengatur alur use case dan transaksi.
* Domain menyimpan aturan bisnis inti dan interface/port.
* Infrastructure mengimplementasikan akses database, cache, queue, storage, dan service eksternal.

Gunakan package `internal` sesuai rekomendasi dokumentasi Go untuk menjaga package internal tidak digunakan oleh module luar.

## 5. Implementasi Gin

### 5.1 Router dan handler

* Pisahkan registrasi route dari implementasi handler.
* Kelompokkan route berdasarkan versi dan resource: `/v1/users`, `/v1/roles`.
* Gunakan middleware untuk concern lintas route seperti request ID, logging, recovery, authentication, authorization, dan rate limit.
* Perhatikan urutan middleware. Middleware yang tidak mengakhiri request harus meneruskan alur dengan `c.Next()`.
* Jangan menaruh query database atau business rule langsung di callback route.

### 5.2 Binding dan validation

* Gunakan `ShouldBind`, `ShouldBindJSON`, atau varian yang sesuai ketika aplikasi harus mengatur response validation sendiri.
* Gunakan `Bind` hanya bila perilaku abort/status bawaan memang sesuai dengan response contract proyek.
* Pastikan tag `json` dan `binding` konsisten.
* Periksa field yang tidak boleh diterima client dan jangan melakukan update semua field berdasarkan body tanpa allowlist.

### 5.3 Context dan concurrency

* Operasi request-aware menerima `context.Context` sebagai parameter pertama.
* Teruskan context ke query database dan outbound request agar cancellation dan deadline bekerja.
* Jangan menyimpan `gin.Context` untuk digunakan setelah request selesai atau di goroutine tanpa menyalin data yang diperlukan dengan benar.
* Jangan membuat goroutine tanpa lifecycle, batas concurrency, dan penanganan error yang jelas.

### 5.4 Error handling

* Buat satu translator dari application/domain error ke HTTP status dan response schema.
* Gunakan `%w` saat membungkus error agar `errors.Is`/`errors.As` tetap bisa digunakan.
* Hindari membandingkan `err.Error()` untuk menentukan kategori error.
* Recovery middleware menangani panic yang tidak diharapkan, tetapi panic bukan mekanisme normal untuk business error.

## 6. Dependency injection dan persistence

* Inject dependency saat bootstrap, bukan membuat koneksi database baru di setiap handler.
* Repository interface diletakkan pada layer yang membutuhkan kontrak tersebut.
* Implementasi PostgreSQL/MySQL/Redis/RabbitMQ diletakkan di Infrastructure.
* Gunakan connection pool dan konfigurasi timeout yang masuk akal.
* Transaksi dikendalikan pada use case atau transaction boundary yang terdefinisi.
* Jangan mengembalikan object ORM mentah sebagai API response.

## 7. Testing dan quality gate Go

Minimal jalankan:

```bash
gofmt -w .
go vet ./...
go test ./...
```

Rekomendasi tambahan: static analysis/lint, race detector untuk area concurrent (`go test -race ./...`), integration test terhadap database/queue, dan benchmark untuk jalur yang kritis. Unit test domain/use case harus dapat dijalankan tanpa server Gin atau database sungguhan.

## 8. Operasional

* Jalankan HTTP server dengan read/write/idle timeout yang sesuai.
* Tangani SIGTERM/SIGINT dan lakukan graceful shutdown.
* Log dalam bentuk structured log dan sertakan request/trace ID.
* Jangan mencetak secret atau seluruh request body sensitif.
* Gunakan health/readiness endpoint yang mencerminkan kondisi dependency wajib.
* Build binary/container secara reproducible dan gunakan image minimal yang masih dapat dioperasikan.

## 9. Contoh naming ringkas

| Keperluan | Nama yang dianjurkan |
|----|----|
| File handler | `user_handler.go` |
| File use case | `create_user.go` |
| File repository | `postgres_user_repository.go` |
| Package | `user`, `http`, `postgres` |
| Variable lokal | `user_id`, `full_name` |
| Function internal | `find_user_by_id` |
| Function exported | `FindUserByID` |
| Type | `User`, `CreateUserInput` |
| JSON field | `user_id`, `full_name` |

\

