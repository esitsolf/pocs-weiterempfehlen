#!/usr/bin/env bash
# Rewrites every non-ASCII character of the given files as \uXXXX (JS/JSON escape),
# characters above U+FFFF (emojis) as a surrogate pair 🦋.
set -euo pipefail
for f in "$@"; do
  perl -CSD -i -pe 's/([^\x00-\x7F])/my $c = ord($1); $c > 0xFFFF ? sprintf("\\u%04X\\u%04X", 0xD800 + (($c - 0x10000) >> 10), 0xDC00 + (($c - 0x10000) & 0x3FF)) : sprintf("\\u%04X", $c)/ge' "$f"
  if LC_ALL=C grep -qP '[^\x00-\x7F]' "$f"; then echo "NON-ASCII left in $f"; else echo "ASCII only: $f"; fi
done
