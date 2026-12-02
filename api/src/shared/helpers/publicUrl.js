// URL publik yang sedang dipakai browser (localhost, IP LAN, atau domain), hanya bila terdaftar di
// APP_PUBLIC_URL. Selain itu dipakai URL utama, agar Host header palsu tidak bisa membelokkan redirect OAuth.
export function resolvePublicUrl(req, publicUrls) {
  const requestOrigin = `${req.protocol}://${req.get('x-forwarded-host') ?? req.get('host')}`;
  return publicUrls.includes(requestOrigin) ? requestOrigin : publicUrls[0];
}
