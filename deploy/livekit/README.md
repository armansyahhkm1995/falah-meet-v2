# LiveKit Vmeet

Config yang sama dipakai di lokal dan di server (`10.70.0.29`). Rencana server: [docs/deploy](../../docs/deploy/livekit-selfhost-10.70.0.29.md).

## Lokal (macOS)

```bash
brew install livekit livekit-cli
cp .env.example .env   # isi secret acak: openssl rand -hex 24
./run-local.sh         # ws://127.0.0.1:7880
```

## Uji media (2 publisher, 2 subscriber, 20 detik)

```bash
set -a; . ./.env; set +a
lk load-test --url ws://127.0.0.1:7880 \
  --api-key "${LIVEKIT_KEYS%%:*}" --api-secret "${LIVEKIT_KEYS#*: }" \
  --room vmeet-test --video-publishers 2 --audio-publishers 2 --subscribers 2 --duration 20s
```

Lulus jika setiap subscriber `4/4` track dan packet loss ~0%.

Hasil 2026-12-02 (lokal, LiveKit 1.13.11): 8/8 track, 3.5 Mbps total, packet loss 0%.
