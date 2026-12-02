import { sendData } from '../../../shared/helpers/response.js';
import { validationError } from '../../../shared/errors/appError.js';
import { roomCodeParamsSchema } from '../schemas/roomSchemas.js';
import { resolvePublicUrl } from '../../../shared/helpers/publicUrl.js';

export function createRoomController({ roomUsecases, publicUrls }) {
  return {
    create(req, res) {
      sendData(req, res, roomUsecases.createRoom(), 201);
    },

    async createToken(req, res) {
      const params = roomCodeParamsSchema.safeParse(req.params);
      if (!params.success) {
        throw validationError(params.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })));
      }
      const publicHost = new URL(resolvePublicUrl(req, publicUrls)).hostname;
      const result = await roomUsecases.createRoomToken({ code: params.data.code, user: req.session.user, publicHost });
      sendData(req, res, result, 201);
    },
  };
}
