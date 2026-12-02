import { z } from 'zod';

export const ROOM_CODE_PATTERN = /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/;

export const roomCodeParamsSchema = z.object({
  code: z.string().regex(ROOM_CODE_PATTERN, 'Format kode rapat: abc-defg-hij'),
});
