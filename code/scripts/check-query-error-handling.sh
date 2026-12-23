#!/usr/bin/env bash
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

SWALLOW='data:[[:space:]]*[A-Za-z_][A-Za-z0-9_]*[[:space:]]*=[[:space:]]*(\[\]|\{\}|0|false|null)([^A-Za-z0-9_]|$)'

WINDOW=6
warn_count=0

while IFS= read -r f; do
  [ -z "$f" ] && continue
  while IFS=: read -r ln _; do
    [ -z "${ln:-}" ] && continue
    if [ "$ln" -gt "$WINDOW" ]; then start=$(( ln - WINDOW )); else start=1; fi
    end=$(( ln + WINDOW ))
    ctx="$(sed -n "${start},${end}p" "$f")"
    if ! printf '%s' "$ctx" | grep -qE 'degrade-ok|isError|\.error\b'; then
      echo "  ⚠ $f:$ln — 쿼리 결과 삼킴(분류 미상). critical이면 isError 노출, 아니면 // degrade-ok: 사유"
      warn_count=$(( warn_count + 1 ))
    fi
  done < <(grep -nE "$SWALLOW" "$f")
done < <(grep -rlE 'useQuery|useInfiniteQuery' app components lib 2>/dev/null | sort -u)

echo ""
if [ "$warn_count" -eq 0 ]; then
  echo "✅ useQuery 삼킴 분류 미상 0건"
else
  echo "⚠ 분류 미상 ${warn_count}건 (비차단). 각 줄을 critical/degrade-ok로 분류하세요."
fi

exit 0
