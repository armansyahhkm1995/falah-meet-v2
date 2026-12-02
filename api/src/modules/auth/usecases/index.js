import { createHash, randomBytes } from 'node:crypto';
import { unauthorized, validationError } from '../../../shared/errors/appError.js';

const base64Url = (buffer) => buffer.toString('base64url');

// Hanya path relatif milik aplikasi ini; mencegah open redirect (`//evil.com`, `https://...`).
export const sanitizeReturnTo = (value) =>
  typeof value === 'string' && /^\/(?![/\\])/.test(value) ? value : '/';

// providers: { sderp?: adapter, google?: adapter }. Setiap adapter: buildAuthorizeUrl + fetchUser → { email, name }.
export function createAuthUsecases({ providers }) {
  return {
    listProviders() {
      return Object.keys(providers);
    },

    // publicUrl = alamat yang dibuka browser (sudah divalidasi controller); callback kembali ke alamat yang sama.
    startLogin({ provider, returnTo, publicUrl }) {
      const oidc = providers[provider];
      if (!oidc) throw validationError([{ field: 'provider', message: `Provider login tidak tersedia: ${provider}` }]);
      const state = base64Url(randomBytes(24));
      const codeVerifier = base64Url(randomBytes(32));
      const codeChallenge = base64Url(createHash('sha256').update(codeVerifier).digest());
      const redirectUri = `${publicUrl}/api/auth/callback`;
      return {
        pending: { provider, state, codeVerifier, redirectUri, returnTo: sanitizeReturnTo(returnTo) },
        authorizeUrl: oidc.buildAuthorizeUrl({ redirectUri, state, codeChallenge }),
      };
    },

    async finishLogin({ pending, code, state }) {
      if (!pending || !code || state !== pending.state || !providers[pending.provider]) throw unauthorized();
      const { email, name, picture = null } = await providers[pending.provider].fetchUser({
        code,
        redirectUri: pending.redirectUri,
        codeVerifier: pending.codeVerifier,
      });
      return { user: { id: email, email, name, picture, provider: pending.provider }, returnTo: pending.returnTo };
    },

    // Hanya dipanggil saat APP_ENV=dev tanpa provider SSO (dijaga di dependencies dan config).
    devLogin({ name, returnTo }) {
      const displayName = (typeof name === 'string' && name.trim().slice(0, 60)) || 'Dev User';
      const slug = displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      return {
        user: { id: `dev:${slug}`, email: null, name: displayName, picture: null, provider: 'dev' },
        returnTo: sanitizeReturnTo(returnTo),
      };
    },
  };
}
