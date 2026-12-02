import { createSdErpOidc } from '../modules/auth/repository/sdErpOidc.js';
import { createGoogleOidc } from '../modules/auth/repository/googleOidc.js';
import { createAuthUsecases } from '../modules/auth/usecases/index.js';
import { createAuthController } from '../modules/auth/controllers/authController.js';
import { createAuthRoutes } from '../modules/auth/routes/authRoutes.js';
import { createRoomUsecases } from '../modules/room/usecases/index.js';
import { createRoomController } from '../modules/room/controllers/roomController.js';
import { createRoomRoutes } from '../modules/room/routes/roomRoutes.js';

// Composition root: satu-satunya tempat objek dibuat dan dihubungkan.
export function createDependencies(config) {
  const providers = {
    ...(config.sso && { sderp: createSdErpOidc(config.sso) }),
    ...(config.google && { google: createGoogleOidc(config.google) }),
  };
  const isDevLogin = config.appEnv === 'dev' && Object.keys(providers).length === 0;

  const authUsecases = createAuthUsecases({ providers });
  const roomUsecases = createRoomUsecases({ livekit: config.livekit });

  return {
    isDevLogin,
    routes: [
      createAuthRoutes(
        createAuthController({
          authUsecases,
          isDevLogin,
          publicUrls: config.publicUrls,
          googleAllowedDomains: config.google?.allowedDomains ?? [],
        }),
      ),
      createRoomRoutes(createRoomController({ roomUsecases, publicUrls: config.publicUrls })),
    ],
  };
}
