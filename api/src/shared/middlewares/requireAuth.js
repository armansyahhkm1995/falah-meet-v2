import { unauthorized } from '../errors/appError.js';

export function requireAuth(req, res, next) {
  if (!req.session?.user) {
    // Hapus cookie sesi yang kedaluwarsa/tidak valid agar frontend tidak terjebak redirect bolak-balik
    // (proxy Next.js hanya melihat keberadaan cookie).
    req.session = null;
    throw unauthorized();
  }
  next();
}
