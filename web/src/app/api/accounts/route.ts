import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { DUMMY_ACCOUNTS, validateNewAdmin } from "@/lib/dummyUsers";
import { isRedisConfigured, redis } from "@/lib/redisRest";

// PROTOTIPE: admin yang ditambahkan lewat menu Admin disimpan di Redis agar bisa dipakai login di
// perangkat lain. Belum ada pengecekan sesi di server, jadi aturan "hanya admin" baru ditegakkan di UI.
// Tim BE: pindahkan ke layanan pengguna dengan autentikasi dan hash kata sandi yang layak.

const ACCOUNTS_KEY = "vmeet:accounts";

type StoredAccount = { id: string; name: string; email: string; role: "admin"; hash: string };

const hashPassword = (email: string, password: string) =>
  createHash("sha256").update(`${email}:${password}`).digest("hex");

const toPublic = ({ id, name, email, role }: StoredAccount) => ({ id, name, email, role });

const notConfigured = () => NextResponse.json({ configured: false }, { status: 503 });

export async function GET(request: NextRequest) {
  void request.nextUrl; // membuat route ini dinamis (tidak di-prerender)
  if (!isRedisConfigured()) return notConfigured();
  try {
    const flat = (await redis(["HGETALL", ACCOUNTS_KEY])) as string[];
    const accounts: StoredAccount[] = [];
    for (let index = 1; index < flat.length; index += 2) accounts.push(JSON.parse(flat[index]) as StoredAccount);
    return NextResponse.json({ admins: accounts.map(toPublic) });
  } catch {
    return NextResponse.json({ error: "Gagal membaca akun" }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  if (!isRedisConfigured()) return notConfigured();
  let body: { action?: string; name?: string; email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Isi tidak valid" }, { status: 400 });
  }
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  try {
    if (body.action === "login") {
      const stored = (await redis(["HGET", ACCOUNTS_KEY, email])) as string | null;
      if (!stored) return NextResponse.json({ error: "Email atau kata sandi salah" }, { status: 401 });
      const account = JSON.parse(stored) as StoredAccount;
      if (account.hash !== hashPassword(email, password)) {
        return NextResponse.json({ error: "Email atau kata sandi salah" }, { status: 401 });
      }
      return NextResponse.json({ account: toPublic(account) });
    }

    if (body.action === "add") {
      const error = validateNewAdmin({ name: body.name ?? "", email, password });
      if (error) return NextResponse.json({ error }, { status: 400 });
      if (DUMMY_ACCOUNTS.some((account) => account.email === email)) {
        return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
      }
      const account: StoredAccount = {
        id: `u-admin-${Date.now()}`,
        name: (body.name ?? "").trim(),
        email,
        role: "admin",
        hash: hashPassword(email, password),
      };
      const created = Number(await redis(["HSETNX", ACCOUNTS_KEY, email, JSON.stringify(account)]));
      if (created === 0) return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
      return NextResponse.json({ account: toPublic(account) });
    }

    return NextResponse.json({ error: "Aksi tidak dikenal" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Gagal memproses akun" }, { status: 502 });
  }
}
