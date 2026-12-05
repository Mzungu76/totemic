"""Tabelle Markdown del rapporto generate dai CSV di simulations/ (nessun numero scritto a mano). Uso: python3 -I tables.py
Scrive reports/frammenti/<NOME>.md; assemble.py sostituisce {{NOME}} con il contenuto."""
import os

import numpy as np
import pandas as pd

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
S = os.path.join(ROOT, 'simulations')
F = os.path.join(ROOT, 'reports', 'frammenti')
os.makedirs(F, exist_ok=True)


def it(x, d=1):
    """numero all'italiana"""
    if pd.isna(x):
        return '—'
    s = f'{x:,.{d}f}'.replace(',', '§').replace('.', ',').replace('§', '.')
    return s


def pct(x, d=1):
    return '—' if pd.isna(x) else it(100 * x, d) + '%'


def ci(p, lo, hi, d=1):
    return f'{pct(p, d)} [{it(100 * lo, d)}–{it(100 * hi, d)}]'


def pv(p):
    return '< 0,001' if p < 0.001 else it(p, 2)


def w(name, txt):
    open(os.path.join(F, name + '.md'), 'w').write(txt.strip() + '\n')


# ── classifiche ──
rows = []
lad = {n: pd.read_csv(os.path.join(S, f'ladder_ratings_n{n}.csv')).set_index('agente') for n in (4, 5, 6)}
order = lad[4].sort_values('BT_elo', ascending=False).index
hdr = '| Agente | BT 4 teste [IC 95%] | BT 5 teste | BT 6 teste | Elo seq. (4 / 5 / 6) | Glicko-2 (4 / 5 / 6) | Errori decisivi ogni 100 mosse (4 / 5 / 6) |\n|---|---|---|---|---|---|---|'
lines = [hdr]
for a in order:
    r = [lad[n].loc[a] for n in (4, 5, 6)]
    bt = [f'{it(x.BT_elo, 0)} [{it(x.BT_lo, 0)}–{it(x.BT_hi, 0)}]' for x in r]
    lines.append(f'| `{a}` | {bt[0]} | {bt[1]} | {bt[2]} | {" / ".join(it(x.elo_seq, 0) for x in r)} | {" / ".join(it(x.glicko2, 0) for x in r)} | '
                 f'{" / ".join(it(x.errori_per_100_mosse, 1) for x in r)} |')
w('LADDER_TABLE', '\n'.join(lines) + '\n\n*Punteggi su scala Elo, casuale = 0. Per `perf` a 6 teste, imbattuto, il Bradley–Terry è limitato dalla regolarizzazione: il valore è un minimo, non una stima.*')
rng = [lad[n].loc['perf'].BT_elo - lad[n].loc['rand'].BT_elo for n in (4, 5, 6)]
w('ELO_RANGE', f'{it(min(rng), 0)}–{it(max(rng), 0)}')
w('ERR_AB6', ' / '.join(it(lad[n].loc['ab6'].errori_per_100_mosse, 1) for n in (4, 5, 6)) + ' (4 / 5 / 6 teste)')

# ── vantaggio del primo ──
sp = pd.read_csv(os.path.join(S, 'selfplay_summary.csv'))
ag = ['rand', 'greedy', 'tact', 'ab2', 'ab4', 'ab6', 'mctsh1000', 'eps0.2', 'eps0.05', 'perf']
lines = ['| Agente contro se stesso | 4 teste: vince chi inizia [IC 95%] | p | 5 teste | p | 6 teste | p | Partite per altezza |', '|---|---|---|---|---|---|---|---|']
t2 = sp[sp.modalita == 'Tre Lune']
for a in ag:
    cells = []
    ns = []
    for n in (4, 5, 6):
        x = t2[(t2.n == n) & (t2.agente == a)]
        if x.empty:
            cells += ['—', '—']
            continue
        x = x.iloc[0]
        cells += [ci(x.vince_chi_inizia, x.ic_lo, x.ic_hi), pv(x.p_value)]
        ns.append(int(x.partite))
    lines.append(f'| `{a}` | ' + ' | '.join(cells) + f' | {" / ".join(it(v, 0) for v in ns)} |')
sc = sp[sp.modalita == 'Scintilla']
lines.append('| *Scintilla* | | | | | | | |')
for a in ('tact', 'ab4', 'eps0.05'):
    cells = []
    ns = []
    for n in (4, 5, 6):
        x = sc[(sc.n == n) & (sc.agente == a)]
        if x.empty:
            cells += ['—', '—']
            continue
        x = x.iloc[0]
        cells += [ci(x.vince_chi_inizia, x.ic_lo, x.ic_hi), pv(x.p_value)]
        ns.append(int(x.partite))
    lines.append(f'| `{a}` | ' + ' | '.join(cells) + f' | {" / ".join(it(v, 0) for v in ns)} |')
