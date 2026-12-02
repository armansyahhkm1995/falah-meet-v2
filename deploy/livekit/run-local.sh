#!/bin/sh
# Jalankan LiveKit lokal memakai config yang sama dengan server.
set -e
cd "$(dirname "$0")"
set -a; . ./.env; set +a
exec livekit-server --config livekit.yaml
