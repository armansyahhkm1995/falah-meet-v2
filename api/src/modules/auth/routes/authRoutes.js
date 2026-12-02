import { Router } from 'express';
import { requireAuth } from '../../../shared/middlewares/requireAuth.js';

export function createAuthRoutes(authController) {
  const router = Router();
  router.get('/auth/providers', authController.providers);
  router.get('/auth/login', authController.login);
  router.get('/auth/callback', authController.callback);
  router.post('/auth/logout', authController.logout);
  router.get('/users/me', requireAuth, authController.me);
  return router;
}
