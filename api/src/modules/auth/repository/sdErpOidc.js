import { badGateway } from '../../../shared/errors/appError.js';

const resolvePictureUrl = (baseUrl, rawPicture) => {
  if (typeof rawPicture !== 'string') return null;
  const trimmed = rawPicture.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${baseUrl.replace(/\/+$/, '')}${trimmed}`;
  return null;
};

// Adapter SSO SD-ERP (Frappe OAuth2). Satu-satunya file yang tahu soal Frappe;
// ganti file ini untuk pindah ke Keycloak.
// Identitas diambil dari endpoint userinfo (lewat TLS, server-ke-server), bukan dari id_token:
// id_token Frappe ditandatangani HS256 tanpa JWKS dan issuer-nya masih http://.
export function createSdErpOidc({ baseUrl, clientId, clientSecret }) {
  const endpoint = (method) => `${baseUrl}/api/method/frappe.integrations.oauth2.${method}`;

  return {
    buildAuthorizeUrl({ redirectUri, state, codeChallenge }) {
      const url = new URL(endpoint('authorize'));
      url.search = new URLSearchParams({
        response_type: 'code',
        client_id: clientId,
        redirect_uri: redirectUri,
        scope: 'openid email profile',
        state,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
      }).toString();
      return url.toString();
    },

    async fetchUser({ code, redirectUri, codeVerifier }) {
      const tokenResponse = await fetch(endpoint('get_token'), {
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
      if (!tokenResponse.ok) throw badGateway(`SSO menolak penukaran code (HTTP ${tokenResponse.status})`);
      const { access_token: accessToken } = await tokenResponse.json();

      const profileResponse = await fetch(endpoint('openid_profile'), {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (!profileResponse.ok) throw badGateway(`SSO gagal mengirim profil (HTTP ${profileResponse.status})`);
      const profile = await profileResponse.json();
      // Identitas = email (unik per User di Frappe), sama dengan login Google, sehingga satu orang
      // punya identitas yang sama lewat provider mana pun. `sub` Frappe juga kosong untuk sebagian akun.
      const email = typeof profile.email === 'string' ? profile.email.toLowerCase() : '';
      // Hanya nama field (bukan nilainya) yang dimasukkan ke pesan, untuk diagnosis tanpa membocorkan data.
      if (!email) throw badGateway(`Profil SSO tidak memiliki email (field: ${Object.keys(profile).join(', ')})`);

      return {
        email,
        name: profile.name || email,
        picture: resolvePictureUrl(baseUrl, profile.picture ?? profile.user_image),
      };
    },
  };
}
