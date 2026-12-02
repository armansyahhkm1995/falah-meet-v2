import { z } from 'zod';

const splitUrls = (value) => value.split(',').map((url) => url.trim().replace(/\/$/, '')).filter(Boolean);
const splitList = (value) => (value ?? '').split(',').map((item) => item.trim().toLowerCase()).filter(Boolean);
const isUrl = (value) => URL.canParse(value);

const configSchema = z
  .object({
    APP_ENV: z.enum(['dev', 'qa', 'stg', 'prod']),
    APP_PORT: z.coerce.number().int().positive(),
    // Satu atau beberapa URL (pisah koma), mis. localhost + IP LAN untuk uji dari PC lain. Yang pertama = utama.
    APP_PUBLIC_URL: z.string().refine((value) => splitUrls(value).every(isUrl), 'Berisi URL tidak valid'),
    SESSION_SECRET: z.string().min(32),
    LIVEKIT_API_KEY: z.string().min(1),
    LIVEKIT_API_SECRET: z.string().min(32),
    // Boleh memuat `{host}` = hostname yang dibuka browser (mis. ws://{host}:7880 untuk uji LAN).
    LIVEKIT_PUBLIC_URL: z.string().refine((value) => isUrl(value.replace('{host}', 'localhost')), 'URL tidak valid'),
    SSO_BASE_URL: z.string().url().optional(),
    SSO_CLIENT_ID: z.string().min(1).optional(),
    SSO_CLIENT_SECRET: z.string().min(1).optional(),
    GOOGLE_CLIENT_ID: z.string().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
    GOOGLE_ALLOWED_DOMAINS: z.string().min(1).optional(),
    GOOGLE_ALLOWED_EMAILS: z.string().min(1).optional(),
  })
  .refine((env) => !env.GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_SECRET, {
    message: 'GOOGLE_CLIENT_SECRET wajib jika GOOGLE_CLIENT_ID diisi',
  })
  .refine(
    (env) => env.APP_ENV === 'dev' || (env.SSO_BASE_URL && env.SSO_CLIENT_ID && env.SSO_CLIENT_SECRET),
    { message: 'SSO_BASE_URL, SSO_CLIENT_ID dan SSO_CLIENT_SECRET wajib di luar APP_ENV=dev' },
  );


export function loadConfig(env = process.env) {
  // Variabel kosong (`SSO_CLIENT_ID=`) diperlakukan sebagai tidak diisi.
  const result = configSchema.safeParse(Object.fromEntries(Object.entries(env).filter(([, value]) => value !== '')));
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join('.') || 'config'}: ${issue.message}`);
    throw new Error(`Konfigurasi tidak valid:\n- ${problems.join('\n- ')}`);
  }
  const env_ = result.data;
  return {
    appEnv: env_.APP_ENV,
    port: env_.APP_PORT,
    publicUrls: splitUrls(env_.APP_PUBLIC_URL),
    sessionSecret: env_.SESSION_SECRET,
    livekit: { apiKey: env_.LIVEKIT_API_KEY, apiSecret: env_.LIVEKIT_API_SECRET, publicUrl: env_.LIVEKIT_PUBLIC_URL },
    sso: env_.SSO_CLIENT_ID
      ? { baseUrl: env_.SSO_BASE_URL, clientId: env_.SSO_CLIENT_ID, clientSecret: env_.SSO_CLIENT_SECRET }
      : null,
    google: env_.GOOGLE_CLIENT_ID
      ? {
          clientId: env_.GOOGLE_CLIENT_ID,
          clientSecret: env_.GOOGLE_CLIENT_SECRET,
          allowedDomains: splitList(env_.GOOGLE_ALLOWED_DOMAINS),
          allowedEmails: splitList(env_.GOOGLE_ALLOWED_EMAILS),
        }
      : null,
  };
}
