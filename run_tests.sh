#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

echo "=== 1. Syntax-Pruefung (JS & Bash) ==="
bash -n start.sh run_tests.sh
find shared js trainers tests -type f \( -name '*.js' -o -name '*.mjs' \) ! -path '*/vendor/*' | sort | while read -r f; do
  node --check "$f"
done
echo "Syntax OK!"

echo "=== 2. Automatisierte Engine- & Suite-Tests ==="
for t in tests/test_*.mjs; do
  echo "-> $t"
  node "$t"
done
echo "=== ALLE SUITE-TESTS BESTANDEN ==="
