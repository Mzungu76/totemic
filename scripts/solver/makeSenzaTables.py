#!/usr/bin/env python3
"""Genera src/domain/interlock/tables/*.ts dalle tabelle complete di `tabella_dump` (valutazione 2026-12-11): una Luna senza Magie a 4 e
5 teste, regole attuali («senza») e variante libera («libera»). Ogni modulo esporta i byte compressi (gzip) in base64."""
import base64, gzip, os, sys
here = os.path.dirname(os.path.abspath(__file__))
res = os.path.join(here, '../../game-analysis/valutazione-2026-12-11/technical/results/tabelle_app')
out = os.path.join(here, '../../src/domain/interlock/tables')
for n in (4, 5):
    for v in ('senza', 'libera'):
        p = os.path.join(res, f'n{n}_{v}.bin')
        b = open(p, 'rb').read()
        z = gzip.compress(b, 9, mtime=0)
        with open(os.path.join(out, f'{v}_n{n}.ts'), 'w') as f:
            f.write(f"// Generato da scripts/solver/makeSenzaTables.py: non modificare a mano. Tabella di una Luna senza Magie ({v}, {n} teste), gzip in base64.\nexport default '{base64.b64encode(z).decode()}';\n")
        print(n, v, len(b), '->', len(z))
