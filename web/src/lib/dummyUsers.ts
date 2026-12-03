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

export const findAccount = (email: string, password: string) =>
  DUMMY_ACCOUNTS.find((account) => account.email === email.trim().toLowerCase() && account.password === password);

/// Daftar pengguna berperan admin (tanpa kata sandi), untuk tab Admin di Setelan.
export const listAdmins = () =>
  DUMMY_ACCOUNTS.filter((account) => account.role === "admin").map(({ id, name, email, role }) => ({ id, name, email, role }));
