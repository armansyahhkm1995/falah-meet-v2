// Klien Redis via REST (Upstash) untuk route API prototipe. Hanya dipakai di server.
// Variabel env diisi otomatis oleh integrasi Upstash Redis di Vercel (nama KV_* atau UPSTASH_*).

const getConfig = () => {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
};

export const isRedisConfigured = () => getConfig() !== null;

type Command = (string | number)[];

const request = async (path: string, body: unknown) => {
  const config = getConfig();
  if (!config) throw new Error("Redis belum dikonfigurasi");
  const response = await fetch(`${config.url}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Redis HTTP ${response.status}`);
  return response.json() as Promise<unknown>;
};

export async function redis(command: Command): Promise<unknown> {
  const json = (await request("", command)) as { result?: unknown; error?: string };
  if (json.error) throw new Error(json.error);
  return json.result;
}

export async function redisPipeline(commands: Command[]): Promise<unknown[]> {
  const json = (await request("/pipeline", commands)) as { result?: unknown; error?: string }[];
  return json.map((item) => {
    if (item.error) throw new Error(item.error);
    return item.result;
  });
}