w('FPA_TABLE', '\n'.join(lines) + '\n\n*p = test binomiale esatto bilaterale contro il 50%.*')
e = t2[t2.agente == 'eps0.05'].sort_values('n')
w('FPA_EPS', ', '.join(pct(v, 0) for v in e.vince_chi_inizia) + ' (4 / 5 / 6 teste)')
trend = []
for a in ('rand', 'ab6', 'eps0.05', 'perf'):
    x = t2[t2.agente == a].sort_values('n')
    trend.append(f'`{a}` {"/".join(pct(v, 0) for v in x.vince_chi_inizia)}')
w('FPA_TREND', '; '.join(trend) + ' (4/5/6 teste)')

# ── Magie ──
lines = ['| Agente | Luna 2: Magie diverse | vince chi ne ha di più | Luna 3: Magie diverse | vince chi ne ha di più |', '|---|---|---|---|---|']
for n in (4, 5, 6):
    for a in ('rand', 'tact', 'ab4', 'ab6', 'eps0.05', 'perf'):
        x = t2[(t2.n == n) & (t2.agente == a)]
        if x.empty:
            continue
        x = x.iloc[0]
        lines.append(f'| {n} teste, `{a}` | {pct(x.get("luna2_magie_diverse"), 0)} | {pct(x.get("luna2_piu_magie_vince"), 0)} | '
                     f'{pct(x.get("luna3_magie_diverse"), 0)} | {pct(x.get("luna3_piu_magie_vince"), 0)} |')
w('MAGIE_TABLE', '\n'.join(lines))

# ── profondità ──
dp = pd.read_csv(os.path.join(S, 'depth_summary.csv'))
dp['d'] = dp.A.str[2:].astype(int)
lines = ['| Confronto | 4 teste: vittorie di AB(d) [IC 95%] | errori AB(d) / 100 mosse | partite | 6 teste: vittorie di AB(d) | errori AB(d) / 100 mosse | partite |', '|---|---|---|---|---|---|---|']
for d in sorted(dp.d.unique()):
    c = []
    for n in (4, 6):
        x = dp[(dp.n == n) & (dp.d == d)]
        if x.empty:
            c += ['—'] * 3
            continue
        x = x.iloc[0]
        c += [ci(x.punteggio_A, x.ic_lo, x.ic_hi, 0), it(x.errA_100, 1), it(x.partite, 0)]
    lines.append(f'| AB({d}) contro AB({d - 1}) | ' + ' | '.join(c) + ' |')
w('DEPTH_TABLE', '\n'.join(lines))

# ── restricted statistico ──
names = {1: 'niente Sonno', 2: 'niente Rabbia', 3: 'niente Magie', 4: 'rotazioni di 1 scatto', 8: 'sempre rotazione massima',
         16: 'apertura senza mosse d\'attesa', 32: 'niente Magie nella Luna 1', 64: 'niente Magie sulla base', 128: 'niente Magie sulla cima',
         256: 'apertura solo di 1 scatto'}
if os.path.exists(os.path.join(S, 'restricted_summary.csv')):
    rp = pd.read_csv(os.path.join(S, 'restricted_summary.csv'))
    rp['mask'] = rp.A.str.split(':r').str[1].astype(int)
    rp = rp.sort_values('punteggio_A')
    lines = ['| Restrizione di AB(6) | Vittorie dell\'agente ristretto [IC 95%] | p | Partite | Errori decisivi / 100 mosse: ristretto / libero | Magie per partita |',
             '|---|---|---|---|---|---|']
    for _, x in rp.iterrows():
        lines.append(f'| {names.get(x["mask"], x["mask"])} | {ci(x.punteggio_A, x.ic_lo, x.ic_hi, 0)} | {pv(x.p_value)} | {it(x.partite, 0)} | '
                     f'{it(x.errA_100, 1)} / {it(x.errB_100, 1)} | {it(x.magie, 1)} |')
    w('RESTR_STAT', '\n'.join(lines) + '\n\n![Restricted play statistico](figures/fig_restricted.png)')

