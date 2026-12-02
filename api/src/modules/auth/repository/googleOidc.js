import { AppError, badGateway } from '../../../shared/errors/appError.js';

const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';

// Adapter login Google (OIDC). Email wajib terverifikasi oleh Google, lalu harus ada di
// `allowedEmails` ATAU berdomain `allowedDomains`. Kedua daftar kosong = akun Google mana pun boleh.
// Pembatasan ditegakkan di sini (server), tidak bergantung pada daftar test user Google.
export function createGoogleOidc({ clientId, clientSecret, allowedDomains, allowedEmails = [] }) {
  const isOpenToAll = allowedDomains.length === 0 && allowedEmails.length === 0;

  return {
    buildAuthorizeUrl({ redirectUri, state, codeChallenge }) {
      const url = new URL(AUTHORIZE_URL);
      url.search = new URLSearchParams({
        response_type: 'code',
        client_id: clientId,
        redirect_uri: redirectUri,
        scope: 'openid email profile',
        state,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
        prompt: 'select_account',
        // Petunjuk UI saja (memilih akun kantor); pembatasan sebenarnya di fetchUser.
        ...(allowedDomains.length === 1 && { hd: allowedDomains[0] }),
      }).toString();
      return url.toString();
    },

    async fetchUser({ code, redirectUri, codeVerifier }) {
      const tokenResponse = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
          client_id: clientId,
          client_secret: clientSecret,
          code_verifier: codeVerifier,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!tokenResponse.ok) throw badGateway(`Google menolak penukaran code (HTTP ${tokenResponse.status})`);
      const { access_token: accessToken } = await tokenResponse.json();

      const profileResponse = await fetch(USERINFO_URL, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (!profileResponse.ok) throw badGateway(`Google gagal mengirim profil (HTTP ${profileResponse.status})`);
      const profile = await profileResponse.json();

      const email = typeof profile.email === 'string' ? profile.email.toLowerCase() : '';
      const domain = email.split('@')[1];
      const isAllowed = isOpenToAll || allowedEmails.includes(email) || allowedDomains.includes(domain);
      if (!email || !profile.email_verified || !isAllowed) {
        throw new AppError('FORBIDDEN_DOMAIN', 'Akun Google ini tidak diizinkan masuk', 403);
      }
      const picture = typeof profile.picture === 'string' && profile.picture.trim() ? profile.picture.trim() : null;
      return { email, name: profile.name || email, picture };
    },
  };
}
