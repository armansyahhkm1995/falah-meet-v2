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

export const toPublicAccount = ({ id, name, email, role }: DummyAccount): PublicAccount => ({ id, name, email, role });

export const findBuiltInAccount = (email: string, password: string) =>
  DUMMY_ACCOUNTS.find((account) => account.email === email.trim().toLowerCase() && account.password === password);

export const MIN_PASSWORD_LENGTH = 6;

/// Validasi admin baru (dipakai klien dan route API). Mengembalikan pesan galat, atau null jika valid.
export function validateNewAdmin(input: { name: string; email: string; password: string }): string | null {
  if (!input.name.trim()) return "Nama wajib diisi.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return "Format email tidak valid.";
  if (input.password.length < MIN_PASSWORD_LENGTH) return `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`;
  return null;
}

// ---- Cadangan lokal: dipakai hanya jika Redis belum dihubungkan (admin baru tersimpan di browser ini).

const LOCAL_ACCOUNTS_KEY = "vmeet-prototype-extra-admins";

const readLocalAccounts = (): DummyAccount[] => {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as DummyAccount[]) : [];
  } catch {
    return [];
  }
};

export const findLocalAccount = (email: string, password: string) =>
  readLocalAccounts().find((account) => account.email === email.trim().toLowerCase() && account.password === password);

export const listLocalAdmins = (): PublicAccount[] => readLocalAccounts().map(toPublicAccount);

export function addLocalAdmin(input: { name: string; email: string; password: string }): string | null {
  const email = input.email.trim().toLowerCase();
  if ([...DUMMY_ACCOUNTS, ...readLocalAccounts()].some((account) => account.email === email)) {
    return "Email sudah terdaftar.";
  }
  const account: DummyAccount = {
    id: `u-admin-${Date.now()}`,
    name: input.name.trim(),
    email,
    password: input.password,
    role: "admin",
  };
  try {
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify([...readLocalAccounts(), account]));
  } catch {
    return "Tidak bisa menyimpan di browser ini.";
  }
  return null;
}
