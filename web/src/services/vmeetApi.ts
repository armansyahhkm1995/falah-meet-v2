import { findAccount } from "@/lib/dummyUsers";
import { markRoomHost } from "@/lib/roomHosts";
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
    return JSON.parse(raw) as CurrentUser;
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
    await wait();
    const account = findAccount(email, password);
    if (!account) throw new InvalidCredentialsError("Email atau kata sandi salah");
    const user: CurrentUser = {
      id: account.id,
      name: account.name,
      email: account.email,
      picture: null,
      provider: "dev",
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return user;
  },
  createRoom: async () => {
    await wait();
    const code = makeRoomCode();
    // Pembuat ruang menjadi host (satu-satunya yang boleh memakai tool rapat).
    const creator = readUser();
    if (creator) markRoomHost(code, creator.id);
    return { code };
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