# ── varianti di regola ──
if os.path.exists(os.path.join(S, 'rules_summary.csv')):
    ru = pd.read_csv(os.path.join(S, 'rules_summary.csv'))

    def label(f):
        p = f.split('_rules_')[1].replace('.csv', '').split('-')
        T, ref, sl, ra, ws = p[0], p[1], p[2], p[3], p[4]
        if (T, ref, sl, ra, ws) == ('3', '1', '1', '1', '0'):
            return 'regole attuali (3 Magie, +1 allo spareggio)'
        if sl == '0':
            return 'senza Sonno'
        if ra == '0':
            return 'senza Rabbia'
        if ws == '1':
            return 'la Luna la inizia chi ha vinto'
        if ref != '1':
            return f'spareggio +{ref}'
        return '1 Magia a testa' if T == '1' else f'{T} Magie a testa'
    ru['variante'] = ru.file.map(label)
    lines = ['| Variante (6 teste) | `ab4` contro `ab4`: vince chi inizia [IC 95%] | p | `ab6` contro `ab3`: vittorie di `ab6` [IC 95%] | mezzi turni (`ab4`) | rimonte (`ab4`) |', '|---|---|---|---|---|---|']
    order = ['regole attuali (3 Magie, +1 allo spareggio)', '0 Magie a testa', '1 Magia a testa', '2 Magie a testa', '4 Magie a testa',
             'spareggio +0', 'spareggio +2', 'senza Sonno', 'senza Rabbia', 'la Luna la inizia chi ha vinto']
    for v in [o for o in order if o in set(ru.variante)] + [v for v in ru.variante.unique() if v not in order]:
        a = ru[(ru.variante == v) & (ru.A == 'ab4')]
        b = ru[(ru.variante == v) & (ru.A == 'ab6')]
        ca = ci(a.iloc[0].vince_chi_inizia, a.iloc[0].vci_lo, a.iloc[0].vci_hi, 0) if len(a) else '—'
        pa = '—'
        if len(a):
            from scipy import stats
            k = round(a.iloc[0].vince_chi_inizia * a.iloc[0].partite)
            pa = pv(stats.binomtest(int(k), int(a.iloc[0].partite), 0.5).pvalue)
        cb = ci(b.iloc[0].punteggio_A, b.iloc[0].ic_lo, b.iloc[0].ic_hi, 0) if len(b) else '—'
        lines.append(f'| {v} | {ca} | {pa} | {cb} | {it(a.iloc[0].mezzi_turni, 0) if len(a) else "—"} | {pct(a.iloc[0].rimonte, 0) if len(a) else "—"} |')
    w('RULES_TABLE', '\n'.join(lines))

# ── bot del gioco ──
if os.path.exists(os.path.join(S, 'repobots_summary.csv')):
    rb = pd.read_csv(os.path.join(S, 'repobots_summary.csv'))
    lines = ['| Teste | Livelli | Partite | Vittorie del livello a sinistra [IC 95%] | Vince chi inizia | Errori decisivi ogni 100 mosse (sinistra / destra) | Errori in apertura | Secondi a partita |',
             '|---|---|---|---|---|---|---|---|']
    lv = lambda t: next((i for i, k in enumerate(('Facile', 'Medio', 'Difficile', 'Maestro')) if str(t).startswith(k)), 9)
    rb['_a'] = rb.A.map(lv); rb['_b'] = rb.B.map(lv)
    for _, x in rb.sort_values(['n', '_a', '_b']).iterrows():
        lines.append(f'| {x.n} | {str(x.A).split(" (")[0]} – {str(x.B).split(" (")[0]} | {it(x.partite, 0)} | {ci(x.vince_A, x.ic_lo, x.ic_hi, 0)} | {pct(x.vince_chi_inizia, 0)} | '
                     f'{it(x.errori_100_mosse_A, 1)} / {it(x.errori_100_mosse_B, 1)} | {pct(x.quota_errori_in_apertura, 0)} | {it(x.secondi_per_partita, 1)} |')
    w('REPOBOTS_TABLE', '\n'.join(lines))

# ── albero e scelte ──
lines = []
for lab, a in (('perfetto (`perf`)', 'perf'), ('forte (`ab6`)', 'ab6'), ('quasi perfetto (`eps0.05`)', 'eps0.05'), ('casuale (`rand`)', 'rand')):
    xs = [t2[(t2.n == n) & (t2.agente == a)] for n in (4, 5, 6)]
    lines.append(f'| Mezzi turni per partita, gioco {lab} (C) | ' + ' | '.join(it(x.iloc[0].mezzi_turni, 0) if len(x) else '—' for x in xs) + ' |')
for lab, a in (('perfetto', 'perf'), ('casuale', 'rand')):
    xs = [t2[(t2.n == n) & (t2.agente == a)] for n in (4, 5, 6)]
    lines.append(f'| Mosse legali medie nelle posizioni di gioco {lab} (C) | ' + ' | '.join(it(x.iloc[0].mosse_legali_medie, 1) if len(x) else '—' for x in xs) + ' |')
for lab, a in (('perfetto', 'perf'), ('casuale', 'rand')):
    xs = [t2[(t2.n == n) & (t2.agente == a)] for n in (4, 5, 6)]
    lines.append(f'| Complessità dell\'albero stimata, $b^d$, gioco {lab} (C) | ' + ' | '.join(f'≈ 10^{x.iloc[0].log10_albero:.0f}' if len(x) else '—' for x in xs) + ' |')
w('TREE_TABLE', '\n'.join(lines))
print('frammenti scritti in', F, sorted(os.listdir(F)))

# ── totale partite simulate ──
import glob
tot = 0
for f in glob.glob(os.path.join(S, 'raw', '*', '*.csv')):
    try:
        tot += max(0, sum(1 for _ in open(f)) - 1)
    except Exception:
        pass
w('TOT_GAMES', it(tot, 0))
print('partite totali', tot)
