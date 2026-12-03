import { NextResponse, type NextRequest } from "next/server";
import { isRedisConfigured, redis, redisPipeline } from "@/lib/redisRest";

// PROTOTIPE: relay pesan ruang rapat (polling, catatan, papan tulis, dll) lewat Redis agar sinkron
// lintas perangkat. Klien membaca dengan polling. Tim BE: ganti dengan LiveKit data channel.

const ROOM_PATTERN = /^[a-z0-9-]{3,40}$/;
const MAX_BODY_CHARS = 250_000;
const MAX_BACKLOG = 100;
const TTL_SECONDS = 6 * 60 * 60;

const keys = (room: string) => ({ seq: `vmeet:room:${room}:seq`, list: `vmeet:room:${room}:list` });

const notConfigured = () => NextResponse.json({ configured: false }, { status: 503 });

export async function GET(request: NextRequest) {
  if (!isRedisConfigured()) return notConfigured();
  const room = request.nextUrl.searchParams.get("room")?.toLowerCase() ?? "";
  const after = Number(request.nextUrl.searchParams.get("after") ?? -1);
  if (!ROOM_PATTERN.test(room)) return NextResponse.json({ error: "Kode ruang tidak valid" }, { status: 400 });

  try {
    const { seq: seqKey, list: listKey } = keys(room);
    const seq = Number(await redis(["GET", seqKey])) || 0;
    // after < 0: klien baru, hanya butuh posisi terakhir (tanpa memutar ulang pesan lama).
    if (after < 0 || seq <= after) return NextResponse.json({ seq, messages: [] });

    const count = Math.min(seq - after, MAX_BACKLOG);
    const rows = (await redis(["LRANGE", listKey, -count, -1])) as string[];
    const messages = rows
      .map((row) => JSON.parse(row) as { seq: number })
      .filter((message) => message.seq > after);
    return NextResponse.json({ seq, messages });
  } catch {
    return NextResponse.json({ error: "Gagal membaca pesan" }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  if (!isRedisConfigured()) return notConfigured();
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) return NextResponse.json({ error: "Pesan terlalu besar" }, { status: 413 });

  let body: { room?: string; envelope?: { mid?: string; from?: string; topic?: string; message?: unknown } };
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Isi tidak valid" }, { status: 400 });
  }
  const room = body.room?.toLowerCase() ?? "";
  const envelope = body.envelope;
  if (!ROOM_PATTERN.test(room) || !envelope?.mid || !envelope.from || !envelope.topic) {
    return NextResponse.json({ error: "Isi tidak valid" }, { status: 400 });
  }

  try {
    const { seq: seqKey, list: listKey } = keys(room);
    const seq = Number(await redis(["INCR", seqKey]));
    await redisPipeline([
      ["RPUSH", listKey, JSON.stringify({ seq, ...envelope })],
      ["LTRIM", listKey, -MAX_BACKLOG, -1],
      ["EXPIRE", listKey, TTL_SECONDS],
      ["EXPIRE", seqKey, TTL_SECONDS],
    ]);
    return NextResponse.json({ seq });
  } catch {
    return NextResponse.json({ error: "Gagal mengirim pesan" }, { status: 502 });
  }
}
