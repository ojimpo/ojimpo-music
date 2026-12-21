#!/usr/bin/env bash
# ojimpo music 検証一式（データ検査＋挙動テスト）
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

export PYTHONDONTWRITEBYTECODE=1

echo "==> 1. データ検証 (scripts/validate_data.py)"
python3 scripts/validate_data.py "$ROOT"

echo "==> 2. 単体テスト (python3 -m unittest discover -s tests -v)"
python3 -m unittest discover -s tests -v
