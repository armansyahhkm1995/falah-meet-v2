# RDBMS


:::info
 Repositori ini berisi SOP untuk merancang database relasional.

:::

## Isi

| File | Isi |
|----|----|
| [sop database](https://wiki.falahtech.com/doc/sop-perancangan-database-rdbms-p86i4483XV) | SOP lengkap: langkah kerja, aturan, checklist validasi, dan contoh skema. |

## Database yang didukung

PostgreSQL, MySQL, MariaDB, SQLite.

## Aturan utama


1. **Tabel sesuai objeknya.** Siswa dan wali yang punya username dan password → data login masuk ke tabel `users`.
2. **Nama kolom jelas** dan tidak ambigu.
3. **Setiap kolom memiliki index.**
4. **Relasi jelas.** Sepakati jenisnya (has one, has many, many to many) dan pakai foreign key.
5. **Deskripsi & URL pakai** `TEXT`. `VARCHAR(255)` / `CHAR(255)` ditolak. Saran pengganti: `JSONB` (PostgreSQL), `JSON` (MariaDB, MySQL).
6. **Angka:** bilangan bulat → `INTEGER`, ada desimal → floating.
7. **Username, password, fullname, gender** → `VARCHAR` / `CHAR`.
8. **JSON, metadata, data abstrak** → `JSONB` (PostgreSQL), `JSON` (MySQL, MariaDB).

## Dokumentasi resmi

* PostgreSQL: <https://www.postgresql.org/docs/current/>
* MySQL 8.4: <https://dev.mysql.com/doc/refman/8.4/en/>
* MariaDB: <https://mariadb.com/docs/server/>
* SQLite: <https://www.sqlite.org/docs.html>

## Cara pakai


1. Ikuti [Langkah Kerja](https://wiki.falahtech.com/doc/sop-perancangan-database-rdbms-p86i4483XV#h-2-langkah-kerja).
2. Cek skema dengan [Checklist Validasi](perancangan-database.md#8-checklist-validasi). Satu poin gagal = skema diperbaiki dulu.

\

