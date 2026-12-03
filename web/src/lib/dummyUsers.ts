// PROTOTIPE: akun dummy untuk login. Hak memakai tool rapat tidak bergantung pada akun, melainkan pada siapa yang
// membuat ruang rapat (lihat lib/roomHosts.ts). Tim BE: ganti dengan autentikasi sebenarnya.

export type DummyAccount = {
  id: string;
  name: string;
  email: string;
  password: string;
};

export const DUMMY_ACCOUNTS: DummyAccount[] = [
  { id: "u-1", name: "Arman Hakim", email: "arman@falah.one", password: "falah123" },
  { id: "u-2", name: "Rina Kusuma", email: "rina.kusuma@falah.one", password: "falah123" },
  { id: "u-3", name: "Bagas Pratama", email: "bagas.pratama@falah.one", password: "falah123" },
  { id: "u-4", name: "Dewi Lestari", email: "dewi.lestari@falah.one", password: "falah123" },
  { id: "u-5", name: "Fajar Nugroho", email: "fajar.nugroho@falah.one", password: "falah123" },
];

export const findAccount = (email: string, password: string) => {
  const normalizedEmail = email.trim().toLowerCase();
  return DUMMY_ACCOUNTS.find((account) => account.email === normalizedEmail && account.password === password) ?? null;
};
