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

export const DUMMY_ACCOUNTS: DummyAccount[] = [
  { id: "u-admin-1", name: "Super Admin", email: "admin@falah.one", password: "admin123", role: "admin" },
  { id: "u-admin-2", name: "Rina Kusuma", email: "rina.kusuma@falah.one", password: "admin123", role: "admin" },
  { id: "u-admin-3", name: "Bagas Pratama", email: "bagas.pratama@falah.one", password: "admin123", role: "admin" },
  { id: "u-member-1", name: "Dewi Lestari", email: "dewi.lestari@falah.one", password: "user123", role: "member" },
  { id: "u-member-2", name: "Fajar Nugroho", email: "fajar.nugroho@falah.one", password: "user123", role: "member" },
];

const EXTRA_ACCOUNTS_KEY = "vmeet-prototype-extra-admins";

// Admin yang ditambahkan lewat menu Admin. PROTOTIPE: hanya tersimpan di browser ini (localStorage).
const readExtraAccounts = (): DummyAccount[] => {
  try {
    const raw = localStorage.getItem(EXTRA_ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as DummyAccount[]) : [];
  } catch {
    return [];
  }
};

const allAccounts = () => [...DUMMY_ACCOUNTS, ...readExtraAccounts()];

export const findAccount = (email: string, password: string) =>
  allAccounts().find((account) => account.email === email.trim().toLowerCase() && account.password === password);

/// Daftar pengguna berperan admin (tanpa kata sandi), untuk tab Admin di Setelan.
export const listAdmins = () =>
  allAccounts()
    .filter((account) => account.role === "admin")
    .map(({ id, name, email, role }) => ({ id, name, email, role }));

export const MIN_PASSWORD_LENGTH = 6;

type AddAdminResult = { ok: true } | { ok: false; error: string };

/// Menambah pengguna baru sebagai admin. Tim BE: ganti dengan endpoint manajemen pengguna.
export function addAdminAccount(input: { name: string; email: string; password: string }): AddAdminResult {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name) return { ok: false, error: "Nama wajib diisi." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Format email tidak valid." };
  if (input.password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.` };
  }
  if (allAccounts().some((account) => account.email === email)) {
    return { ok: false, error: "Email sudah terdaftar." };
  }
  const account: DummyAccount = {
    id: `u-admin-${Date.now()}`,
    name,
    email,
    password: input.password,
    role: "admin",
  };
  try {
    localStorage.setItem(EXTRA_ACCOUNTS_KEY, JSON.stringify([...readExtraAccounts(), account]));
  } catch {
    return { ok: false, error: "Tidak bisa menyimpan di browser ini." };
  }
  return { ok: true };
}
