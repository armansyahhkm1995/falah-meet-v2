import {
  SUPER_ADMIN_ID,
  listAdminsFrom,
  mergeAccounts,
  readLocalRecords,
  saveLocalRecord,
  toPublicAccount,
  validateAdminInput,
  type PublicAccount,
} from "@/lib/dummyUsers";

// PROTOTIPE: akun bawaan ada di kode; perubahan (admin baru, edit, hapus) disimpan di Redis lewat
// /api/accounts (lintas perangkat). Jika Redis belum dihubungkan (HTTP 503), perubahan hanya
// tersimpan di browser ini.

const callAccounts = (body: unknown) =>
  fetch("/api/accounts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

type AdminInput = { name: string; email: string; password: string };

/// Mengembalikan akun jika email dan kata sandi cocok, atau null.
export async function loginAccount(email: string, password: string): Promise<PublicAccount | null> {
  try {
    const response = await callAccounts({ action: "login", email, password });
    if (response.ok) return ((await response.json()) as { account: PublicAccount }).account;
    if (response.status !== 503) return null;
  } catch {
    // jaringan bermasalah: pakai cadangan lokal
  }
  const normalizedEmail = email.trim().toLowerCase();
  const match = mergeAccounts(readLocalRecords()).find(
    (account) => account.email === normalizedEmail && !account.secretIsHash && account.secret === password,
  );
  return match ? toPublicAccount(match) : null;
}

export async function fetchAdmins(): Promise<PublicAccount[]> {
  try {
    const response = await fetch("/api/accounts", { cache: "no-store" });
    if (response.ok) return ((await response.json()) as { admins: PublicAccount[] }).admins;
  } catch {
    // jaringan bermasalah: pakai cadangan lokal
  }
  return listAdminsFrom(mergeAccounts(readLocalRecords()));
}

/// Hasil operasi akun: pesan galat, atau null jika berhasil.
type Outcome = string | null;

const readError = async (response: Response): Promise<string> => {
  const data = (await response.json().catch(() => null)) as { error?: string } | null;
  return data?.error ?? "Permintaan gagal.";
};

/// Menambah admin baru.
export async function createAdmin(input: AdminInput): Promise<Outcome> {
  const invalid = validateAdminInput(input);
  if (invalid) return invalid;

  try {
    const response = await callAccounts({ action: "add", ...input });
    if (response.ok) return null;
    if (response.status !== 503) return await readError(response);
  } catch {
    // jaringan bermasalah: simpan lokal
  }
  const email = input.email.trim().toLowerCase();
  if (mergeAccounts(readLocalRecords()).some((account) => account.email === email)) return "Email sudah terdaftar.";
  return saveLocalRecord({
    id: `u-admin-${Date.now()}`,
    name: input.name.trim(),
    email,
    role: "admin",
    secret: input.password,
    secretIsHash: false,
  });
}

/// Mengubah admin (hanya super admin). Kata sandi kosong = tidak diubah.
export async function updateAdmin(actorId: string, id: string, input: AdminInput): Promise<Outcome> {
  if (id === SUPER_ADMIN_ID) return "Super admin tidak bisa diubah.";
  const invalid = validateAdminInput(input, { isPasswordOptional: true });
  if (invalid) return invalid;

  try {
    const response = await callAccounts({ action: "update", actorId, id, ...input });
    if (response.ok) return null;
    if (response.status !== 503) return await readError(response);
  } catch {
    // jaringan bermasalah: ubah lokal
  }
  const email = input.email.trim().toLowerCase();
  const records = readLocalRecords();
  const accounts = mergeAccounts(records);
  const target = accounts.find((account) => account.id === id);
  if (!target) return "Admin tidak ditemukan.";
  if (accounts.some((account) => account.id !== id && account.email === email)) return "Email sudah terdaftar.";
  const existing = records.find((record) => record.id === id);
  return saveLocalRecord({
    id,
    name: input.name.trim(),
    email,
    role: target.role,
    ...(input.password !== ""
      ? { secret: input.password, secretIsHash: false }
      : existing?.secret !== undefined && { secret: existing.secret, secretIsHash: existing.secretIsHash }),
  });
}

/// Menghapus admin (hanya super admin).
export async function deleteAdmin(actorId: string, id: string): Promise<Outcome> {
  if (id === SUPER_ADMIN_ID) return "Super admin tidak bisa dihapus.";

  try {
    const response = await callAccounts({ action: "delete", actorId, id });
    if (response.ok) return null;
    if (response.status !== 503) return await readError(response);
  } catch {
    // jaringan bermasalah: hapus lokal
  }
  const target = mergeAccounts(readLocalRecords()).find((account) => account.id === id);
  if (!target) return "Admin tidak ditemukan.";
  return saveLocalRecord({ id, name: target.name, email: target.email, role: target.role, deleted: true });
}
