import {
  DUMMY_ACCOUNTS,
  addLocalAdmin,
  findBuiltInAccount,
  findLocalAccount,
  listLocalAdmins,
  toPublicAccount,
  validateNewAdmin,
  type PublicAccount,
} from "@/lib/dummyUsers";

// PROTOTIPE: akun bawaan ada di kode; admin tambahan disimpan di Redis lewat /api/accounts (lintas
// perangkat). Jika Redis belum dihubungkan (HTTP 503), admin tambahan hanya tersimpan di browser ini.

const callAccounts = (body: unknown) =>
  fetch("/api/accounts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/// Mengembalikan akun jika email dan kata sandi cocok, atau null.
export async function loginAccount(email: string, password: string): Promise<PublicAccount | null> {
  const builtIn = findBuiltInAccount(email, password);
  if (builtIn) return toPublicAccount(builtIn);

  try {
    const response = await callAccounts({ action: "login", email, password });
    if (response.ok) return ((await response.json()) as { account: PublicAccount }).account;
    if (response.status !== 503) return null;
  } catch {
    // jaringan bermasalah: coba cadangan lokal
  }
  const local = findLocalAccount(email, password);
  return local ? toPublicAccount(local) : null;
}

export async function fetchAdmins(): Promise<PublicAccount[]> {
  const builtIn = DUMMY_ACCOUNTS.filter((account) => account.role === "admin").map(toPublicAccount);
  try {
    const response = await fetch("/api/accounts", { cache: "no-store" });
    if (response.ok) return [...builtIn, ...((await response.json()) as { admins: PublicAccount[] }).admins];
  } catch {
    // jaringan bermasalah: pakai cadangan lokal
  }
  return [...builtIn, ...listLocalAdmins()];
}

/// Menambah admin baru. Mengembalikan pesan galat, atau null jika berhasil.
export async function createAdmin(input: { name: string; email: string; password: string }): Promise<string | null> {
  const invalid = validateNewAdmin(input);
  if (invalid) return invalid;

  try {
    const response = await callAccounts({ action: "add", ...input });
    if (response.ok) return null;
    if (response.status !== 503) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      return data?.error ?? "Gagal menambahkan admin.";
    }
  } catch {
    // jaringan bermasalah: simpan lokal
  }
  return addLocalAdmin(input);
}
