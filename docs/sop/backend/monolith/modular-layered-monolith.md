# Modular Layered Monolith


:::info
Pendekatan dengan:

* Dependency Injection
* contoh orm yang digunakan prisma

:::

## 18.1. Tujuan dan Ruang Lingkup

Bagian ini merupakan panduan implementasi teknis dari standar arsitektur yang telah ditetapkan pada bagian sebelumnya.

Tujuan utamanya adalah memastikan setiap developer memahami:


1. Bagaimana menyusun struktur project dari root sampai file konfigurasi.
2. Bagaimana menerapkan Dependency Injection (DI) secara konsisten.
3. Bagaimana menghubungkan Controller, Use Case, Service, Repository, dan Database.
4. Bagaimana melakukan validasi request menggunakan Zod.
5. Bagaimana mengelola relasi database menggunakan Prisma ORM.
6. Bagaimana mengelola transaction, migration, dan seeder.
7. Bagaimana menerapkan pagination, error handling, dan testing.
8. Bagaimana menjaga komunikasi antar-module tanpa membuat coupling berlebihan.

### Technology Stack

| Komponen | Teknologi |
|----|----|
| Runtime | Node.js 22 LTS |
| Language | JavaScript ES Modules |
| Backend Framework | Express.js 5 |
| ORM | Prisma ORM 6 |
| Database | PostgreSQL |
| Validation | Zod 3 |
| Testing | Vitest |
| Password Hashing | Argon2 atau bcrypt |
| Containerization | Docker |
| API Style | RESTful API |

> Catatan: Contoh implementasi menggunakan JavaScript ES Modules (`import`/`export`) agar mudah diterapkan tanpa konfigurasi TypeScript tambahan. Versi Prisma dipatok pada major version 6 agar contoh konfigurasi `schema.prisma` dan migration tetap konsisten.


---

## 18.2. Architecture Design

Arsitektur menggunakan pendekatan:

**Pragmatic Modular Layered Monolith + Manual Dependency Injection + Conditional Repository Pattern.**

Setiap module memiliki tanggung jawab yang jelas, tetapi tetap berada dalam satu aplikasi dan satu deployment unit.

### Architecture Flow

```text
                         HTTP REQUEST
                              |
                              v
                         EXPRESS ROUTER
                              |
                              v
                       VALIDATION MIDDLEWARE
                              |
                              v
                          CONTROLLER
                              |
                              v
                          USE CASE
                              |
                              v
                          REPOSITORY
                              |
                              v
                         PRISMA ORM
                              |
                              v
                          POSTGRESQL
```

Dependency Injection dilakukan melalui Composition Root.

```text
                  COMPOSITION ROOT
                    src/orchestrator/
                          |
             +------------+------------+
             |            |            |
             v            v            v
          Prisma       Repository    Service
             |            |            |
             +------------+------------+
                          |
                          v
                       Use Case
                          |
                          v
                       Controller
                          |
                          v
                         Router
                          |
                          v
                       Express App
```

### Prinsip utama

* Controller tidak mengetahui detail database.
* Use Case tidak membuat instance Repository sendiri.
* Repository menerima Prisma Client melalui constructor.
* Service atau Use Case menerima dependency melalui constructor.
* Router tidak membuat dependency.
* Composition Root menjadi tempat utama untuk membuat dan menghubungkan dependency.
* Database Client dibuat satu kali dan digunakan bersama.
* Dependency harus mengalir dari layer luar menuju abstraksi atau komponen yang dibutuhkan, bukan membuat layer saling membuat instance secara mandiri.


---

## 18.3. Standard Project Directory Structure

Berikut contoh struktur project yang digunakan dalam panduan ini.

```text

backend-app/
│
├── prisma/
│   ├── migrations/
│   │   └── 20261112000000_init/
│   │       └── migration.sql
│   ├── schema.prisma
│   └── seed.js
│
├── src/
│   │
│   ├── config/
│   │   └── config.js
│   │
│   ├── bootstrap/
│   │   └── index.js
│   │
│   ├── database/
│   │   └── prisma.js
│   │
│   ├── modules/
│   │   │
│   │   └── users/
│   │       ├── controllers/
│   │       │   └── user.controller.js
│   │       │
│   │       ├── routes/
│   │       │   └── user.routes.js
│   │       │
│   │       ├── schemas/
│   │       │   └── user.schema.js
│   │       │
│   │       ├── repositories/
│   │       │   └── user.repository.js
│   │       │ 
│   │       ├── serialize/
│   │       │   └── user.serialize.js
│   │       │
│   │       └── use-cases/
│   │           └── create-user.use-case.js
│   │
│   ├── shared/
│   │   ├── errors/
│   │   │   └── app-error.js
│   │   │
│   │   ├── middlewares/
│   │   │   ├── error.middleware.js
│   │   │   └── validate.middleware.js
│   │   │
│   │   └── utils/
│   │       └── async-handler.js
│   │
│   ├── app.js
│   └── server.js
│
├── tests/
│   └── users/
│       └── create-user.test.js
│
├── .env
├── .env.example
├── .gitignore
├── docker-compose.yml
├── package.json
└── package-lock.json
```

