#!/usr/bin/env bash
# Puts DeepSeek's change on its branch, opens the pull request, and answers where the owner asked.
# It runs apart from DeepSeek and never executes anything DeepSeek wrote.
set -euo pipefail
in=$1; run="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"; say() { gh issue comment "$1" --body-file -; }
if [ "$WORK" != success ] || [ ! -f "$in/reply.md" ]; then
  why=$(cat "$in/why.txt" 2>/dev/null || true); printf '%s\n\n[What happened](%s)\n' "${why:-DeepSeek did not finish. Nothing was changed.}" "$run" | say "$NUMBER"; exit 1
fi
if [ ! -s "$in/change.patch" ]; then { cat "$in/reply.md"; printf '\n\nNo files were changed. [Log](%s)\n' "$run"; } | say "$NUMBER"; exit 0; fi

case "$BRANCH" in main | '') echo 'DeepSeek may not write to main. Nothing was changed.' | say "$NUMBER"; exit 1 ;; esac
trap 'printf "DeepSeek finished, but its change could not be put on the branch. Someone may have changed the branch meanwhile: ask again. [Log](%s)\n" "$run" | say "$NUMBER"' ERR
git config user.name 'github-actions[bot]'; git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
if git rev-parse -q --verify "origin/$BRANCH" >/dev/null; then git checkout -q -B "$BRANCH" "origin/$BRANCH"; else git checkout -q -b "$BRANCH"; fi
git apply --index --binary --exclude='.github/*' "$in/change.patch"; git commit -q -m "$TITLE" -m "Written by DeepSeek in OpenCode. $run"; git push -q origin "HEAD:refs/heads/$BRANCH"; trap - ERR

mark=$([ "$(cat "$in/check.status")" = 0 ] && echo '✅ The game check passed.' || echo '❌ The game check found problems.')
{ cat "$in/reply.md"; printf '\n\n---\n%s\n\n<details><summary>Game check</summary>\n\n```\n' "$mark"; tail -c 15000 "$in/check.txt" | iconv -c -f utf-8 -t utf-8; printf '```\n</details>\n\nNot live yet. Next: ask Claude in the project to review this pull request. To change something first, comment here starting with `/oc`.\n\n[Log](%s)\n' "$run"; } > "$in/body.md"
if [ -n "$PR" ]; then say "$PR" < "$in/body.md"; [ "$PR" = "$NUMBER" ] || echo "Updated #$PR." | say "$NUMBER"; exit 0; fi
printf '\nCloses #%s\n' "$NUMBER" >> "$in/body.md"
if url=$(gh pr create --base main --head "$BRANCH" --title "$TITLE" --body-file "$in/body.md"); then echo "Ready to review: $url" | say "$NUMBER"
else { printf 'The change is ready, but GitHub did not let me open the pull request. [Open it yourself](%s/%s/compare/main...%s?expand=1), or allow it once in Settings > Actions > General > "Allow GitHub Actions to create and approve pull requests".\n\n' "$GITHUB_SERVER_URL" "$GITHUB_REPOSITORY" "$BRANCH"; cat "$in/body.md"; } | say "$NUMBER"; fi
