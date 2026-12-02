# SOP Perancangan Database


:::info
\
\
**Berlaku:** PostgreSQL, MariaDB, MySQL, SQLite

:::


---

## **Daftar Isi**


 1. **[Ringkasan](https://wiki.falahtech.com/doc/sop-perancangan-database-rdbms-p86i4483XV#h-1-ringkasan)**
 2. **[Langkah Kerja](https://wiki.falahtech.com/doc/sop-perancangan-database-rdbms-p86i4483XV#h-2-langkah-kerja)**
 3. **[Aturan 1 — Tabel Sesuai Objeknya](https://wiki.falahtech.com/doc/sop-perancangan-database-rdbms-p86i4483XV#h-3-aturan-1-—-tabel-sesuai-objeknya)**
 4. **[Aturan 2 — Nama Kolom Jelas dan Tidak Ambigu](https://wiki.falahtech.com/doc/sop-perancangan-database-rdbms-p86i4483XV#h-4-aturan-2-—-nama-kolom-jelas-dan-tidak-ambigu)**
 5. **[Aturan 3 — Setiap Kolom Memiliki Index](https://wiki.falahtech.com/doc/sop-perancangan-database-rdbms-p86i4483XV#h-5-aturan-3-—-setiap-kolom-memiliki-index)**
 6. **[Aturan 4 — Relasi dengan Foreign Key yang Jelas](https://wiki.falahtech.com/doc/sop-perancangan-database-rdbms-p86i4483XV#h-6-aturan-4-—-relasi-dengan-foreign-key-yang-jelas)**
 7. **[Aturan 5 — Tipe Data](https://wiki.falahtech.com/doc/sop-perancangan-database-rdbms-p86i4483XV#h-7-aturan-5-—-tipe-data)**
 8. **[Checklist Validasi](https://wiki.falahtech.com/doc/sop-perancangan-database-rdbms-p86i4483XV#h-8-checklist-validasi)**
 9. **[Contoh Skema](https://wiki.falahtech.com/doc/sop-perancangan-database-rdbms-p86i4483XV#h-9-contoh-skema)**
10. **[Batasan Teknis Database](https://wiki.falahtech.com/doc/sop-perancangan-database-rdbms-p86i4483XV#h-10-batasan-teknis-database)**
11. **[Referensi](https://wiki.falahtech.com/doc/sop-perancangan-database-rdbms-p86i4483XV#h-11-referensi-dokumentasi-resmi)**


---

## 1. Ringkasan

| No | Aturan | Isi |
|----|----|----|
| 1 | Tabel sesuai objek | Setiap data masuk ke tabel sesuai objeknya. Contoh: siswa dan wi yang punya username dan password → data login masuk ke tabel `users`. |
| 2 | Nama kolom jelas | Nama kolom harus jelas dan tidak ambigu. |
| 3 | Index | Setiap kolom memiliki index untuk mempercepat query. |
| 4 | Relasi | Tabel yang berelasi memakai foreign key yang jelas dan jenis relasinya yang sudah disepakati: **has one**, **has many**, atau **many to many**. |
| 5 | Deskripsi & URL | Wajib `TEXT`. `VARCHAR(255)` dan `CHAR(255)` **ditolak**. Saran pengganti: `JSONB` (PostgreSQL), `JSON` (MariaDB, MySQL). |
| 6 | Angka & kalkulasi | Bilangan bulat → `INTEGER`. Ada angka desimal → floating (`FLOAT`). |
| 7 | Username, password, fullname, gender | String: `VARCHAR` / `CHAR`. |
| 8 | JSON, metadata, data abstrak | `JSONB` (PostgreSQL), `JSON` (MySQL, MariaDB). |


---

## 2. Langkah Kerja

| Langkah | Kegiatan | Acuan |
|----|----|----|
| 1 | Tentukan objek dan buat tabel sesuai objeknya. | [Aturan 1](#3-aturan-1--tabel-sesuai-objeknya) |
| 2 | Beri nama setiap kolom dengan jelas. | [Aturan 2](#4-aturan-2--nama-kolom-jelas-dan-tidak-ambigu) |
| 3 | Tentukan tipe data setiap kolom. | [Aturan 5](#7-aturan-5--tipe-data) |
| 4 | Tentukan relasi antar tabel dan foreign key-nya. | [Aturan 4](#6-aturan-4--relasi-dengan-foreign-key-yang-jelas) |
| 5 | Buat index untuk setiap kolom. | [Aturan 3](#5-aturan-3--setiap-kolom-memiliki-index) |
| 6 | Cek dengan checklist. Semua poin wajib lolos. | [Checklist](#8-checklist-validasi) |


---

## 3. Aturan 1 — Tabel Sesuai Objeknya

Setiap tabel dibuat sesuai objek yang disimpannya.

**Contoh kasus:** diminta tabel siswa dan wali, keduanya punya username dan password.

Username dan password adalah data milik objek **pengguna (akun)**. Maka data tersebut masuk ke tabel `users`, bukan ditulis ulang di tabel siswa dan tabel wali.

**❌ Salah** — username dan password ada di dua tabel:

```text
students  : id, username, password, full_name
guardians : id, username, password, full_name
```

**✅ Benar** — username dan password hanya ada di tabel `users`:

```text
users     : id, username, password
students  : id, user_id, full_name, gender
guardians : id, user_id, full_name, gender
```


---

## 4. Aturan 2 — Nama Kolom Jelas dan Tidak Ambigu

Nama kolom harus langsung menjelaskan isinya.

| ✅ Jelas | ❌ Ambigu |
|----|----|
| `full_name` | `name2`, `nm` |
| `description` | `desc`, `ket` |
| `image_url` | `img`, `link` |
| `quantity` | `qty2`, `num` |
| `user_id` | `uid`, `user` |
| `meta_data` | `data`, `info`, `value` |


---

## 5. Aturan 3 — Setiap Kolom Memiliki Index

Setiap kolom dibuatkan index untuk mempercepat query SQL.

| Kolom | Index |
|----|----|
| Primary key (`id`) | Otomatis dari `PRIMARY KEY` |
| Kolom yang nilainya tidak boleh sama (contoh: `username`) | `UNIQUE` |
| Foreign key (`*_id`) | `INDEX` |
| Kolom lainnya | `INDEX` |

Contoh:

```sql
CREATE INDEX idx_students_full_name ON students (full_name);
CREATE UNIQUE INDEX uq_users_username ON users (username);
```

> Ada batasan dari database untuk index pada kolom `TEXT` dan `JSON`. Lihat [Batasan Teknis](https://wiki.falahtech.com/doc/sop-perancangan-database-p86i4483XV#h-10-batasan-teknis-database).


---

## 6. Aturan 4 — Relasi dengan Foreign Key yang Jelas

Sebelum membuat foreign key, **sepakati dulu jenis relasinya**.

| Jenis | Arti | Letak foreign key | Contoh |
|----|----|----|----|
| **Has One** (1 : 1) | Satu data punya tepat satu data lain | Di tabel anak, kolom FK diberi `UNIQUE` | 1 `users` punya 1 `students` |
| **Has Many** (1 : N) | Satu data punya banyak data lain | Di tabel yang "banyak" | 1 `guardians` punya banyak `students` |
| **Many to Many** (N : N) | Banyak data terhubung ke banyak data | Di tabel penghubung yang berisi 2 FK | `students` ↔ `courses` lewat `course_student` |

Foreign key ditulis jelas dengan `FOREIGN KEY ... REFERENCES ...`, dan nama kolomnya menunjukkan tabel yang dirujuk (`user_id` → `users`, `guardian_id` → `guardians`).

### Has One

```sql
user_id BIGINT NOT NULL UNIQUE,
FOREIGN KEY (user_id) REFERENCES users (id)
```

### Has Many

```sql
guardian_id BIGINT,
FOREIGN KEY (guardian_id) REFERENCES guardians (id)
```

### Many to Many

```sql
CREATE TABLE course_student (
    id         BIGINT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    course_id  BIGINT NOT NULL,
    FOREIGN KEY (student_id) REFERENCES students (id),
    FOREIGN KEY (course_id)  REFERENCES courses (id)
);
```


---

## 7. Aturan 5 — Tipe Data

### 7.1 Tabel ringkas

| Kebutuhan kolom | PostgreSQL | MySQL / MariaDB | SQLite |
|----|----|----|----|
| Deskripsi, URL | `TEXT` | `TEXT` | `TEXT` |
| Bilangan bulat | `INTEGER` | `INTEGER` | `INTEGER` |
| Angka desimal (kalkulasi) | `FLOAT` | `FLOAT` | `REAL` |
| Username, password, fullname, gender | `VARCHAR` / `CHAR` | `VARCHAR` / `CHAR` | `TEXT` \* |
| JSON, metadata, data abstrak | `JSONB` | `JSON` | `TEXT` \* |

\* SQLite tidak punya tipe `VARCHAR`/`CHAR` dan `JSON` yang terpisah. Lihat [Batasan Teknis](#10-batasan-teknis-database).

### 7.2 Deskripsi dan URL

Kolom untuk **deskripsi** dan **URL** wajib memakai `TEXT`.

| Tipe yang diusulkan | Status | Tindakan |
|----|----|----|
| `TEXT` | ✅ Diterima | — |
| `VARCHAR(255)` | ❌ Ditolak — jangan disarankan | Ganti ke `TEXT`, atau `JSONB` (PostgreSQL) / `JSON` (MariaDB, MySQL) |
| `CHAR(255)` | ❌ Ditolak — jangan disarankan | Ganti ke `TEXT`, atau `JSONB` (PostgreSQL) / `JSON` (MariaDB, MySQL) |

```sql
-- ❌ Ditolak
description VARCHAR(255),
image_url   CHAR(255),

-- ✅ Diterima
description TEXT,
image_url   TEXT,
```

### 7.3 Angka dan kalkulasi

| Jenis angka | Tipe data | Contoh kolom |
|----|----|----|
| Bilangan bulat | `INTEGER` | `quantity`, `stock`, `age` |
| Ada angka desimal dalam kalkulasi | Floating (`FLOAT`) | `average_score`, `weight` |

* Jika angkanya selalu bulat, **wajib** `INTEGER`.
* Jika kalkulasinya memakai angka desimal, pakai floating.

### 7.4 Username, password, fullname, gender

Wajib memakai tipe string: `VARCHAR` atau `CHAR`.

```sql
username  VARCHAR(50),
password  VARCHAR(255),
full_name VARCHAR(150),
gender    CHAR(1),
```

### 7.5 JSON, metadata lengkap, data abstrak

| Database | Tipe data |
|----|----|
| PostgreSQL | `JSONB` |
| MySQL | `JSON` |
| MariaDB | `JSON` |


---

## 8. Checklist Validasi

Satu poin gagal = skema ditolak sampai diperbaiki.

### A. Tabel

- [ ] Setiap tabel sesuai objeknya.
- [ ] Username dan password hanya ada di tabel `users`.

### B. Nama kolom

- [ ] Setiap nama kolom jelas dan tidak ambigu.

### C. Index

- [ ] Setiap kolom memiliki index.

### D. Relasi

- [ ] Jenis relasi sudah disepakati: has one, has many, atau many to many.
- [ ] Setiap relasi memakai `FOREIGN KEY ... REFERENCES ...` yang jelas.
- [ ] Has one: kolom FK diberi `UNIQUE`.
- [ ] Many to many: memakai tabel penghubung dengan 2 FK.

### E. Tipe data

- [ ] Deskripsi memakai `TEXT`.
- [ ] URL memakai `TEXT`.
- [ ] **Tidak ada** `VARCHAR(255)` atau `CHAR(255)` untuk deskripsi atau URL. Jika ada → tolak, sarankan `TEXT` atau `JSONB` (PostgreSQL) / `JSON` (MariaDB, MySQL).
- [ ] Angka bulat memakai `INTEGER`.
- [ ] Angka desimal dalam kalkulasi memakai floating.
- [ ] Username, password, fullname, gender memakai `VARCHAR` / `CHAR`.
- [ ] JSON, metadata, data abstrak memakai `JSONB` (PostgreSQL) / `JSON` (MySQL, MariaDB).


---

## 9. Contoh Skema

Studi kasus: siswa dan wali yang punya username dan password, serta siswa yang mengambil banyak mata pelajaran.

**Relasi:**

```text
users     1 ── 1  students        (has one)
users     1 ── 1  guardians       (has one)
guardians 1 ── N  students        (has many)
students  N ── N  courses         (many to many, lewat course_student)
```

### 9.1 PostgreSQL

```sql
CREATE TABLE users (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username VARCHAR(50)  NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    metadata JSONB
);
CREATE INDEX idx_users_password ON users (password);
CREATE INDEX idx_users_metadata ON users (metadata);

CREATE TABLE guardians (
    id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id   BIGINT       NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    gender    CHAR(1)      NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id)
);
CREATE INDEX idx_guardians_full_name ON guardians (full_name);
CREATE INDEX idx_guardians_gender    ON guardians (gender);

CREATE TABLE students (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id           BIGINT       NOT NULL UNIQUE,
    guardian_id       BIGINT,
    full_name         VARCHAR(150) NOT NULL,
    gender            CHAR(1)      NOT NULL,
    profile_photo_url TEXT,
    average_score     FLOAT,
    FOREIGN KEY (user_id)     REFERENCES users (id),
    FOREIGN KEY (guardian_id) REFERENCES guardians (id)
);
CREATE INDEX idx_students_guardian_id       ON students (guardian_id);
CREATE INDEX idx_students_full_name         ON students (full_name);
CREATE INDEX idx_students_gender            ON students (gender);
CREATE INDEX idx_students_profile_photo_url ON students (profile_photo_url);
CREATE INDEX idx_students_average_score     ON students (average_score);

CREATE TABLE courses (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title       VARCHAR(150) NOT NULL,
    description TEXT,
    total_hours INTEGER      NOT NULL,
    attributes  JSONB
);
CREATE INDEX idx_courses_title       ON courses (title);
CREATE INDEX idx_courses_description ON courses (description);
CREATE INDEX idx_courses_total_hours ON courses (total_hours);
CREATE INDEX idx_courses_attributes  ON courses (attributes);

CREATE TABLE course_student (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id BIGINT NOT NULL,
    course_id  BIGINT NOT NULL,
    FOREIGN KEY (student_id) REFERENCES students (id),
    FOREIGN KEY (course_id)  REFERENCES courses (id)
);
CREATE INDEX idx_course_student_student_id ON course_student (student_id);
CREATE INDEX idx_course_student_course_id  ON course_student (course_id);
```

### 9.2 MySQL / MariaDB (tabel `courses`)

```sql
CREATE TABLE courses (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    title       VARCHAR(150) NOT NULL,
    description TEXT,
    total_hours INTEGER      NOT NULL,
    attributes  JSON,
    INDEX idx_courses_title (title),
    INDEX idx_courses_description (description(255)),
    INDEX idx_courses_total_hours (total_hours)
);
```

> `attributes JSON` tidak bisa di-index langsung di MySQL. Lihat [Batasan Teknis](#10-batasan-teknis-database).


---

## 10. Batasan Teknis Database

Bagian ini bukan aturan tambahan. Isinya batasan dari database itu sendiri yang membuat aturan di atas harus ditulis sedikit berbeda.

| Database | Batasan | Dampak ke aturan |
|----|----|----|
| SQLite | Tidak punya tipe `VARCHAR`, `CHAR`, `JSON`, `JSONB` terpisah. Semua disimpan sebagai `TEXT`. | Aturan 5: username, password, fullname, gender, dan JSON di SQLite memakai `TEXT`. |
| SQLite | Foreign key tidak aktif secara default. | Aturan 4: jalankan `PRAGMA foreign_keys = ON;` agar foreign key berlaku. |
| MySQL / MariaDB | Index pada kolom `TEXT` wajib menyebut panjang prefix, contoh `description(255)`. Ini panjang index, **bukan** tipe kolom. | Aturan 3: index kolom `TEXT` ditulis dengan prefix. |
| MySQL | Kolom `JSON` tidak bisa di-index langsung. | Aturan 3: kolom `JSON` di MySQL tidak bisa memenuhi "setiap kolom memiliki index". |
| PostgreSQL | Index biasa pada kolom `TEXT` gagal jika isi satu baris lebih dari ±2.700 byte. | Aturan 3: deskripsi yang sangat panjang bisa gagal disimpan jika kolomnya di-index. |

## 11. Referensi Dokumentasi Resmi

### PostgreSQL

| Topik | Dipakai di | Link |
|----|----|----|
| Tipe string (`VARCHAR`, `CHAR`, `TEXT`) | Aturan 5 | <https://www.postgresql.org/docs/current/datatype-character.html> |
| Tipe angka (`INTEGER`, `FLOAT`) | Aturan 5 | <https://www.postgresql.org/docs/current/datatype-numeric.html> |
| Tipe `JSON` / `JSONB` | Aturan 5 | <https://www.postgresql.org/docs/current/datatype-json.html> |
| `CREATE INDEX` | Aturan 3 | <https://www.postgresql.org/docs/current/sql-createindex.html> |
| Constraint & foreign key | Aturan 4 | <https://www.postgresql.org/docs/current/ddl-constraints.html> |

### MySQL (8.4)

| Topik | Dipakai di | Link |
|----|----|----|
| Tipe string (`VARCHAR`, `CHAR`) | Aturan 5 | <https://dev.mysql.com/doc/refman/8.4/en/string-types.html> |
| Tipe `TEXT` | Aturan 5 | <https://dev.mysql.com/doc/refman/8.4/en/blob.html> |
| Tipe angka (`INTEGER`, `FLOAT`) | Aturan 5 | <https://dev.mysql.com/doc/refman/8.4/en/numeric-types.html> |
| Tipe `JSON` | Aturan 5 | <https://dev.mysql.com/doc/refman/8.4/en/json.html> |
| `CREATE INDEX` | Aturan 3 | <https://dev.mysql.com/doc/refman/8.4/en/create-index.html> |
| Foreign key | Aturan 4 | <https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html> |

### MariaDB

| Topik | Dipakai di | Link |
|----|----|----|
| Tipe `VARCHAR` | Aturan 5 | <https://mariadb.com/docs/server/reference/data-types/string-data-types/varchar> |
| Tipe `TEXT` | Aturan 5 | <https://mariadb.com/docs/server/reference/data-types/string-data-types/text> |
| Tipe `INT` | Aturan 5 | <https://mariadb.com/docs/server/reference/data-types/numeric-data-types/int> |
| Tipe `FLOAT` | Aturan 5 | <https://mariadb.com/docs/server/reference/data-types/numeric-data-types/float> |
| Tipe `JSON` | Aturan 5 | <https://mariadb.com/docs/server/reference/data-types/string-data-types/json> |
| `CREATE INDEX` | Aturan 3 | <https://mariadb.com/docs/server/reference/sql-statements/data-definition/create/create-index> |
| Foreign key | Aturan 4 | <https://mariadb.com/docs/server/ha-and-performance/optimization-and-tuning/optimization-and-indexes/foreign-keys> |

### SQLite

| Topik | Dipakai di | Link |
|----|----|----|
| Tipe data | Aturan 5 | <https://www.sqlite.org/datatype3.html> |
| Fungsi JSON | Aturan 5 | <https://www.sqlite.org/json1.html> |
| `CREATE INDEX` | Aturan 3 | <https://www.sqlite.org/lang_createindex.html> |
| Foreign key | Aturan 4 | <https://www.sqlite.org/foreignkeys.html> |

\