### Penjelasan struktur

| Folder/File | Tanggung Jawab |
|----|----|
| `prisma/` | Database schema, migration, dan seed. |
| `src/config/` | Konfigurasi environment dan aplikasi. |
| `src/bootstrap/` | Composition Root untuk Dependency Injection. |
| `src/database/` | Inisialisasi koneksi database. |
| `src/modules/` | Fitur aplikasi berdasarkan domain/module. |
| `src/modules/<fitur>/controllers/` | Menerima HTTP request dan mengirim HTTP response. |
| `src/modules/<fitur>routes/` | Mendefinisikan endpoint dan middleware. |
| `src/modules/<fitur>/schemas/` | Mendefinisikan validasi request. |
| `src/modules/<fitur>/repositories/` | Mengelola akses dan operasi database. |
| `src/modules/<fitur>/use-cases/` | Mengelola proses bisnis aplikasi. |
| `shared/` | Komponen umum yang digunakan lintas module. |
| `tests/` | Unit test dan integration test. |
| `app.js` | Membentuk Express application. |
| `server.js` | Menjalankan HTTP server dan mengelola lifecycle aplikasi. |
| `package.json` | Dependency, script, dan metadata project. |

Struktur ini merupakan contoh implementasi, bukan kewajiban untuk semua framework. Prinsipnya adalah tanggung jawab komponen tetap konsisten meskipun susunan folder menyesuaikan framework.


---

## 18.4. Environment Configuration

### `.env.example`

```env

NODE_ENV=development

PORT=3000

DATABASE_URL="postgresql://postgres:password@localhost:5432/backend_app?schema=public"
```

File `.env` berisi nilai environment aktual dan tidak boleh dimasukkan ke Git.

### `src/config/env.js`

```javascript

import 'dotenv/config';

import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum([
    'development',
    'production',
    'test',
  ]).default('development'),

  PORT: z.coerce.number().default(3000),

  DATABASE_URL: z.string().url(),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(
    'Invalid environment configuration:',
    result.error.flatten(),
  );

  process.exit(1);
}

export const env = result.data;
```

Tujuan konfigurasi ini:

* Memvalidasi environment ketika aplikasi dimulai.
* Menghindari penggunaan environment yang tidak lengkap.
* Menghindari pemanggilan `process.env` secara tersebar di seluruh aplikasi.
* Menjadikan konfigurasi sebagai satu sumber kebenaran.


---

## 18.5. Database Schema dengan Prisma ORM

### `prisma/schema.prisma`

Contoh berikut memperlihatkan hubungan antara User, Profile, Post, dan Tag.

```prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(uuid()) @db.Uuid
  email     String   @unique
  password  String
  name      String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  profile Profile?
  posts   Post[]

  @@map("users")
}

model Profile {
  id        String   @id @default(uuid()) @db.Uuid
  userId    String   @unique @db.Uuid
  bio       String?
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("profiles")
}

model Post {
  id        String   @id @default(uuid()) @db.Uuid
  userId    String   @db.Uuid
  title     String
  content   String?
  createdAt DateTime @default(now())

  user PostUserRelation @ignore
  tags PostTag[]

  author User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("posts")
}

model Tag {
  id   String @id @default(uuid()) @db.Uuid
  name String @unique

  posts PostTag[]

  @@map("tags")
}

model PostTag {
  postId String @db.Uuid
  tagId  String @db.Uuid

  post Post @relation(fields: [postId], references: [id], onDelete: Cascade)
  tag  Tag  @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([postId, tagId])
  @@index([tagId])
  @@map("post_tags")
}
```

**Perhatian:** Hapus baris `user PostUserRelation @ignore` pada model `Post`. Baris tersebut bukan bagian dari relasi yang digunakan dalam contoh ini. Relasi penulis yang benar adalah field `author User`.

### 18.5.1. Jenis Relasi Database

**A. One-to-One (1:1)**

Satu User mempunyai maksimal satu Profile.

```prisma

model User {
  id      String   @id @default(uuid()) @db.Uuid
  profile Profile?
}

model Profile {
  id     String @id @default(uuid()) @db.Uuid
  userId String @unique @db.Uuid

  user User @relation(fields: [userId], references: [id])
}
```

Kunci utama relasi 1:1 adalah penggunaan `@unique` pada foreign key.

**B. One-to-Many (1:N)**

Satu User dapat memiliki banyak Post.

