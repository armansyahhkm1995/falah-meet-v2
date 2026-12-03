// PROTOTIPE: akun dummy untuk mencoba peran admin dan anggota. Tim BE: ganti dengan autentikasi sebenarnya.

export type UserRole = "admin" | "member";

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  member: "Anggota",
};

export type DummyAccount = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
};

export type PublicAccount = Pick<DummyAccount, "id" | "name" | "email" | "role">;

export const DUMMY_ACCOUNTS: DummyAccount[] = [
  { id: "u-admin-1", name: "Super Admin", email: "admin@falah.one", password: "admin123", role: "admin" },
  { id: "u-admin-2", name: "Rina Kusuma", email: "rina.kusuma@falah.one", password: "admin123", role: "admin" },
  { id: "u-admin-3", name: "Bagas Pratama", email: "bagas.pratama@falah.one", password: "admin123", role: "admin" },
  { id: "u-member-1", name: "Dewi Lestari", email: "dewi.lestari@falah.one", password: "user123", role: "member" },
  { id: "u-member-2", name: "Fajar Nugroho", email: "fajar.nugroho@falah.one", password: "user123", role: "member" },
];

/// Satu-satunya super admin: boleh mengedit dan menghapus admin lain.
export const SUPER_ADMIN_ID = "u-admin-1";
export const isSuperAdminId = (id?: string) => id === SUPER_ADMIN_ID;

export const toPublicAccount = ({ id, name, email, role }: PublicAccount): PublicAccount => ({ id, name, email, role });

export const MIN_PASSWORD_LENGTH = 6;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/// Validasi data admin (dipakai klien dan route API). `password` kosong diperbolehkan saat edit.
/// Mengembalikan pesan galat, atau null jika valid.
export function validateAdminInput(
  input: { name: string; email: string; password: string },
  options: { isPasswordOptional?: boolean } = {},
): string | null {
  if (!input.name.trim()) return "Nama wajib diisi.";
  if (!EMAIL_PATTERN.test(input.email.trim())) return "Format email tidak valid.";
  const isPasswordSkipped = options.isPasswordOptional && input.password === "";
  if (!isPasswordSkipped && input.password.length < MIN_PASSWORD_LENGTH) {
    return `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`;
  }
  return null;
}

// ---- Catatan perubahan akun. Akun bawaan di atas dapat diubah/dihapus lewat catatan ini, dan admin
// baru ditambahkan lewat catatan ini. Disimpan di Redis (lintas perangkat) atau localStorage (cadangan).

export type AccountRecord = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  /// Kata sandi baru (teks biasa di cadangan lokal, hash di Redis). Kosong = pakai yang sebelumnya.
  secret?: string;
  secretIsHash?: boolean;
  deleted?: boolean;
};

export type EffectiveAccount = PublicAccount & { secret: string; secretIsHash: boolean };

/// Akun yang berlaku = akun bawaan + catatan perubahan (ubah, hapus, atau tambah).
export function mergeAccounts(records: AccountRecord[]): EffectiveAccount[] {
  const accounts = new Map<string, EffectiveAccount>();
  DUMMY_ACCOUNTS.forEach((account) =>
    accounts.set(account.id, { ...toPublicAccount(account), secret: account.password, secretIsHash: false }),
  );
  for (const record of records) {
    if (record.deleted) {
      accounts.delete(record.id);
      continue;
    }
    const base = accounts.get(record.id);
    accounts.set(record.id, {
      id: record.id,
      name: record.name,
      email: record.email,
      role: record.role,
      secret: record.secret ?? base?.secret ?? "",
      secretIsHash: record.secret !== undefined ? Boolean(record.secretIsHash) : (base?.secretIsHash ?? false),
    });
  }
  return [...accounts.values()];
}

export const listAdminsFrom = (accounts: EffectiveAccount[]): PublicAccount[] =>
  accounts.filter((account) => account.role === "admin").map(toPublicAccount);

// ---- Cadangan lokal: dipakai hanya jika Redis belum dihubungkan (perubahan hanya di browser ini).

const LOCAL_RECORDS_KEY = "vmeet-prototype-account-records";

export const readLocalRecords = (): AccountRecord[] => {
  try {
    const raw = localStorage.getItem(LOCAL_RECORDS_KEY);
    return raw ? (JSON.parse(raw) as AccountRecord[]) : [];
  } catch {
    return [];
  }
};

/// Menyimpan/menimpa catatan untuk satu akun. Mengembalikan pesan galat, atau null jika berhasil.
export function saveLocalRecord(record: AccountRecord): string | null {
  try {
    const others = readLocalRecords().filter((item) => item.id !== record.id);
    localStorage.setItem(LOCAL_RECORDS_KEY, JSON.stringify([...others, record]));
    return null;
  } catch {
    return "Tidak bisa menyimpan di browser ini.";
  }
}
