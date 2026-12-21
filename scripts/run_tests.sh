#!/usr/bin/env bash
# ojimpo music 検証一式（データ検査＋挙動テスト）
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CONTENT_DIR="${CONTENT_DIR:-/home/kouki/docker/ojimpo-music/content}"
cd "$ROOT"

export PYTHONDONTWRITEBYTECODE=1

echo "==> 1. データ検証 (scripts/validate_data.py)"
if [[ -d "$CONTENT_DIR" ]]; then
  python3 scripts/validate_data.py "$ROOT" --content-dir "$CONTENT_DIR"
else
  python3 scripts/validate_data.py "$ROOT" --site-only
fi

echo "==> 2. 単体テスト (python3 -m unittest discover -s tests -v)"
python3 -m unittest discover -s tests -v
