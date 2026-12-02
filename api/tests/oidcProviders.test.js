import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSdErpOidc } from '../src/modules/auth/repository/sdErpOidc.js';
import { createGoogleOidc } from '../src/modules/auth/repository/googleOidc.js';

const loginArgs = { code: 'c', redirectUri: 'r', codeVerifier: 'v' };

// Token endpoint mengembalikan access_token; endpoint lain (userinfo) mengembalikan profil.
const stubProfile = (profile) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url) => (/get_token|oauth2\.googleapis\.com\/token/.test(String(url)) ? Response.json({ access_token: 'token' }) : Response.json(profile))),
  );

afterEach(() => vi.unstubAllGlobals());

describe('sdErpOidc.fetchUser', () => {
  const oidc = createSdErpOidc({ baseUrl: 'https://erp.test', clientId: 'client', clientSecret: 'secret' });

  it('identitas = email (huruf kecil), walau sub kosong seperti akun Administrator', async () => {
    stubProfile({ sub: null, email: 'Admin@Example.com', name: 'Administrator' });
    expect(await oidc.fetchUser(loginArgs)).toEqual({ email: 'admin@example.com', name: 'Administrator', picture: null });
  });

  it('mengambil foto profil relatif dari SD-ERP dan menjadikannya URL penuh', async () => {
    stubProfile({ email: 'ani@erp.test', name: 'Ani', picture: '/files/ani.png' });
    expect(await oidc.fetchUser(loginArgs)).toEqual({
      email: 'ani@erp.test',
      name: 'Ani',
      picture: 'https://erp.test/files/ani.png',
    });
  });

  it('menolak profil tanpa email', async () => {
    stubProfile({ sub: 'u-1', name: 'X' });
    await expect(oidc.fetchUser(loginArgs)).rejects.toThrow(/tidak memiliki email/);
  });
});

describe('googleOidc', () => {
  const oidc = createGoogleOidc({ clientId: 'client', clientSecret: 'secret', allowedDomains: ['falahtech.co.id'] });

  it('menerima email kantor yang terverifikasi', async () => {
    stubProfile({ email: 'ani@falahtech.co.id', email_verified: true, name: 'Ani' });
    expect(await oidc.fetchUser(loginArgs)).toEqual({ email: 'ani@falahtech.co.id', name: 'Ani', picture: null });
  });

  it('menolak domain di luar daftar bila daftar diisi', async () => {
    stubProfile({ email: 'ani@gmail.com', email_verified: true, name: 'Ani' });
    await expect(oidc.fetchUser(loginArgs)).rejects.toMatchObject({ code: 'FORBIDDEN_DOMAIN' });
  });

  it('daftar domain kosong menerima akun Google mana pun yang terverifikasi', async () => {
    const open = createGoogleOidc({ clientId: 'client', clientSecret: 'secret', allowedDomains: [] });
    stubProfile({ email: 'Ani@Gmail.com', email_verified: true, name: 'Ani' });
    expect(await open.fetchUser(loginArgs)).toEqual({ email: 'ani@gmail.com', name: 'Ani', picture: null });
    stubProfile({ email: 'ani@gmail.com', email_verified: false, name: 'Ani' });
    await expect(open.fetchUser(loginArgs)).rejects.toMatchObject({ code: 'FORBIDDEN_DOMAIN' });
  });

  it('menolak email kantor yang belum terverifikasi', async () => {
    stubProfile({ email: 'ani@falahtech.co.id', email_verified: false, name: 'Ani' });
    await expect(oidc.fetchUser(loginArgs)).rejects.toMatchObject({ code: 'FORBIDDEN_DOMAIN' });
  });

  it('allowlist email: hanya email terdaftar yang boleh masuk', async () => {
    const listed = createGoogleOidc({ clientId: 'c', clientSecret: 's', allowedDomains: [], allowedEmails: ['ani@gmail.com'] });
    stubProfile({ email: 'Ani@gmail.com', email_verified: true, name: 'Ani' });
    expect((await listed.fetchUser(loginArgs)).email).toBe('ani@gmail.com');
    stubProfile({ email: 'budi@gmail.com', email_verified: true, name: 'Budi' });
    await expect(listed.fetchUser(loginArgs)).rejects.toMatchObject({ code: 'FORBIDDEN_DOMAIN' });
  });

  it('URL login memakai PKCE dan petunjuk domain', () => {
    const url = new URL(oidc.buildAuthorizeUrl({ redirectUri: 'http://localhost:7001/api/auth/callback', state: 's', codeChallenge: 'c' }));
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('hd')).toBe('falahtech.co.id');
  });
});
