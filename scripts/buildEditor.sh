#!/usr/bin/env bash
# Rigenera tools/editor-campo.html incorporando il campo attuale (src/data/campo.json) come punto di partenza.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PY'
t = open('tools/editor-campo.template.html').read()
d = open('src/data/campo.json').read()
open('tools/editor-campo.html', 'w').write(t.replace('__CAMPO__', d.replace('</', '<\\/')))
PY
echo "tools/editor-campo.html aggiornato"
