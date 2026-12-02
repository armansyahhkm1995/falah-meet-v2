import { makeRoomCode } from "@/lib/roomCode";

// PROTOTIPE: tidak ada backend. Sesi dan ruang rapat disimulasikan di browser (localStorage).
// Tim BE: ganti isi objek `vmeetApi` ini dengan pemanggilan API sebenarnya (login SSO, buat ruang, token LiveKit).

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

const SESSION_KEY = "vmeet-prototype-user";
const LATENCY_MS = 250;

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, LATENCY_MS));

const readUser = (): CurrentUser | null => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as CurrentUser) : null;
  } catch {
    return null;
  }
};

export const signInPrototype = (name: string) => {
  const trimmed = name.trim() || "Pengguna Falah";
  const user: CurrentUser = {
    id: `dev-${trimmed.toLowerCase().replace(/\s+/g, "-")}`,
    name: trimmed,
    email: `${trimmed.toLowerCase().replace(/\s+/g, ".")}@falah.one`,
    picture: null,
    provider: "dev",
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
};

export const vmeetApi = {
  getAuthProviders: async () => ({ providers: ["dev"] as AuthProvider[], googleAllowedDomains: [] as string[] }),
  getCurrentUser: async (): Promise<CurrentUser> => {
    await wait();
    const user = readUser();
    if (!user) throw new UnauthenticatedError("Belum masuk");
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
