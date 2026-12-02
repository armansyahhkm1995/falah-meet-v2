import { sendData } from '../../../shared/helpers/response.js';
import { AppError } from '../../../shared/errors/appError.js';
import { resolvePublicUrl } from '../../../shared/helpers/publicUrl.js';

const DEFAULT_PROVIDER = 'sderp';

export function createAuthController({ authUsecases, isDevLogin, publicUrls, googleAllowedDomains }) {
  return {
    providers(req, res) {
      sendData(req, res, { providers: isDevLogin ? ['dev'] : authUsecases.listProviders(), googleAllowedDomains });
    },

    login(req, res) {
      if (isDevLogin) {
        const { user, returnTo } = authUsecases.devLogin({ name: req.query.name, returnTo: req.query.returnTo });
        req.session.user = user;
        return res.redirect(returnTo);
      }
      const { pending, authorizeUrl } = authUsecases.startLogin({
        provider: req.query.provider ?? DEFAULT_PROVIDER,
        returnTo: req.query.returnTo,
        publicUrl: resolvePublicUrl(req, publicUrls),
      });
      req.session.pendingLogin = pending;
      res.redirect(authorizeUrl);
    },

    // Kegagalan login dikembalikan ke halaman login (bukan JSON) karena user tiba di sini lewat redirect browser.
    async callback(req, res) {
      try {
        const { user, returnTo } = await authUsecases.finishLogin({
          pending: req.session.pendingLogin,
          code: req.query.code,
          state: req.query.state,
        });
        req.session = { user };
        res.redirect(returnTo);
      } catch (error) {
        const code = error instanceof AppError ? error.code : 'INTERNAL_ERROR';
        if (!(error instanceof AppError)) {
          console.error(JSON.stringify({ level: 'error', requestId: req.requestId, message: error.message, stack: error.stack }));
        }
        req.session = null;
        res.redirect(`/login?error=${encodeURIComponent(code)}`);
      }
    },

    logout(req, res) {
      req.session = null;
      res.status(204).end();
    },

    me(req, res) {
      sendData(req, res, req.session.user);
    },
  };
}