```prisma

model User {
  id    String @id @default(uuid()) @db.Uuid
  posts Post[]
}

model Post {
  id     String @id @default(uuid()) @db.Uuid
  userId String @db.Uuid

  author User @relation(fields: [userId], references: [id])
}
```

**C. Many-to-One (N:1)**

Banyak Post dapat dimiliki oleh satu User.

Relasi ini merupakan sisi kebalikan dari One-to-Many. Foreign key berada pada tabel Post.

**D. Many-to-Many (N:N)**

Banyak Post dapat memiliki banyak Tag, dan satu Tag dapat digunakan oleh banyak Post.

Contoh menggunakan explicit join table:

```prisma

model Post {
  id   String    @id @default(uuid()) @db.Uuid
  tags PostTag[]
}

model Tag {
  id    String    @id @default(uuid()) @db.Uuid
  posts PostTag[]
}

model PostTag {
  postId String @db.Uuid
  tagId  String @db.Uuid

  post Post @relation(fields: [postId], references: [id])
  tag  Tag  @relation(fields: [tagId], references: [id])

  @@id([postId, tagId])
}
```

Gunakan explicit join table ketika relasi membutuhkan atribut tambahan seperti `createdAt`, `createdBy`, status, atau metadata lainnya.


---

## 18.6. Prisma Client Initialization

### `src/database/prisma.js`

```javascript

import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient({
  log: ['error', 'warn'],
});
```

Prisma Client dibuat satu kali dan digunakan kembali oleh seluruh module.

Hindari membuat `new PrismaClient()` pada setiap Repository, Controller, atau request.

Tujuannya:

* Menghindari koneksi database berlebihan.
* Menjaga lifecycle koneksi.
* Mempermudah pengujian.
* Memudahkan penggantian implementasi database di masa mendatang.


---

## 18.7. Shared Error Handling

### `src/shared/errors/app-error.js`

```javascript

export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);

    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}
```

Gunakan custom error untuk membedakan kesalahan bisnis, validasi, autentikasi, dan kesalahan internal.

### `src/shared/middlewares/error.middleware.js`

```javascript

import { Prisma } from '@prisma/client';

export function errorMiddleware(error, req, res, next) {
  let statusCode = error.statusCode || 500;
  let code = error.code || 'INTERNAL_ERROR';
  let message = error.message || 'Internal server error';

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      statusCode = 409;
      code = 'DUPLICATE_RESOURCE';
      message = 'Data already exists';
    }

    if (error.code === 'P2025') {
      statusCode = 404;
      code = 'RESOURCE_NOT_FOUND';
      message = 'Data not found';
    }
  }

  if (statusCode >= 500) {
    console.error(error);
    message = 'Internal server error';
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
    },
  });
}
```

Jangan mengirim stack trace, SQL query, credential, atau detail internal database kepada client pada environment production.


---

## 18.8. Request Validation dengan Zod

Validasi dilakukan sebelum request diteruskan ke Controller.

Tiga bagian request yang wajib dipahami:

| Jenis | Express Property | Contoh |
|----|----|----|
| Path Parameter | `req.params` | `/users/:id` |
| Query Parameter | `req.query` | `?page=1&limit=10` |
| Request Payload | `req.body` | JSON POST/PUT |

### `src/shared/middlewares/validate.middleware.js`

```javascript

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse({
      params: req.params,
      query: req.query,
      body: req.body,
    });

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details: result.error.flatten(),
        },
      });
    }

    req.validated = result.data;

    next();
  };
}
```

### `src/modules/users/schemas/user.schema.js`

```javascript

import { z } from 'zod';

export const createUserSchema = z.object({
  params: z.object({}),

  query: z.object({}),

  body: z.object({
    email: z.string().email(),
    name: z.string().min(2).max(100),
    password: z.string().min(8),
  }),
});

export const getUserSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),

  query: z.object({}),

  body: z.object({}),
});

export const listUsersSchema = z.object({
  params: z.object({}),

  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().optional(),
  }),

  body: z.object({}),
});
```

Validasi dilakukan secara eksplisit terhadap tiga bagian request. Jangan menganggap query parameter dan path parameter sudah aman hanya karena nilainya berasal dari URL.


---

## 18.9. Repository Layer

Repository bertanggung jawab terhadap komunikasi dengan database.

Repository tidak bertanggung jawab terhadap:

* HTTP response.
* Status code HTTP.
* Validasi request.
* Business rule yang seharusnya berada pada Use Case.

### `src/modules/users/repositories/user.repository.js`

```javascript

export class UserRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async create(data) {
    return this.prisma.user.create({
      data,
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
      },
    });
  }

  async findByEmail(email) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async findById(id) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
      },
    });
  }

  async findMany({ skip, take, search }) {
    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [data, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take,
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),

      this.prisma.user.count({ where }),
    ]);

    return { data, total };
  }

  async createWithProfile(userData, profileData) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: userData,
      });

      const profile = await tx.profile.create({
        data: {
          ...profileData,
          userId: user.id,
        },
      });

      return {
        user,
        profile,
      };
    });
  }
}
```

