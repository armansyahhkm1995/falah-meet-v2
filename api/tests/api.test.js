import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config.js';
import { createDependencies } from '../src/core/dependencies.js';
import { createApp } from '../src/main/app.js';
import { sanitizeReturnTo } from '../src/modules/auth/usecases/index.js';
import { generateRoomCode } from '../src/modules/room/usecases/index.js';
import { ROOM_CODE_PATTERN } from '../src/modules/room/schemas/roomSchemas.js';
import { resolvePublicUrl } from '../src/shared/helpers/publicUrl.js';

const baseEnv = {
  APP_ENV: 'dev',
  APP_PORT: '7002',
  APP_PUBLIC_URL: 'http://localhost:7001',
  SESSION_SECRET: 'x'.repeat(32),
  LIVEKIT_API_KEY: 'test_key',
  LIVEKIT_API_SECRET: 's'.repeat(32),
  LIVEKIT_PUBLIC_URL: 'ws://127.0.0.1:7880',
};

const decodeJwt = (jwt) => JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString());

describe('config', () => {
  it('menolak non-dev tanpa SSO', () => {
    expect(() => loadConfig({ ...baseEnv, APP_ENV: 'prod' })).toThrow(/SSO_BASE_URL/);
  });
  it('menolak Google tanpa secret', () => {
    expect(() => loadConfig({ ...baseEnv, GOOGLE_CLIENT_ID: 'id' })).toThrow(/GOOGLE_CLIENT_SECRET/);
  });
  it('Google tanpa daftar domain = akun Google mana pun', () => {
    expect(loadConfig({ ...baseEnv, GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 's', GOOGLE_ALLOWED_DOMAINS: '' }).google.allowedDomains).toEqual([]);
  });
  it('menerima dev tanpa SSO', () => {
    expect(loadConfig(baseEnv).sso).toBeNull();
  });
});

describe('helpers', () => {
  it('sanitizeReturnTo hanya menerima path relatif', () => {
    expect(sanitizeReturnTo('/abc-defg-hij')).toBe('/abc-defg-hij');
    expect(sanitizeReturnTo('//evil.com')).toBe('/');
    expect(sanitizeReturnTo('/\\evil.com')).toBe('/');
    expect(sanitizeReturnTo('https://evil.com')).toBe('/');
    expect(sanitizeReturnTo(undefined)).toBe('/');
  });
  it('resolvePublicUrl hanya memakai origin yang terdaftar', () => {
    const urls = ['http://localhost:7001', 'http://192.168.1.5:7001'];
    const fakeReq = (headers) => ({ protocol: 'http', get: (name) => headers[name] });
    expect(resolvePublicUrl(fakeReq({ 'x-forwarded-host': '192.168.1.5:7001' }), urls)).toBe('http://192.168.1.5:7001');
    expect(resolvePublicUrl(fakeReq({ host: 'evil.com' }), urls)).toBe('http://localhost:7001');
  });
  it('kode rapat sesuai format', () => {
    for (let i = 0; i < 50; i++) expect(generateRoomCode()).toMatch(ROOM_CODE_PATTERN);
  });
});

describe('HTTP API (dev login)', () => {
  let server;
  let baseUrl;
  beforeAll(async () => {
    const config = loadConfig(baseEnv);
    server = createApp({ config, routes: createDependencies(config).routes }).listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  });
  afterAll(() => server.close());

  it('menolak token tanpa login', async () => {
    const response = await fetch(`${baseUrl}/rooms/abc-defg-hij/tokens`, { method: 'POST' });
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe('UNAUTHENTICATED');
  });

  it('login dev lalu membuat token LiveKit untuk room tersebut saja', async () => {
    const login = await fetch(`${baseUrl}/auth/login?name=Budi&returnTo=/abc-defg-hij`, { redirect: 'manual' });
    expect(login.status).toBe(302);
    expect(login.headers.get('location')).toBe('/abc-defg-hij');
    const cookie = login.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');

    const me = await (await fetch(`${baseUrl}/users/me`, { headers: { cookie } })).json();
    expect(me.data).toEqual({ id: 'dev:budi', email: null, name: 'Budi', picture: null, provider: 'dev' });

    const response = await fetch(`${baseUrl}/rooms/abc-defg-hij/tokens`, { method: 'POST', headers: { cookie } });
    expect(response.status).toBe(201);
    const { data, meta } = await response.json();
    expect(meta.requestId).toBeTruthy();
    expect(data.serverUrl).toBe('ws://127.0.0.1:7880');
    const claims = decodeJwt(data.token);
    expect(claims.sub).toBe('dev:budi');
    expect(claims.video).toMatchObject({ roomJoin: true, room: 'abc-defg-hij', canUpdateOwnMetadata: true });
  });

  it('callback tanpa login yang sedang berjalan kembali ke /login dengan kode error', async () => {
    const response = await fetch(`${baseUrl}/auth/callback?code=x&state=y`, { redirect: 'manual' });
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('/login?error=UNAUTHENTICATED');
  });

  it('daftar provider saat dev login', async () => {
    const { data } = await (await fetch(`${baseUrl}/auth/providers`)).json();
    expect(data).toEqual({ providers: ['dev'], googleAllowedDomains: [] });
  });

  it('menolak kode rapat yang salah format', async () => {
    const login = await fetch(`${baseUrl}/auth/login?name=Ani`, { redirect: 'manual' });
    const cookie = login.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
    const response = await fetch(`${baseUrl}/rooms/BAD/tokens`, { method: 'POST', headers: { cookie } });
    expect(response.status).toBe(422);
  });
});
