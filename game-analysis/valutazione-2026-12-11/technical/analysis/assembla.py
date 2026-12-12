"""Assembla reports/rapporto.md dalle parti e riempie i segnaposto con i dati misurati (nessun numero scritto a mano qui)."""
import csv, glob, math, os, sys

B = sys.argv[1] if len(sys.argv) > 1 else os.getcwd()
P = lambda *a: os.path.join(B, *a)

def pct(x, d=1):
    return f"{100*x:.{d}f}".replace('.', ',') + '%'

def num(x, d=1):
    return f"{x:.{d}f}".replace('.', ',')

vp = {r['nome']: r for r in csv.DictReader(open(P('simulations', 'vantaggio_primo.csv')))}
sc = {(r['teste'], r['A'], r['B']): r for r in csv.DictReader(open(P('simulations', 'scala_agenti.csv')))}
fill = {}

# 6 teste, ab6 in auto-gioco (serie interrotta: campione dichiarato)
r = vp.get('n6_ab6')
if r:
    n = int(r['partite']); m = float(r['mosse_medie'])
    fill['N6AB6N'] = f"{n}"
    fill['N6MOSSE'] = num(m, 1)
    fill['N6LUNE'] = num(float(r['lune_medie']), 2)
    fill['N6MAGIE'] = num(float(r['magie_medie']), 1)
    fill['N6AB6Q'] = f"{pct(float(r['quota_primo']))} ({n})"
    b = 14.79  # media delle mosse legali per decisione a 6 teste (branching_n6.csv)
    sup = str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹')
    fill['N6ALBERO'] = '10' + str(round(m*math.log10(b))).translate(sup)
r = vp.get('n6_ab4') if False else None
rs = [x for x in vp.values() if x['insieme'] == 'scintilla' and x['nome'] == 'n6_ab4']
if rs:
    fill['N6SCQ'] = f"{pct(float(rs[0]['quota_primo']))} ({rs[0]['partite']})"
r = sc.get(('6', 'ab6', 'ab5'))
fill['N6AB65'] = f"{pct(float(r['quota_A']))} ({r['partite']}, IC {pct(float(r['ic95_basso']),0)}–{pct(float(r['ic95_alto']),0)})" if r else 'non completato'
r = sc.get(('4', 'ab8', 'ab7'))
fill['AB87'] = f"| ab8 – ab7 | {pct(float(r['quota_A']))} ({r['partite']}) | — | — |" if r else ''

# varianti esatte a 4 teste
names = {'magie0': 'senza Magie (nucleo + Volo + Balzo)', 'magie1': '1 Magia a testa', 'magie2': '2 Magie a testa',
         'solosonno': 'solo Sonno', 'solorabbia': 'solo Rabbia', 'norisveglio': 'senza vittoria al risveglio',
         'nobloccorabbia': 'senza sconfitta per blocco da Rabbia', 'vincitoreinizia': 'il vincitore inizia la Luna successiva',
         'rispostamagia': 'Magia in risposta a una Magia permessa', 'senzavolo': 'senza Volo né Balzo (con Magie)', 'base': 'solo nucleo (niente Magie, Volo, Balzo)'}
rows = []
for v, label in names.items():
    f = P('technical', 'results', 'exact', f'ex4_{v}.csv')
    if not os.path.exists(f):
        continue
    root = {}
    for line in open(f):
        p = line.strip().split(',')
        if p[0] == 'ROOT':
            root[p[3]] = (p[5], p[6], p[7])
    if not root:
        continue
    def who(k):
        return '—' if k not in root else ('chi inizia' if root[k][0] == 'inizia' else 'il secondo')
    def cnt(k):
        return '—' if k not in root else root[k][1]
    w = who('TreLune') if who('TreLune') == who('Scintilla') else f"{who('TreLune')} / {who('Scintilla')}"
    rows.append(f"| 4 | {label} | Tre Lune / Scintilla | {w} | {cnt('TreLune')} / {cnt('Scintilla')} su 20 | [A] |")
