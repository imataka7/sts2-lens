#!/usr/bin/env bash
# Stop hook: auto-commit changes at end of each Claude turn.
# Skips silently if there are no changes.
set -u

PROJECT="${CLAUDE_PROJECT_DIR:-/home/cuda2/prog/sts2-lens}"
cd "$PROJECT" || exit 0

STATUS=$(git status --porcelain 2>/dev/null)
[ -z "$STATUS" ] && exit 0

COUNT=$(echo "$STATUS" | wc -l | tr -d ' ')
FILES=$(echo "$STATUS" | awk '{print $NF}' | head -3 | paste -sd, -)
MORE=""
[ "$COUNT" -gt 3 ] && MORE=" +$((COUNT - 3)) more"
TS=$(date -u +%Y-%m-%dT%H:%M:%SZ)

git add -A
git commit --quiet -m "auto: $TS ($COUNT files: $FILES$MORE)" || exit 0
