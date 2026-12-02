export const ROOM_CODE_PATTERN = /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/;

// Menerima kode ("abc-defg-hij") atau tautan rapat ("https://meet.../abc-defg-hij").
export function parseRoomCode(input: string): string | null {
  const lastSegment = input.trim().toLowerCase().split(/[/?#]/).filter(Boolean).pop() ?? "";
  return ROOM_CODE_PATTERN.test(lastSegment) ? lastSegment : null;
}

// Prototipe: kode dibuat di browser. Di produksi kode dibuat oleh backend.
export function makeRoomCode(): string {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  const part = (length: number) =>
    Array.from({ length }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
  return `${part(3)}-${part(4)}-${part(3)}`;
}
