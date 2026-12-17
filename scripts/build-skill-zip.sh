#!/usr/bin/env bash
# Builds the skill zip for the Claude Team account from the COMMITTED files of skill/weiterempfehlen-widget/.
# Output: dist/weiterempfehlen-widget-skill-<version>.zip (version from the "Skill-Version" line of SKILL.md)
set -euo pipefail

cd "$(dirname "$0")/.."

NAME="weiterempfehlen-widget"
SKILL_DIR="skill/${NAME}"

if [ ! -f "${SKILL_DIR}/SKILL.md" ]; then
  echo "Not found: ${SKILL_DIR}/SKILL.md" >&2
  exit 1
fi

VERSION=$(sed -n 's/^Skill-Version \([0-9][0-9.]*\).*/\1/p' "${SKILL_DIR}/SKILL.md" | head -n1)
if [ -z "$VERSION" ]; then
  echo "No 'Skill-Version X.Y.Z' line in ${SKILL_DIR}/SKILL.md" >&2
  exit 1
fi

# git archive only packs committed files: refuse to build with pending changes.
if [ -n "$(git status --porcelain -- "$SKILL_DIR")" ]; then
  echo "Uncommitted changes in $SKILL_DIR. Commit first:" >&2
  git status --short -- "$SKILL_DIR" >&2
  exit 1
fi

# The check script must agree with the plugin before the skill is shipped.
python3 -m unittest discover -s test -p 'test_*.py' >/dev/null 2>&1 || {
  echo "Tests failed: python3 -m unittest discover -s test -p 'test_*.py'" >&2
  exit 1
}

OUT="dist/${NAME}-skill-${VERSION}.zip"
mkdir -p dist
rm -f "$OUT"
git archive --format=zip --prefix="${NAME}/" -o "$OUT" "HEAD:${SKILL_DIR}"

if ! unzip -l "$OUT" | grep -q " ${NAME}/SKILL.md$"; then
  echo "Zip is missing ${NAME}/SKILL.md" >&2
  exit 1
fi

echo "Built $OUT (skill version $VERSION, commit $(git rev-parse --short HEAD))"
unzip -l "$OUT"
