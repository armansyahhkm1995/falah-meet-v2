import express from 'express';
import cookieSession from 'cookie-session';
import { requestId } from '../shared/middlewares/requestId.js';
import { errorHandler, notFound } from '../shared/middlewares/errorHandler.js';
import { sendData } from '../shared/helpers/response.js';

export function createApp({ config, routes }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // di belakang reverse proxy infra (X-Forwarded-Proto)

  app.use(requestId);
  app.use(express.json({ limit: '10kb' }));
  // shortcut: sesi disimpan di cookie bertanda tangan (tanpa store), jadi tidak bisa dicabut dari server
  // sebelum kedaluwarsa. Upgrade ke session store Postgres saat ada kebutuhan revoke/force logout.
  app.use(
    cookieSession({
      name: 'vmeet_session',
      keys: [config.sessionSecret],
      httpOnly: true,
      sameSite: 'lax',
      secure: config.publicUrls[0].startsWith('https://'),
      maxAge: 12 * 60 * 60 * 1000,
    }),
  );

  const api = express.Router();
  api.get('/health', (req, res) => sendData(req, res, { status: 'ok' }));
  routes.forEach((router) => api.use(router));
  app.use('/api', api);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
