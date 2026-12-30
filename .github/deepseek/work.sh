#!/usr/bin/env bash
# Runs DeepSeek in OpenCode on the branch, then collects its change, its summary and the result of the game check.
set -euo pipefail
out=$1; mkdir -p "$out"
if [ -z "${DEEPSEEK_API_KEY:-}" ]; then echo 'There is no DeepSeek key yet. Add it in Settings > Secrets and variables > Actions, as a repository secret named DEEPSEEK_API_KEY, then ask again.' | tee "$out/why.txt"; exit 1; fi
kit=$(mktemp -d); cp -r tools/. "$kit" # the check comes from main, so a change can't grade itself
if git rev-parse -q --verify "origin/$BRANCH" >/dev/null; then git checkout -q -B "$BRANCH" "origin/$BRANCH"; else git checkout -q -b "$BRANCH"; fi
start=$(git rev-parse HEAD)

timeout -k 30 40m opencode run --model deepseek/deepseek-flash --variant high --title "$BRANCH" < "$ASK" | tee "$out/said.txt" || { echo 'DeepSeek stopped before it finished. The most common reasons are an empty DeepSeek balance, a wrong key, or a task that is too big for one go.' > "$out/why.txt"; exit 1; }

git add -A; git diff --cached --binary "$start" -- . ':!.github' > "$out/change.patch"
if [ -s "$out/change.patch" ]; then
  rm -rf tools; mkdir tools; cp -r "$kit/." tools
  s=0; timeout -k 10 10m node tools/check.mjs > "$out/check.txt" 2>&1 || s=$?; [ $s != 124 ] || echo 'The check did not finish in 10 minutes. The game probably hangs.' >> "$out/check.txt"; echo $s > "$out/check.status"; cat "$out/check.txt"
fi
n=$(grep -n '^## Summary' "$out/said.txt" | tail -1 | cut -d: -f1 || true) # leaves out what it said along the way
tail -n "+$((${n:-0} + 1))" "$out/said.txt" | tail -c 30000 | iconv -c -f utf-8 -t utf-8 > "$out/reply.md"; rm "$out/said.txt"
if grep -rqF -- "$DEEPSEEK_API_KEY" "$out"; then rm -rf "$out"; mkdir "$out"; echo 'The result contained your DeepSeek key, so it was thrown away. Ask again. If it happens twice, make a new key.' > "$out/why.txt"; exit 1; fi
