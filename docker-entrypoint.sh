#!/bin/sh
set -eu

DATA_DIR="${DATA_DIR:-/app/data}"
mkdir -p "$DATA_DIR"

if id node >/dev/null 2>&1; then
  chown -R node:node "$DATA_DIR" 2>/dev/null || true
fi

if command -v runuser >/dev/null 2>&1 && id node >/dev/null 2>&1; then
  exec runuser -u node -- node dist-server/index.mjs
fi

exec node dist-server/index.mjs
