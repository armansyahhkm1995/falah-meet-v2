// PROTOTIPE: pembuat ruang rapat = host, satu-satunya yang boleh memakai tool rapat (polling, catatan, pilih peserta
// acak, papan tulis, rekam). Pembuat dicatat di localStorage browser yang membuat ruang; peserta di perangkat lain
// otomatis bukan host. Tim BE: simpan pembuat ruang di server dan validasi di sana.

const KEY = "vmeet-prototype-room-hosts";

const readHosts = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
};

export const markRoomHost = (roomCode: string, userId: string) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readHosts(), [roomCode]: userId }));
  } catch {
    // penyimpanan penuh atau diblokir: ruang tetap jalan, hanya tanpa tool host
  }
};

export const isRoomHost = (roomCode: string, userId: string | undefined) => Boolean(userId) && readHosts()[roomCode] === userId;
