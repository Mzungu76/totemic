#!/usr/bin/env python3
"""Genera src/domain/interlock/fireOpeningTables.ts dai file binari di `chiusure_dump` (valutazione 2026-12-11)."""
import base64, os, sys
here = os.path.dirname(os.path.abspath(__file__))
res = os.path.join(here, '../../game-analysis/valutazione-2026-12-11/technical/results/chiusure_app')
out = os.path.join(here, '../../src/domain/interlock/fireOpeningTables.ts')
rows = []
for n in (4, 5, 6):
    p = os.path.join(res, f'n{n}.bin')
    if not os.path.exists(p):
        print(f'manca {p}', file=sys.stderr); continue
    b = open(p, 'rb').read()
    assert len(b) == (5 ** n + 7) // 8, (n, len(b))
    rows.append(f"  {n}: '{base64.b64encode(b).decode()}',")
open(out, 'w').write(
"""/**
 * Generato da `scripts/solver/makeFireTables.py`: non modificare a mano. Totem che chiudono l'apertura nelle partite senza Magie (con Volo e
 * Balzo), calcolati col motore esatto della valutazione del 11-12/12/2026
 * (`game-analysis/valutazione-2026-12-11/technical/engine/chiusure_dump.cpp`). Per ogni altezza 5^n bit, codice c = somma (o[i]-1)*5^i
 * (i = 0 la testa più bassa): 1 = chi muove dopo la chiusura vince la Luna con gioco perfetto. Il valore non dipende dalla regola
 * d'apertura (dopo la chiusura il gioco è lo stesso).
 */
export const FIRE_CLOSING_TABLES: Record<number, string> = {
""" + "\n".join(rows) + "\n};\n")
print('scritto', out, [r[:6] for r in rows])
