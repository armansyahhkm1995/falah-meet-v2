import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  SUPER_ADMIN_ID,
  listAdminsFrom,
  mergeAccounts,
  toPublicAccount,
  validateAdminInput,
  type AccountRecord,
} from "@/lib/dummyUsers";
import { isRedisConfigured, redis } from "@/lib/redisRest";

// PROTOTIPE: perubahan akun (admin baru, edit, hapus) disimpan di Redis agar berlaku di semua perangkat.
// Belum ada pengecekan sesi di server: aturan "hanya admin / super admin" baru ditegakkan di UI (server
// hanya memeriksa actorId yang dikirim klien, yang bisa dipalsukan).
// Tim BE: pindahkan ke layanan pengguna dengan autentikasi dan hash kata sandi yang layak.

const ACCOUNTS_KEY = "vmeet:account-records";

// Garam memakai id akun (bukan email) agar hash tetap valid saat email diubah.
const hashPassword = (id: string, password: string) =>
  createHash("sha256").update(`${id}:${password}`).digest("hex");

const notConfigured = () => NextResponse.json({ configured: false }, { status: 503 });
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

const loadRecords = async (): Promise<AccountRecord[]> => {
  const flat = (await redis(["HGETALL", ACCOUNTS_KEY])) as string[];
  const records: AccountRecord[] = [];
  for (let index = 1; index < flat.length; index += 2) records.push(JSON.parse(flat[index]) as AccountRecord);
  return records;
};

const saveRecord = (record: AccountRecord) => redis(["HSET", ACCOUNTS_KEY, record.id, JSON.stringify(record)]);

type Body = {
  action?: string;
  actorId?: string;
  id?: string;
  name?: string;
  email?: string;
  password?: string;
};

export async function GET(request: NextRequest) {
  void request.nextUrl; // membuat route ini dinamis (tidak di-prerender)
  if (!isRedisConfigured()) return notConfigured();
  try {
    return NextResponse.json({ admins: listAdminsFrom(mergeAccounts(await loadRecords())) });
  } catch {
    return fail("Gagal membaca akun", 502);
  }
}

export async function POST(request: NextRequest) {
  if (!isRedisConfigured()) return notConfigured();
  let body: Body;
  try {
    body = await request.json();
  } catch {
    return fail("Isi tidak valid", 400);
  }
  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  try {
    const records = await loadRecords();
    const accounts = mergeAccounts(records);

    if (body.action === "login") {
      const account = accounts.find((item) => item.email === email);
      const isValid = account && (account.secretIsHash ? account.secret === hashPassword(account.id, password) : account.secret === password);
      if (!account || !isValid) return fail("Email atau kata sandi salah", 401);
      return NextResponse.json({ account: toPublicAccount(account) });
    }

    if (body.action === "add") {
      const invalid = validateAdminInput({ name, email, password });
      if (invalid) return fail(invalid, 400);
      if (accounts.some((item) => item.email === email)) return fail("Email sudah terdaftar.", 409);
      const id = `u-admin-${Date.now()}`;
      await saveRecord({ id, name, email, role: "admin", secret: hashPassword(id, password), secretIsHash: true });
      return NextResponse.json({ account: { id, name, email, role: "admin" } });
    }

    if (body.action === "update" || body.action === "delete") {
      if (body.actorId !== SUPER_ADMIN_ID) return fail("Hanya super admin yang bisa melakukan ini.", 403);
      const target = accounts.find((item) => item.id === body.id);
      if (!target) return fail("Admin tidak ditemukan.", 404);
      if (target.id === SUPER_ADMIN_ID) return fail("Super admin tidak bisa diubah atau dihapus.", 400);

      if (body.action === "delete") {
        await saveRecord({ id: target.id, name: target.name, email: target.email, role: target.role, deleted: true });
        return NextResponse.json({ ok: true });
      }

      const invalid = validateAdminInput({ name, email, password }, { isPasswordOptional: true });
      if (invalid) return fail(invalid, 400);
      if (accounts.some((item) => item.id !== target.id && item.email === email)) return fail("Email sudah terdaftar.", 409);
      // Tanpa kata sandi baru, pertahankan kata sandi yang sudah tercatat (akun bawaan memakai sandi dari kode).
      const existing = records.find((record) => record.id === target.id);
      await saveRecord({
        id: target.id,
        name,
        email,
        role: target.role,
        ...(password !== ""
          ? { secret: hashPassword(target.id, password), secretIsHash: true }
          : existing?.secret !== undefined && { secret: existing.secret, secretIsHash: existing.secretIsHash }),
      });
      return NextResponse.json({ ok: true });
    }

    return fail("Aksi tidak dikenal", 400);
  } catch {
    return fail("Gagal memproses akun", 502);
  }
}
