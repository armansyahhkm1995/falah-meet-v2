export const ROOM_CODE_PATTERN = /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/;

// Menerima kode ("abc-defg-hij") atau tautan rapat ("https://meet.../abc-defg-hij").
export function parseRoomCode(input: string): string | null {
  const lastSegment = input.trim().toLowerCase().split(/[/?#]/).filter(Boolean).pop() ?? "";
  return ROOM_CODE_PATTERN.test(lastSegment) ? lastSegment : null;
}