fill['VARIANTI_RIGHE'] = None
fill['_VARROWS'] = '\n'.join(rows)

# restricted play
f = P('technical', 'results', 'restricted_n4.csv')
txt = 'Esperimento non completato entro la chiusura del rapporto.'
if os.path.exists(f) and os.path.getsize(f) > 0:
    L = [l.strip().split(',') for l in open(f) if l.strip()]
    kind = {'ROT': 'rotazione', 'SLEEP': 'Sonno', 'RAGE': 'Rabbia', 'VOLO': 'Volo', 'BALZO': 'Balzo'}
    out = []
    base = [l for l in L if l[0] == 'BASE']
    if base:
        out.append(f"Campione: **{base[0][1]} posizioni**, di cui vinte da chi muove {base[0][2]} ({pct(float(base[0][3]))}).\n")
    sez = [l for l in L if l[0] == 'SEZIONE']
    for l in sez:
        out.append(f"- {l[1]}: {', '.join(x.replace('.', ',') for x in l[2:])}")
    vk = {l[1]: l for l in L if l[0] == 'VINCE_CON'}
    so = {l[1]: l for l in L if l[0] == 'SOLO_CON'}
    un = {l[1]: l for l in L if l[0] == 'UNICA'}
    if vk:
        out.append('\n**Quali mosse vincono** (posizioni vinte dopo l\'apertura):\n')
        out.append('| Tipo di mossa | Posizioni in cui almeno una mossa di questo tipo vince | Posizioni in cui **solo** questo tipo vince |')
        out.append('|---|---|---|')
        for k in sorted(vk, key=lambda k: -int(vk[k][2])):
            out.append(f"| {k.capitalize()} | {vk[k][2]} ({pct(float(vk[k][3]))}) | {so[k][2] + ' (' + pct(float(so[k][3])) + ')' if k in so else '0'} |")
        for k, l in un.items():
            out.append(f"\nPosizioni vinte con **una sola mossa vincente**: {l[2]} ({pct(float(l[3]))}).")
    rr = [l for l in L if l[0] == 'RESTR' and l[1] != 'restrizione']
    if rr:
        out.append('\n**Valore con una meccanica vietata** (stesse posizioni):\n')
        out.append('| Restrizione | A chi | Vinte da chi muove senza restrizione | Vinte con la restrizione | Posizioni ribaltate |')
        out.append('|---|---|---|---|---|')
        for l in rr:
            n = int(l[3]); w0 = int(l[4]); wv = int(l[5]); fl = int(l[6]); fw = int(l[7])
            out.append(f"| {l[1]} | {l[2]} | {w0} ({pct(w0 / n)}) | {wv} ({pct(wv / n)}) | {fl + fw} ({pct((fl + fw) / n)}) |")
    txt = '\n'.join(out)
fill['RESTRICTED'] = txt

parts = ['p1.md', 'p2.md', 'p3.md', 'p2b.md', 'p4.md', 'p5.md']
doc = '\n\n'.join(open(P('reports', 'parti', p)).read().strip() for p in parts) + '\n'
doc = doc.replace('| 4 | [[VARIANTI_RIGHE]] | | | | |', fill.pop('_VARROWS'))
fill.pop('VARIANTI_RIGHE')
doc = doc.replace('| [[AB87]] | | | |', '[[AB87]]')
for k, v in fill.items():
    if k == 'AB87' and not v:
        doc = doc.replace('| [[AB87]] | | | |\n', '')
        continue
    doc = doc.replace(f'[[{k}]]', v)
left = [w for w in doc.split('[[')[1:]]
if left:
    print('SEGNAPOSTO RIMASTI:', [w.split(']]')[0] for w in left])
open(P('reports', 'rapporto.md'), 'w').write(doc)
print('scritto', P('reports', 'rapporto.md'), len(doc.split()), 'parole')
