import type { UserRole } from "@/lib/dummyUsers";
import { loginAccount } from "@/services/accountsApi";
import { makeRoomCode } from "@/lib/roomCode";

// PROTOTIPE: tidak ada backend. Sesi dan ruang rapat disimulasikan di browser (localStorage).
// Tim BE: ganti isi objek `vmeetApi` ini dengan pemanggilan API sebenarnya (login, buat ruang, token LiveKit).

export type AuthProvider = "sderp" | "google" | "dev";

export type CurrentUser = {
  id: string;
  name: string;
  email: string | null;
  picture: string | null;
  provider: AuthProvider;
  role: UserRole;
};

export type RoomToken = { token: string; serverUrl: string };

export class UnauthenticatedError extends Error {}
export class InvalidCredentialsError extends Error {}

const SESSION_KEY = "vmeet-prototype-user";
const LATENCY_MS = 250;

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, LATENCY_MS));

const readUser = (): CurrentUser | null => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CurrentUser;
    // Sesi dari versi lama (tanpa peran) dianggap tidak valid.
    return parsed.role ? parsed : null;
  } catch {
    return null;
  }
};

export const vmeetApi = {
  getAuthProviders: async () => ({ providers: ["dev"] as AuthProvider[], googleAllowedDomains: [] as string[] }),
  getCurrentUser: async (): Promise<CurrentUser> => {
    await wait();
    const user = readUser();
    if (!user) throw new UnauthenticatedError("Belum masuk");
    return user;
  },
  /// Login dengan email dan kata sandi dummy (lihat lib/dummyUsers.ts).
  signIn: async (email: string, password: string): Promise<CurrentUser> => {
    const account = await loginAccount(email, password);
    if (!account) throw new InvalidCredentialsError("Email atau kata sandi salah");
    const user: CurrentUser = {
      id: account.id,
      name: account.name,
      email: account.email,
      picture: null,
      provider: "dev",
      role: account.role,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return user;
  },
  createRoom: async () => {
    await wait();
    return { code: makeRoomCode() };
  },
  createRoomToken: async (code: string): Promise<RoomToken> => {
    void code;
    await wait();
    return { token: "prototype", serverUrl: "" };
  },
  logout: async () => {
    localStorage.removeItem(SESSION_KEY);
  },
};

// replace (bukan push): halaman yang butuh login tidak tertinggal di history.
export const redirectToLogin = (returnTo: string = window.location.pathname) =>
  window.location.replace(`/login?returnTo=${encodeURIComponent(returnTo)}`);
