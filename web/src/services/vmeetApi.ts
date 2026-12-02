import { z } from "zod";

// Validasi di boundary (SOP FE #4): respons API tidak dipercaya mentah-mentah.
const envelope = <T extends z.ZodTypeAny>(data: T) => z.object({ success: z.literal(true), data });

const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().nullable(),
  picture: z.string().nullable().optional().default(null),
  provider: z.enum(["sderp", "google", "dev"]),
});
const roomSchema = z.object({ code: z.string() });
const roomTokenSchema = z.object({ token: z.string(), serverUrl: z.string() });
const authProvidersSchema = z.object({
  providers: z.array(z.enum(["sderp", "google", "dev"])),
  googleAllowedDomains: z.array(z.string()),
});

export type AuthProvider = z.infer<typeof authProvidersSchema>["providers"][number];

export type CurrentUser = z.infer<typeof userSchema>;
export type RoomToken = z.infer<typeof roomTokenSchema>;

export class UnauthenticatedError extends Error {}

async function request<T extends z.ZodTypeAny>(path: string, schema: T, init?: RequestInit): Promise<z.infer<T>> {
  const response = await fetch(path, { credentials: "same-origin", ...init });
  if (response.status === 401) throw new UnauthenticatedError("Sesi berakhir");
  if (!response.ok) throw new Error(`Permintaan gagal (HTTP ${response.status})`);
  return envelope(schema).parse(await response.json()).data;
}

export const vmeetApi = {
  getAuthProviders: () => request("/api/auth/providers", authProvidersSchema),
  getCurrentUser: () => request("/api/users/me", userSchema),
  createRoom: () => request("/api/rooms", roomSchema, { method: "POST" }),
  createRoomToken: (code: string) =>
    request(`/api/rooms/${encodeURIComponent(code)}/tokens`, roomTokenSchema, { method: "POST" }),
  logout: () => fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }),
};

export const buildLoginUrl = (provider: AuthProvider, returnTo: string, devName?: string) => {
  const params = new URLSearchParams({ provider, returnTo, ...(devName && { name: devName }) });
  return `/api/auth/login?${params}`;
};

// replace (bukan push): halaman yang butuh login tidak tertinggal di history, jadi Back tidak kembali ke sana.
// Muat ulang penuh agar cache query sesi lama ikut terbuang.
export const redirectToLogin = (returnTo: string = window.location.pathname) =>
  window.location.replace(`/login?returnTo=${encodeURIComponent(returnTo)}`);
