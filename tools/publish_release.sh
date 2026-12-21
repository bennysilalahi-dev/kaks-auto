#!/usr/bin/env bash
# Publish out/<slug>.mp4 + out/<slug>-frame.jpg as the Release <slug>.
# If the release already exists (a re-render), its files, title and notes are replaced in place
# instead of deleting and re-creating the tag, which failed on 2026-12-15.
set -euo pipefail
SLUG="$1"
# optional 2nd arg: a different release tag (previews of a re-styled render keep the original release untouched)
TAG="${2:-$1}"
EXTRA=()
[ "$TAG" != "$SLUG" ] && EXTRA=(--prerelease)
node tools/release_notes.mjs "stories/$SLUG/story.json" > out/notes.md
TITLE=$(node -e "console.log(JSON.parse(require('fs').readFileSync('stories/$SLUG/story.json')).meta.title)")
FILES=("out/$SLUG.mp4" "out/$SLUG-frame.jpg")
if gh release view "$TAG" >/dev/null 2>&1; then
  echo "Release $TAG exists: replacing its files"
  gh release upload "$TAG" "${FILES[@]}" --clobber
  gh release edit "$TAG" --title "$TAG — $TITLE" --notes-file out/notes.md
else
  gh release create "$TAG" "${FILES[@]}" --title "$TAG — $TITLE" --notes-file out/notes.md "${EXTRA[@]}"
fi