Repository menerima Prisma Client melalui constructor. Tidak membuat Prisma Client baru.

Contoh `createWithProfile()` menunjukkan transaksi ketika dua operasi database harus berhasil atau gagal bersama-sama.


---

## 18.10. Use Case Layer

Use Case mengelola proses bisnis.

Contoh: membuat User baru harus memastikan email belum digunakan.

### `src/modules/users/use-cases/create-user.use-case.js`

```javascript

import { AppError } from '../../../shared/errors/app-error.js';

export class CreateUserUseCase {
  constructor(userRepository, passwordHasher) {
    this.userRepository = userRepository;
    this.passwordHasher = passwordHasher;
  }

  async execute(input) {
    const existingUser = await this.userRepository.findByEmail(
      input.email,
    );

    if (existingUser) {
      throw new AppError(
        'Email already registered',
        409,
        'EMAIL_ALREADY_EXISTS',
      );
    }

    const hashedPassword = await this.passwordHasher.hash(
      input.password,
    );

    return this.userRepository.create({
      email: input.email,
      name: input.name,
      password: hashedPassword,
    });
  }
}
```

Perhatikan bahwa Use Case tidak mengimpor Prisma Client dan tidak mengetahui bagaimana query SQL dijalankan.

Use Case hanya mengetahui kontrak operasi yang tersedia dari Repository.


---

## 18.11. Controller Layer

Controller bertugas menghubungkan HTTP request dengan Use Case.

### `src/modules/users/controllers/user.controller.js`

```javascript

export class UserController {
  constructor(createUserUseCase, userRepository) {
    this.createUserUseCase = createUserUseCase;
    this.userRepository = userRepository;
  }

  create = async (req, res) => {
    const user = await this.createUserUseCase.execute(
      req.validated.body,
    );

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: user,
    });
  };

  findById = async (req, res) => {
    const user = await this.userRepository.findById(
      req.validated.params.id,
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found',
        },
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  };

  list = async (req, res) => {
    const { page, limit, search } = req.validated.query;

    const skip = (page - 1) * limit;

    const result = await this.userRepository.findMany({
      skip,
      take: limit,
      search,
    });

    res.status(200).json({
      success: true,
      data: result.data,
      pagination: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      },
    });
  };
}
```

Untuk project yang lebih besar, operasi read juga dapat dipisahkan menjadi Query Service atau Use Case tersendiri. Jangan menambahkan layer hanya untuk memperbanyak folder.


---

## 18.12. Dependency Injection: Composition Root

Bagian ini merupakan inti integrasi arsitektur.

**Composition Root adalah satu tempat yang bertanggung jawab membuat dan menghubungkan seluruh dependency aplikasi.**

Developer tidak boleh membuat dependency secara acak pada Controller, Router, atau Use Case.

### `src/orchestrator/index.js`

```javascript

import { prisma } from '../database/prisma.js';

import { UserRepository } from '../modules/users/repositories/user.repository.js';

import { CreateUserUseCase } from '../modules/users/use-cases/create-user.use-case.js';

import { UserController } from '../modules/users/controllers/user.controller.js';

import { hash } from 'argon2';

// Dependency: Password Hasher

const passwordHasher = {
  hash,
};

// Dependency: Repository

const userRepository = new UserRepository(prisma);

// Dependency: Use Case

const createUserUseCase = new CreateUserUseCase(
  userRepository,
  passwordHasher,
);

// Dependency: Controller

const userController = new UserController(
  createUserUseCase,
  userRepository,
);

export const orchestrator = {
  user: {
    repository: userRepository,
    useCases: {
      createUser: createUserUseCase,
    },
    controller: userController,
  },
};
```

### Mengapa menggunakan Composition Root?

Tanpa DI:

```javascript

class UserController {
  constructor() {
    const prisma = new PrismaClient();

    const repository = new UserRepository(prisma);

    this.createUserUseCase = new CreateUserUseCase(repository);
  }
}
```

Masalah pendekatan tersebut:

* Controller mengetahui detail implementasi database.
* Controller membuat dependency sendiri.
* Sulit mengganti Repository saat testing.
* Membuat lifecycle koneksi tidak terkontrol.
* Menimbulkan coupling yang tidak diperlukan.

Dengan DI:

```javascript

const repository = new UserRepository(prisma);

const useCase = new CreateUserUseCase(
  repository,
  passwordHasher,
);

const controller = new UserController(
  useCase,
  repository,
);
```

Dependency dibuat dari luar dan diberikan melalui constructor.

### Aturan DI untuk Team


