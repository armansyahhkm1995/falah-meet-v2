import { randomInt } from 'node:crypto';
import { AccessToken } from 'livekit-server-sdk';

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const randomLetters = (length) => Array.from({ length }, () => LETTERS[randomInt(LETTERS.length)]).join('');

export const generateRoomCode = () => `${randomLetters(3)}-${randomLetters(4)}-${randomLetters(3)}`;

// shortcut: room belum disimpan di DB; user login mana pun bisa masuk kode apa pun.
// Upgrade saat modul meeting + Postgres dibuat (pemilik, peserta, jadwal).
export function createRoomUsecases({ livekit }) {
  return {
    createRoom() {
      return { code: generateRoomCode() };
    },

    async createRoomToken({ code, user, publicHost }) {
      const accessToken = new AccessToken(livekit.apiKey, livekit.apiSecret, {
        identity: user.id,
        name: user.name,
        ...(user.picture && { metadata: JSON.stringify({ picture: user.picture }) }),
        ttl: '10m', // cukup untuk masuk; sesi tetap jalan setelah token kedaluwarsa
      });
      // canUpdateOwnMetadata: peserta menyimpan status angkat tangan di atribut dirinya sendiri.
      accessToken.addGrant({ roomJoin: true, room: code, canPublish: true, canSubscribe: true, canPublishData: true, canUpdateOwnMetadata: true });
      return { token: await accessToken.toJwt(), serverUrl: livekit.publicUrl.replace('{host}', publicHost) };
    },
  };
}
