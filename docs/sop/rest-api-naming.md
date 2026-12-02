# SOP Naming Convention RESTful API


| Item | Keterangan |
|----|----|
| Tujuan | Menyamakan cara penamaan endpoint, pemakaian HTTP method, format response, dan HTTP status code |
| Berlaku untuk | Semua backend engineer yang membuat atau mengubah endpoint REST API |
| Referensi utama | [restfulapi.net/resource-naming](https://restfulapi.net/resource-naming/), [restfulapi.net/json](https://restfulapi.net/json/) |


---

## 1. Prinsip Dasar

Endpoint menunjuk ke **objek (resource)**, bukan ke **aksi**. Aksinya ditentukan oleh **HTTP method**.

> Sumber: *"a thing (noun) instead of referring to an action (verb)"* — restfulapi.net/resource-naming


---

## 2. Aturan Penamaan

| No | Aturan | Benar | Salah |
|----|----|----|----|
| 1 | Pakai kata benda (nama objek), bukan kata kerja | `/users` | `/get-users`, `/get-all-users`, `/pengguna-get` |
| 2 | Collection pakai bentuk jamak (plural) | `/users` | `/user` |
| 3 | Satu data pakai id setelah collection | `/users/:id` | `/user-detail?id=1` |
| 4 | Data berelasi pakai garis miring `/` sesuai hierarki | `/contents/:id/assets` | `/get-assets-by-content/:id` |
| 5 | Jangan tambah kata penjelas tipe data | `/users` | `/users/collection`, `/users/pagination` |
| 6 | Huruf kecil semua | `/managed-devices` | `/Managed-Devices` |
| 7 | Pisahkan kata dengan tanda hubung `-` | `/managed-devices` | `/managed_devices`, `/managedDevices`, `/manageddevices` |
| 8 | Tanpa garis miring di akhir | `/users` | `/users/` |
| 9 | Tanpa ekstensi file (pakai header `Content-Type`) | `/users` | `/users.json`, `/users.xml` |
| 10 | Filter, sorting, dan pagination lewat query parameter | `/users?status=active&sort=name` | `/users/active`, `/users/sort-by-name` |
| 11 | Jangan pakai nama CRUD di URL | `DELETE /users/:id` | `/users/:id/delete` |

### Contoh Endpoint Berelasi

| Kebutuhan | Endpoint |
|----|----|
| Semua asset milik satu content | `GET /contents/:id/assets` |
| Satu asset tertentu milik satu content | `GET /contents/:id/assets/:assetId` |
| Tambah asset ke satu content | `POST /contents/:id/assets` |


---

## 3. HTTP Method

| Method | Fungsi | Contoh |
|----|----|----|
| `GET` | Ambil data (collection atau satu data) | `GET /users`, `GET /users/:id` |
| `POST` | Buat data baru | `POST /users` |
| `PUT` | Ubah / ganti data | `PUT /users/:id` |
| `DELETE` | Hapus data | `DELETE /users/:id` |
| `HEAD` | Sama seperti `GET`, tapi hanya mengembalikan header (tanpa body) | `HEAD /users/:id` |
| `OPTIONS` | Melihat method apa saja yang didukung endpoint | `OPTIONS /users` |

**Pola lengkap untuk satu resource:**

```
GET     /users          → ambil semua user
POST    /users          → buat user baru
GET     /users/:id      → ambil satu user
PUT     /users/:id      → ubah user
DELETE  /users/:id      → hapus user
```


---

## 4. Format Response (JSON)

Aturan umum:

* Response harus **JSON yang valid**.
* JSON **tidak boleh ada komentar** (`//` atau `/* */`), karena parser yang ketat akan menolaknya.
* Data list dikirim sebagai **array of object**.

> Catatan: halaman restfulapi.net/json tidak memberi format khusus untuk pagination. Halaman resource-naming hanya menyatakan pagination dikirim lewat **query parameter**. Nama parameter dan bentuk `meta` di bawah adalah **standar tim** agar seragam.

### 4.1 Collection (tanpa pagination)

```
GET /users
```

```json
{
  "data": [
    { "id": 1, "name": "Andi" },
    { "id": 2, "name": "Budi" }
  ]
}
```

### 4.2 Collection dengan Pagination

Endpoint tetap sama, cukup tambah query parameter:

```
GET /users?page=1&limit=10
```

```json
{
  "data": [
    { "id": 1, "name": "Andi" },
    { "id": 2, "name": "Budi" }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total_data": 2,
    "total_page": 1
  }
}
```

### 4.3 Satu Data

```
GET /users/1
```

```json
{
  "data": { "id": 1, "name": "Andi" }
}
```

### 4.4 Error

```json
{
  "error": {
    "code": 403,
    "message": "Forbidden"
  }
}
```


---

## 5. HTTP Status Code

Pakai status code sesuai kondisinya dan **selalu konsisten** di semua endpoint.

| Code | Arti | Kapan dipakai |
|----|----|----|
| `200` | OK | Request berhasil (`GET`, `PUT`, `DELETE`) |
| `201` | Created | Data berhasil dibuat (`POST`) |
| `400` | Bad Request | Input dari client salah / tidak valid |
| `401` | Unauthorized | Belum login / token tidak valid |
| `403` | Forbidden | Sudah login, tapi tidak punya akses |
| `404` | Not Found | Data atau endpoint tidak ditemukan |
| `500` | Internal Server Error | Terjadi kesalahan di server |


---

## 6. Checklist Sebelum Merge

- [ ] Endpoint memakai nama objek jamak (`/users`), tanpa kata kerja
- [ ] Data berelasi memakai pola `/parent/:id/child`
- [ ] Tidak ada `/collection`, `/pagination`, atau nama CRUD di URL
- [ ] Huruf kecil, pakai `-`, tanpa `/` di akhir, tanpa ekstensi file
- [ ] HTTP method sesuai fungsi
- [ ] Filter, sort, dan pagination lewat query parameter
- [ ] Response JSON valid dan mengikuti format di bagian 4
- [ ] HTTP status code sesuai tabel di bagian 5


---

## 7. Referensi Resmi

* REST API Resource Naming Guide — https://restfulapi.net/resource-naming/
* JSON — https://restfulapi.net/json/

\