1. Dependency dibuat pada Composition Root.
2. Gunakan constructor injection sebagai default.
3. Jangan menggunakan `new PrismaClient()` di luar database initialization.
4. Jangan membuat Repository di dalam Controller.
5. Jangan membuat Use Case di dalam Router.
6. Jangan menggunakan global orchestrator yang dapat diubah sembarang module.
7. Dependency yang digunakan bersama harus mempunyai lifecycle yang jelas.
8. Untuk testing, dependency dapat diganti menggunakan mock atau fake implementation.


---

## 18.13. Router Integration

### `src/modules/users/routes/user.routes.js`

```javascript

import { Router } from 'express';

import { orchestrator } from '../../../orchestrator/index.js';

import { validate } from '../../../shared/middlewares/validate.middleware.js';

import {
  createUserSchema,
  getUserSchema,
  listUsersSchema,
} from '../schemas/user.schema.js';

const router = Router();

const controller = orchestrator.user.controller;

router.post(
  '/',
  validate(createUserSchema),
  controller.create,
);

router.get(
  '/',
  validate(listUsersSchema),
  controller.list,
);

router.get(
  '/:id',
  validate(getUserSchema),
  controller.findById,
);

export default router;
```

Router hanya mengatur endpoint, middleware, dan pemanggilan Controller.

Router tidak boleh membuat Prisma Client, Repository, atau Use Case.


---

## 18.14. Express Application

### `src/app.js`

```javascript

import express from 'express';

import userRoutes from './modules/users/routes/user.routes.js';

import { errorMiddleware } from './shared/middlewares/error.middleware.js';

const app = express();

app.use(express.json({ limit: '1mb' }));

app.use('/api/v1/users', userRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: 'Endpoint not found',
    },
  });
});

app.use(errorMiddleware);

export default app;
```

Urutan middleware harus diperhatikan:


1. Parser request.
2. Security middleware.
3. Logger dan request context.
4. Router.
5. Not Found handler.
6. Global Error Handler.


---

## 18.15. Server Initialization

### `src/server.js`

