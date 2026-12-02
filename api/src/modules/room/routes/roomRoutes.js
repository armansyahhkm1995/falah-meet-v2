import { Router } from 'express';
import { requireAuth } from '../../../shared/middlewares/requireAuth.js';

export function createRoomRoutes(roomController) {
  const router = Router();
  router.post('/rooms', requireAuth, roomController.create);
  router.post('/rooms/:code/tokens', requireAuth, roomController.createToken);
  return router;
}