```javascript

import app from './app.js';

import { env } from './config/env.js';

import { prisma } from './database/prisma.js';

const server = app.listen(env.PORT, () => {
  console.log(`Server running on port ${env.PORT}`);
});

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down...`);

  server.close(async () => {
    await prisma.$disconnect();

    process.exit(0);
  });

  setTimeout(() => {
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
```

Server bertanggung jawab menjalankan aplikasi dan mengelola lifecycle proses.

Untuk production, tambahkan readiness/liveness endpoint dan pengelolaan koneksi sesuai kebutuhan deployment.


---

## 18.16. End-to-End Dependency Injection Flow

Berikut urutan lengkap saat client mengirim request membuat User.

Contoh request:

```http

POST /api/v1/users

Content-Type: application/json
```

```json
{
  "email": "developer@example.com",
  "name": "Backend Developer",
  "password": "StrongPassword123"
}
```

### Proses integrasi

**Tahap 1 — Server Initialization**

`server.js` menjalankan Express application.

**Tahap 2 — Application Initialization**

`app.js` memasang middleware dan router.

**Tahap 3 — Dependency Initialization**

`orchestrator/index.js` membuat dependency:

```text

Prisma Client
    |
    v

User Repository
    |
    v

Create User Use Case
    |
    v

User Controller
    |
    v

User Router
```

**Tahap 4 — Request Validation**

Router memanggil `validate(createUserSchema)`.

Jika payload tidak valid, request dihentikan dan menghasilkan HTTP 400.

**Tahap 5 — Controller**

Controller menerima request yang telah divalidasi.

**Tahap 6 — Use Case**

Use Case melakukan pemeriksaan email dan hashing password.

**Tahap 7 — Repository**

Repository menjalankan operasi database melalui Prisma Client.

**Tahap 8 — PostgreSQL**

Data disimpan ke database.

**Tahap 9 — Response**

Controller mengirim response HTTP 201.

### Diagram Dependency Injection

```mermaid

flowchart TD
    A[server.js] --> B[app.js]
    B --> C[User Router]
    C --> D[Validation Middleware]
    D --> E[User Controller]
    E --> F[Create User Use Case]
    F --> G[User Repository]
    G --> H[Prisma Client]
    H --> I[(PostgreSQL)]

    J[Composition Root] --> H
    J --> G
    J --> F
    J --> E
```

Catatan: Diagram memperlihatkan alur request sekaligus hubungan dependency. Composition Root menyiapkan seluruh objek sebelum request diproses.


---

## 18.17. Transaction Management

Gunakan database transaction ketika beberapa operasi harus diperlakukan sebagai satu kesatuan.

Contoh:

* Membuat User dan Profile.
* Membuat Order dan Order Items.
* Mengurangi saldo dan mencatat transaksi.
* Mengubah status pembayaran dan menyimpan histori pembayaran.

Contoh penggunaan:

```javascript

const result = await prisma.$transaction(async (tx) => {
  const order = await tx.order.create({
    data: {
      userId,
      totalAmount,
    },
  });

  await tx.orderItem.createMany({
    data: items.map((item) => ({
      orderId: order.id,
      productId: item.productId,
      quantity: item.quantity,
    })),
  });

  return order;
});
```

Ketentuan:


1. Semua operasi yang harus atomik berada dalam satu transaction.
2. Jangan melakukan network request eksternal di dalam transaction.
3. Hindari transaction yang terlalu lama.
4. Tentukan isolation level apabila kebutuhan konsistensi memang memerlukannya.
5. Tangani rollback melalui error propagation.
6. Untuk proses database dan message broker yang harus konsisten, pertimbangkan Transactional Outbox Pattern.


---

## 18.18. Migration and Seeder

Migration digunakan untuk mengelola perubahan struktur database secara terkontrol.

### Generate Prisma Client

```bash

npx prisma generate
```

### Membuat migration saat development

```bash

npx prisma migrate dev --name init
```

### Menjalankan migration di production

```bash

npx prisma migrate deploy
```

### Melihat status migration

```bash

npx prisma migrate status
```

### Reset database development

```bash

npx prisma migrate reset
```

> Jangan menjalankan `migrate reset` pada production karena perintah ini dapat menghapus data.

### `prisma/seed.js`

```javascript

import 'dotenv/config';

import { PrismaClient } from '@prisma/client';
import { hash } from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const password = await hash('ChangeThisPassword123');

  await prisma.user.upsert({
    where: {
      email: 'admin@example.com',
    },

    update: {},

    create: {
      email: 'admin@example.com',
      name: 'Administrator',
      password,
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

Seeder harus idempotent jika memungkinkan, sehingga dapat dijalankan kembali tanpa menghasilkan duplikasi data.

Jangan menggunakan password contoh di atas untuk akun production.


---

## 18.19. Pagination Standard

Pagination diperlukan untuk mencegah pengambilan data dalam jumlah besar sekaligus.

Gunakan query:

```http

GET /api/v1/users?page=1&limit=10&search=developer
```

Rumus offset pagination:

```javascript

const skip = (page - 1) * limit;
```

Contoh response:

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

Ketentuan:

* Default page adalah 1.
* Default limit adalah 10.
* Maximum limit harus dibatasi, misalnya 100.
* Query harus menggunakan filter dan index yang sesuai.
* Gunakan cursor pagination untuk dataset besar atau data yang terus bertambah apabila offset pagination mulai tidak efisien.
* Jangan mengambil seluruh data lalu melakukan pagination di memory aplikasi.


---

## 18.20. Security Standard

Setiap module wajib memperhatikan aspek keamanan berikut:

| Area | Standar |
|----|----|
| Password | Hash menggunakan Argon2 atau bcrypt. |
| Environment | Secret tidak boleh masuk repository Git. |
| Validation | Semua input client divalidasi. |
| SQL Injection | Gunakan Prisma query API atau parameterized query. |
| HTTP Headers | Gunakan Helmet. |
| CORS | Batasi origin yang diizinkan. |
| Rate Limit | Terapkan pembatasan request sesuai kebutuhan endpoint. |
| Authentication | Gunakan mekanisme autentikasi yang sesuai sistem. |
| Authorization | Periksa hak akses pada setiap operasi sensitif. |
| Logging | Jangan mencatat password, token, atau secret. |
| Error | Jangan membocorkan stack trace ke client. |
| Pagination | Batasi jumlah data per request. |

Security middleware harus dipasang pada application layer dan authorization juga harus diperiksa pada proses bisnis yang relevan.


---

## 18.21. Unit Testing and Dependency Replacement

Keuntungan DI adalah dependency dapat diganti ketika melakukan testing.

Contoh Use Case Test.

### `tests/users/create-user.test.js`

```javascript

import { describe, it, expect, vi } from 'vitest';

import { CreateUserUseCase } from '../../src/modules/users/use-cases/create-user.use-case.js';

describe('CreateUserUseCase', () => {
  it('should create user successfully', async () => {
    const userRepository = {
      findByEmail: vi.fn().mockResolvedValue(null),

      create: vi.fn().mockResolvedValue({
        id: 'user-123',
        email: 'developer@example.com',
        name: 'Developer',
      }),
    };

    const passwordHasher = {
      hash: vi.fn().mockResolvedValue('hashed-password'),
    };

    const useCase = new CreateUserUseCase(
      userRepository,
      passwordHasher,
    );

    const result = await useCase.execute({
      email: 'developer@example.com',
      name: 'Developer',
      password: 'StrongPassword123',
    });

    expect(result.email).toBe('developer@example.com');

    expect(userRepository.findByEmail).toHaveBeenCalled();

    expect(passwordHasher.hash).toHaveBeenCalled();

    expect(userRepository.create).toHaveBeenCalled();
  });
});
```

Test di atas tidak membutuhkan koneksi PostgreSQL karena Repository digantikan dengan fake implementation.

### Jenis testing

| Jenis | Tujuan |
|----|----|
| Unit Test | Menguji satu fungsi atau Use Case secara terisolasi. |
| Integration Test | Menguji interaksi beberapa komponen, termasuk database. |
| API Test | Menguji endpoint melalui HTTP request. |
| End-to-End Test | Menguji alur aplikasi dari request hingga hasil akhir. |


---

## 18.22. Module Communication Standard

Setiap module memiliki tanggung jawab terhadap data dan proses bisnisnya sendiri.

Contoh:

```text

modules/
├── users/
├── orders/
├── payments/
└── notifications/
```

Apabila module Orders membutuhkan data atau proses dari Payments:

**Diperbolehkan:**

```text

Orders Use Case
       |
       v

Payments Public Use Case
       |
       v

Payments Repository
       |
       v

Payments Database
```

**Tidak dianjurkan:**

```text

Orders Repository
       |
       v

Direct write ke tabel Payments
```

Aturan komunikasi:


1. Module lain tidak boleh melakukan direct write ke tabel milik module lain.
2. Gunakan public use case atau interface yang disediakan module pemilik.
3. Hindari circular dependency.
4. Jangan mengakses internal Repository module lain secara langsung.
5. Untuk komunikasi asynchronous, gunakan message broker apabila memang diperlukan.
6. Jangan menerapkan message broker hanya karena aplikasi memiliki beberapa module.
7. Tetapkan ownership data dengan jelas.


---

## 18.23. Reusability Across Database Engines

Prinsip DI dan pemisahan tanggung jawab dapat digunakan untuk PostgreSQL, MySQL, MariaDB, dan SQLite.

Namun, implementasi query dan fitur database tidak selalu identik.

Contoh:

```text

Use Case
   |
   v

Repository Contract
   |
   +-------------------+
   |                   |
   v                   v

PostgreSQL Adapter   MySQL Adapter
   |                   |
   v                   v

PostgreSQL           MySQL
```

Apabila aplikasi hanya menggunakan satu database dan Prisma, tidak perlu membuat abstraksi berlebihan hanya untuk mengantisipasi kemungkinan perpindahan database.

Gunakan adapter atau implementasi Repository berbeda ketika memang ada kebutuhan nyata.

Perhatikan:

* Perbedaan tipe data.
* JSON dan JSONB.
* Native enum.
* Full-text search.
* Transaction isolation.
* Index dan query optimization.
* Database constraint.
* Fitur database spesifik.

Prisma membantu menyatukan API akses database, tetapi tidak menjamin seluruh fitur dan perilaku database identik.


---

## 18.24. Package Configuration

### `package.json`

```json
{
  "name": "backend-app",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "engines": {
    "node": ">=22"
  },
  "scripts": {
    "dev": "node --watch src/server.js",
    "start": "node src/server.js",
    "test": "vitest run",
    "test:watch": "vitest",
    "prisma:generate": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:migrate:deploy": "prisma migrate deploy",
    "db:migrate:status": "prisma migrate status",
    "db:seed": "prisma db seed"
  },
  "prisma": {
    "seed": "node prisma/seed.js"
  },
  "dependencies": {
    "@prisma/client": "^6.0.0",
    "argon2": "^0.41.0",
    "dotenv": "^16.4.7",
    "express": "^5.0.0",
    "zod": "^3.24.2"
  },
  "devDependencies": {
    "prisma": "^6.0.0",
    "vitest": "^3.0.0"
  }
}
```

Setelah menyiapkan `package.json`, jalankan:

```bash

npm install
```

Untuk memastikan versi dependency konsisten antar developer dan environment deployment, commit `package-lock.json` ke repository dan gunakan:

```bash

npm ci
```


---

## 18.25. Application Startup Checklist

Urutan implementasi dari project kosong:

```bash
# 1. Buat project

mkdir backend-app

cd backend-app

# 2. Inisialisasi Node.js

npm init -y

# 3. Install dependencies

npm install express@^5 dotenv@^16 zod@^3 @prisma/client@^6 argon2

# 4. Install development dependencies

npm install -D prisma@^6 vitest@^3

# 5. Inisialisasi Prisma

npx prisma init

# 6. Buat folder src dan struktur module

mkdir -p src/config

mkdir -p src/orchestrator

mkdir -p src/database

mkdir -p src/shared/errors

mkdir -p src/shared/middlewares

mkdir -p src/shared/utils

mkdir -p src/modules/users/controllers

mkdir -p src/modules/users/routes

mkdir -p src/modules/users/schemas

mkdir -p src/modules/users/repositories

mkdir -p src/modules/users/use-cases

mkdir -p tests/users

# 7. Konfigurasi environment

cp .env.example .env

# 8. Buat database schema
# Edit prisma/schema.prisma

# 9. Generate migration

npx prisma migrate dev --name init

# 10. Generate Prisma Client

npx prisma generate

# 11. Jalankan aplikasi

npm run dev
```


---

## 18.26. Team Implementation Checklist

Checklist berikut dapat digunakan dalam code review.

### Project Structure

- [ ] Folder mengikuti tanggung jawab komponen.
- [ ] Module memiliki batas tanggung jawab yang jelas.
- [ ] File tidak dibuat hanya untuk memperbanyak layer.
- [ ] Shared component benar-benar digunakan bersama.

### Dependency Injection

- [ ] Dependency dibuat melalui Composition Root.
- [ ] Repository menerima Prisma Client melalui constructor.
- [ ] Use Case menerima Repository melalui constructor.
- [ ] Controller menerima Use Case melalui constructor.
- [ ] Router tidak membuat dependency.
- [ ] Tidak ada Prisma Client baru pada setiap request.
- [ ] Dependency dapat diganti ketika testing.

### Database

- [ ] Setiap tabel memiliki primary key.
- [ ] Foreign key didefinisikan dengan benar.
- [ ] Unique constraint digunakan sesuai kebutuhan.
- [ ] Index dibuat berdasarkan pola query.
- [ ] Relasi database sesuai kebutuhan bisnis.
- [ ] Migration tersedia dan dapat dijalankan.
- [ ] Seeder tidak menyebabkan duplikasi yang tidak diinginkan.
- [ ] Transaction digunakan untuk operasi yang harus atomik.

### API

- [ ] Endpoint menggunakan penamaan resource yang konsisten.
- [ ] Path parameter divalidasi.
- [ ] Query parameter divalidasi.
- [ ] Request payload divalidasi.
- [ ] HTTP status code sesuai.
- [ ] Pagination tersedia untuk endpoint list.
- [ ] Error response konsisten.

### Security

- [ ] Password di-hash.
- [ ] Secret tidak masuk Git.
- [ ] Authentication dan authorization diterapkan.
- [ ] Input divalidasi.
- [ ] Rate limiting dipertimbangkan.
- [ ] Error internal tidak dibocorkan.
- [ ] Sensitive data tidak muncul dalam log.

### Testing

- [ ] Use Case memiliki unit test.
- [ ] Repository memiliki integration test sesuai kebutuhan.
- [ ] API endpoint diuji.
- [ ] Error scenario diuji.
- [ ] Dependency dapat di-mock atau diganti.


---

## 18.27. Final Architecture Principles

Standar yang harus dipahami dan diterapkan oleh seluruh Backend Developer:


 1. **Keep It Simple:** Gunakan arsitektur yang menyelesaikan masalah tanpa menambah kompleksitas yang tidak dibutuhkan.
 2. **Dependency Injection:** Dependency diberikan dari luar, bukan dibuat secara tersebar di setiap komponen.
 3. **Single Responsibility:** Setiap komponen mempunyai tanggung jawab yang jelas.
 4. **Conditional Repository:** Repository digunakan ketika memberikan manfaat nyata, bukan menjadi kewajiban untuk seluruh operasi.
 5. **Use Case Driven:** Proses bisnis yang memiliki aturan atau orkestrasi penting ditempatkan pada Use Case.
 6. **Database Ownership:** Setiap module bertanggung jawab atas data yang dimilikinya.
 7. **Explicit Transaction:** Operasi yang harus konsisten dikelola menggunakan transaction.
 8. **Validated Input:** Seluruh input dari client harus divalidasi.
 9. **Testable Components:** Komponen harus dapat diuji tanpa ketergantungan yang tidak perlu.
10. **Incremental Improvement:** Perubahan arsitektur dilakukan bertahap tanpa memaksa refactor besar terhadap sistem legacy.

**Kesimpulan:**

Tujuan arsitektur ini bukan membuat struktur project menjadi semakin kompleks, melainkan memastikan sistem tetap mudah dibaca, diuji, dikembangkan, dan dipelihara oleh seluruh anggota tim.

Dependency Injection menjadi mekanisme utama untuk mengendalikan hubungan antar-komponen. Repository digunakan secara kondisional, sedangkan Use Case menjadi tempat pengelolaan proses bisnis yang memang membutuhkan orkestrasi.

Dengan pendekatan tersebut, aplikasi tetap dapat menggunakan arsitektur monolith tanpa kehilangan modularitas, testability, dan maintainability.
