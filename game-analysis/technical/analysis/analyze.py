"""Analisi statistica dei tornei (simulations/raw) -> tabelle CSV/Markdown in simulations/ e grafici in reports/figures.

Metodi: intervalli di Wilson, test binomiale esatto, Bradley-Terry (MLE con lieve regolarizzazione), Elo sequenziale
(media su permutazioni), Glicko-2 (30 periodi), bootstrap non parametrico per partite, numerosità campionaria.
Uso: python3 -I analyze.py
"""
import glob
import json
import math
import os
import sys

import numpy as np
import pandas as pd
from scipy import stats

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RAW = os.path.join(ROOT, 'simulations', 'raw')
OUT = os.path.join(ROOT, 'simulations')
FIG = os.path.join(ROOT, 'reports', 'figures')
os.makedirs(FIG, exist_ok=True)
rng = np.random.default_rng(20261205)
RES = {}


def wilson(k, n, z=1.96):
    if n == 0:
        return (float('nan'),) * 3
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return p, c - h, c + h


def load(exp):
    fs = sorted(glob.glob(os.path.join(RAW, exp, '*.csv')))
    if not fs:
        return pd.DataFrame()
    ds = []
    for f in fs:
        try:
            d = pd.read_csv(f)
        except Exception:
            continue
        d['file'] = os.path.basename(f)
        ds.append(d)
    return pd.concat(ds, ignore_index=True) if ds else pd.DataFrame()


# ───────────── rating ─────────────
def bradley_terry(names, wins, prior=0.5, iters=2000):
    """wins[i][j] = vittorie di i su j. MM di Hunter (2004) con `prior` vittorie fittizie per coppia giocata (regolarizzazione)."""
    k = len(names)
    W = np.array(wins, float)
    N = W + W.T
    W = W + prior * (N > 0)
    N = W + W.T
    p = np.ones(k)
    for _ in range(iters):
        num = W.sum(1)
        den = np.array([sum(N[i, j] / (p[i] + p[j]) for j in range(k) if j != i and N[i, j] > 0) for i in range(k)])
        p = num / den
        p /= np.exp(np.mean(np.log(p)))
    return np.log(p)


def elo_seq(games, names, K=16, perms=50):
    idx = {a: i for i, a in enumerate(names)}
    acc = np.zeros(len(names))
    g = games[['agentA', 'agentB', 'winnerA']].values
    for _ in range(perms):
        r = np.full(len(names), 1500.0)
        for t in rng.permutation(len(g)):
            a, b, w = idx[g[t][0]], idx[g[t][1]], g[t][2]
            e = 1 / (1 + 10 ** ((r[b] - r[a]) / 400))
            r[a] += K * (w - e)
            r[b] -= K * (w - e)
        acc += r
    return acc / perms


def glicko2(games, names, tau=0.5, periods=30):
    """Glicko-2 (Glickman 2012): partite mescolate e divise in `periods` periodi di valutazione; partenza 1500/350/0.06."""
    idx = {a: i for i, a in enumerate(names)}
    k = len(names)
    mu = np.zeros(k)
    phi = np.full(k, 350 / 173.7178)
    sig = np.full(k, 0.06)
    g_all = games[['agentA', 'agentB', 'winnerA']].values[rng.permutation(len(games))]
    for batch in np.array_split(g_all, periods):
        upd = [glicko2_period(batch, names, idx, mu, phi, sig, i, tau) for i in range(k)]
        for i, (m2, p2, s2) in enumerate(upd):
            mu[i], phi[i], sig[i] = m2, p2, s2
    return [(1500 + 173.7178 * mu[i], 173.7178 * phi[i], sig[i]) for i in range(k)]


def glicko2_period(batch, names, idx, mu, phi, sig, i, tau):
    g = lambda ph: 1 / math.sqrt(1 + 3 * ph * ph / math.pi ** 2)
    if True:
        opp = []
        for a, b, w in batch:
            if a == names[i]:
                opp.append((idx[b], w))
            elif b == names[i]:
                opp.append((idx[a], 1 - w))
        if not opp:
            return mu[i], math.sqrt(phi[i] ** 2 + sig[i] ** 2), sig[i]
        v_inv, d_sum = 0, 0
        for j, s in opp:
            E = 1 / (1 + math.exp(-g(phi[j]) * (mu[i] - mu[j])))
            v_inv += g(phi[j]) ** 2 * E * (1 - E)
            d_sum += g(phi[j]) * (s - E)
        v = 1 / v_inv
        delta = v * d_sum
        a = math.log(sig[i] ** 2)
        f = lambda x: math.exp(x) * (delta ** 2 - phi[i] ** 2 - v - math.exp(x)) / (2 * (phi[i] ** 2 + v + math.exp(x)) ** 2) - (x - a) / tau ** 2
        A = a
        if delta ** 2 > phi[i] ** 2 + v:
            B = math.log(delta ** 2 - phi[i] ** 2 - v)
        else:
            kk = 1
            while f(a - kk * tau) < 0:
                kk += 1
            B = a - kk * tau
        fA, fB = f(A), f(B)
        for _ in range(100):
            if abs(B - A) < 1e-6:
                break
            C = A + (A - B) * fA / (fB - fA)
            fC = f(C)
            if fC * fB <= 0:
                A, fA = B, fB
            else:
                fA /= 2
            B, fB = C, fC
        s2 = math.exp(A / 2)
        ph_star = math.sqrt(phi[i] ** 2 + s2 ** 2)
        ph_new = 1 / math.sqrt(1 / ph_star ** 2 + 1 / v)
        mu_new = mu[i] + ph_new ** 2 * d_sum
        return mu_new, ph_new, s2


def ladder(n):
    d = load('ladder')
    if d.empty:
        return None
    d = d[d.n == n]
    if d.empty:
        return None
    names = ['rand', 'greedy', 'tact', 'mctsh2000', 'ab2', 'ab4', 'ab6', 'eps0.2', 'eps0.05', 'perf']
    names = [a for a in names if a in set(d.agentA) | set(d.agentB)]
    k = len(names)
    ix = {a: i for i, a in enumerate(names)}
    W = np.zeros((k, k))
    for (a, b), gr in d.groupby(['agentA', 'agentB']):
        W[ix[a], ix[b]] += gr.winnerA.sum()
        W[ix[b], ix[a]] += (1 - gr.winnerA).sum()
    bt = bradley_terry(names, W)
    # bootstrap sulle partite (ricampionamento dentro ogni coppia)
    boots = []
    groups = [gr for _, gr in d.groupby(['agentA', 'agentB'])]
    for _ in range(200):
        Wb = np.zeros((k, k))
        for gr in groups:
            a, b = ix[gr.agentA.iloc[0]], ix[gr.agentB.iloc[0]]
            s = rng.choice(gr.winnerA.values, len(gr))
            Wb[a, b] += s.sum()
            Wb[b, a] += len(s) - s.sum()
        boots.append(bradley_terry(names, Wb, iters=300))
    boots = np.array(boots)
    scale = 400 / math.log(10)
    base = bt[ix['rand']]
    elo = elo_seq(d, names)
    gl = glicko2(d, names)
    rows = []
    for a in names:
        i = ix[a]
        played = W[i].sum() + W[:, i].sum()
        lo, hi = np.percentile((boots[:, i] - boots[:, ix['rand']]) * scale, [2.5, 97.5])
        dd = d[(d.agentA == a) | (d.agentB == a)]
        errs = np.where(dd.agentA == a, dd.errA, dd.errB).sum()
        moves = (dd.plies / 2).sum()
        rows.append(dict(agente=a, partite=int(played), punteggio=W[i].sum() / played, BT_elo=(bt[i] - base) * scale, BT_lo=lo, BT_hi=hi,
                         elo_seq=elo[i] - elo[ix['rand']], glicko2=gl[i][0] - gl[ix['rand']][0], glicko2_RD=gl[i][1],
                         errori_per_partita=errs / len(dd), errori_per_100_mosse=100 * errs / moves))
    tab = pd.DataFrame(rows).sort_values('BT_elo')
    mat = pd.DataFrame(W / np.maximum(W + W.T, 1), index=names, columns=names)
    cnt = pd.DataFrame(W + W.T, index=names, columns=names)
    tab.to_csv(os.path.join(OUT, f'ladder_ratings_n{n}.csv'), index=False)
    mat.to_csv(os.path.join(OUT, f'ladder_matrix_n{n}.csv'))
    cnt.to_csv(os.path.join(OUT, f'ladder_counts_n{n}.csv'))
    RES[f'ladder_n{n}'] = dict(table=tab.round(3).to_dict('records'), matrix=mat.round(3).to_dict())
    return tab, mat


def selfplay():
    d = load('selfplay')
    if d.empty:
        return
    rows = []
    for (n, t, a), gr in d.groupby(['n', 'target', 'agentA']):
        N = len(gr)
        k = int((gr.winnerA == gr.starterA).sum())
        p, lo, hi = wilson(k, N)
        pv = stats.binomtest(k, N, 0.5).pvalue
        r = dict(n=n, modalita='Tre Lune' if t == 2 else 'Scintilla', agente=a, partite=N, vince_chi_inizia=p, ic_lo=lo, ic_hi=hi, p_value=pv,
                 mezzi_turni=gr.plies.mean(), mezzi_turni_sd=gr.plies.std(), mosse_legali_medie=(gr.branchSum / gr.branchCnt).mean(),
                 log10_albero=gr.plies.mean() * np.log10(gr.branchSum.sum() / gr.branchCnt.sum()),
                 errori_per_partita=(gr.errA + gr.errB).mean(), errori_per_100_mosse=100 * (gr.errA + gr.errB).sum() / gr.plies.sum(), cambi_esito=gr.swings.mean(), quota_errori_in_apertura=(gr.errA_open + gr.errB_open).sum() / max(1, (gr.errA + gr.errB).sum()))
        if t == 2:
            l3 = gr.laps == 3
            r.update(arriva_lune3=l3.mean(),
                     luna1_vinta_da_chi_la_inizia=(gr.lap1_winA == gr.lap1_startA).mean(),
                     luna2_vinta_da_chi_la_inizia=(gr[gr.laps >= 2].lap2_winA == gr[gr.laps >= 2].lap2_startA).mean(),
                     luna3_vinta_da_chi_la_inizia=(gr[l3].lap3_winA == gr[l3].lap3_startA).mean() if l3.any() else np.nan,
                     rimonte=((gr.lap1_winA != gr.winnerA)).mean(),
                     magie_luna1=(gr.fxA_lap1 + gr.fxB_lap1).mean(), magie_luna2=(gr[gr.laps >= 2].fxA_lap2 + gr[gr.laps >= 2].fxB_lap2).mean(),
                     magie_luna3=(gr[l3].fxA_lap3 + gr[l3].fxB_lap3).mean() if l3.any() else np.nan,
                     magie_in_mano_luna3=((gr[l3].tokA_lap3 + gr[l3].tokB_lap3) / 2).mean() if l3.any() else np.nan,
                     sonni=(gr.sleepA + gr.sleepB).mean(), rabbie=(gr.rageA + gr.rageB).mean(),
                     **token_effect(gr),
                     chi_chiude_apertura_perde_luna1=(gr[gr.lap1_closerA >= 0].lap1_closerA != gr[gr.lap1_closerA >= 0].lap1_winA).mean())
        hows = pd.concat([gr.lap1_how, gr.lap2_how, gr.lap3_how])
        hows = hows[hows > 0]
        r.update(lune_vinte_col_sonno=(hows == 2).mean(), lune_vinte_per_blocco_rabbia=(hows == 3).mean())
        rows.append(r)
    tab = pd.DataFrame(rows)
    tab.to_csv(os.path.join(OUT, 'selfplay_summary.csv'), index=False)
    RES['selfplay'] = tab.round(4).to_dict('records')
    return tab


def token_effect(gr):
    """Lune 2 e 3: chi parte con più Magie vince la Luna? (Magie a inizio Luna 2 = 3 − usate nella Luna 1; Luna 3 dal registro.)"""
    out = {}
    g2 = gr[gr.laps >= 2]
    a2, b2 = 3 - g2.fxA_lap1, 3 - g2.fxB_lap1
    m = a2 != b2
    if m.sum():
        out['luna2_piu_magie_vince'] = ((a2[m] > b2[m]).astype(int) == g2[m].lap2_winA).mean()
        out['luna2_magie_diverse'] = m.mean()
    g3 = gr[gr.laps == 3]
    m3 = g3.tokA_lap3 != g3.tokB_lap3
    if m3.sum():
        out['luna3_piu_magie_vince'] = ((g3.tokA_lap3[m3] > g3.tokB_lap3[m3]).astype(int) == g3[m3].lap3_winA).mean()
        out['luna3_magie_diverse'] = m3.mean()
    return out


def pair_table(exp):
    d = load(exp)
    if d.empty:
        return None
    rows = []
    for f, gr in d.groupby('file'):
        N = len(gr)
        k = int(gr.winnerA.sum())
        p, lo, hi = wilson(k, N)
        ks = int((gr.winnerA == gr.starterA).sum())
        ps, slo, shi = wilson(ks, N)
        rows.append(dict(file=f, n=gr.n.iloc[0], A=gr.agentA.iloc[0], B=gr.agentB.iloc[0], tokens=gr.tokens.iloc[0], refill=gr.refill.iloc[0], partite=N,
                         punteggio_A=p, ic_lo=lo, ic_hi=hi, p_value=stats.binomtest(k, N, 0.5).pvalue, vince_chi_inizia=ps, vci_lo=slo, vci_hi=shi,
                         errA_100=100 * gr.errA.sum() / (gr.plies / 2).sum(), errB_100=100 * gr.errB.sum() / (gr.plies / 2).sum(),
                         mezzi_turni=gr.plies.mean(), arriva_lune3=(gr.laps == 3).mean(), rimonte=(gr.lap1_winA != gr.winnerA).mean(),
                         magie=(gr.sleepA + gr.rageA + gr.sleepB + gr.rageB).mean()))
    tab = pd.DataFrame(rows)
    tab.to_csv(os.path.join(OUT, f'{exp}_summary.csv'), index=False)
    RES[exp] = tab.round(4).to_dict('records')
    return tab


def repobots():
    """Partite tra i bot del gioco (validation/repoBots.ts) giudicate con l'oracolo (engine/judge)."""
    fs = sorted(glob.glob(os.path.join(RAW, 'repobots', '*.csv')))
    if not fs:
        return
    names = {0: 'Facile (Lepre Veloce)', 1: 'Medio (Fiume Calmo)', 2: 'Difficile (Falco Notturno)', 3: 'Maestro (Luna Grigia)'}
    rows = []
    for f in fs:
        d = pd.read_csv(f)
        N = len(d)
        k = int(d.winnerA.sum())
        p, lo, hi = wilson(k, N)
        ks = int((d.winnerA == d.starterA).sum())
        ps, slo, shi = wilson(ks, N)
        rows.append(dict(n=d.n.iloc[0], A=names[d.levelA.iloc[0]], B=names[d.levelB.iloc[0]], partite=N, vince_A=p, ic_lo=lo, ic_hi=hi,
                         vince_chi_inizia=ps, vci_lo=slo, vci_hi=shi, errori_100_mosse_A=100 * d.errA.sum() / d.movesA.sum(),
                         errori_100_mosse_B=100 * d.errB.sum() / d.movesB.sum(), quota_errori_in_apertura=(d.errA_open + d.errB_open).sum() / max(1, (d.errA + d.errB).sum()),
                         mezzi_turni=d.plies.mean(), secondi_per_partita=d.secs.mean(), magie_per_partita=(d.fxA + d.fxB).mean()))
    tab = pd.DataFrame(rows)
    tab.to_csv(os.path.join(OUT, 'repobots_summary.csv'), index=False)
    RES['repobots'] = tab.round(4).to_dict('records')
    return tab


def agent_cost():
    """Costo degli agenti nel torneo: millisecondi e nodi per mossa (i nodi nel CSV sono cumulativi per file)."""
    rows = []
    for n in (4, 5, 6):
        acc = {}
        for f in sorted(glob.glob(os.path.join(RAW, 'ladder', f'n{n}_*.csv'))):
            d = pd.read_csv(f)
            if d.empty:
                continue
            for side in 'AB':
                a = d['agent' + side].iloc[0]
                t = acc.setdefault(a, [0.0, 0.0, 0.0, 0])
                t[0] += d['time' + side].sum()
                t[1] += float(d['nodes' + side].iloc[-1])
                t[2] += d.plies.sum() / 2
                t[3] += len(d)
        for a, (sec, nodes, moves, games) in acc.items():
            rows.append(dict(n=n, agente=a, partite=games, ms_per_mossa=1000 * sec / moves, nodi_per_mossa=nodes / moves))
    tab = pd.DataFrame(rows)
    tab.to_csv(os.path.join(OUT, 'agenti_costo.csv'), index=False)
    return tab


def sample_sizes():
    z, zb = 1.96, 0.8416
    out = {}
    for h in (0.05, 0.03, 0.02):
        out[f'IC95_semiampiezza_{h}'] = math.ceil(z * z * 0.25 / h ** 2)
    for p1 in (0.55, 0.60, 0.65):
        out[f'potenza80_per_rilevare_{p1}_vs_0.5'] = math.ceil(((z * math.sqrt(0.25) + zb * math.sqrt(p1 * (1 - p1))) / (p1 - 0.5)) ** 2)
    RES['numerosita'] = out
    return out


# ───────────── grafici ─────────────
def figures():
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    plt.rcParams.update({'font.size': 10, 'axes.edgecolor': '#999999', 'axes.labelcolor': '#191919', 'xtick.color': '#666666', 'ytick.color': '#666666',
                         'axes.spines.top': False, 'axes.spines.right': False, 'axes.grid': True, 'grid.color': '#e6e6e6', 'grid.linewidth': 0.6,
                         'figure.dpi': 150})
    C = ['#257de0', '#f47230', '#00b894']
    sp = RES.get('selfplay')
    if sp:
        t = pd.DataFrame(sp)
        t = t[t.modalita == 'Tre Lune']
        agents = [a for a in ['rand', 'greedy', 'tact', 'ab2', 'ab4', 'ab6', 'mctsh1000', 'eps0.2', 'eps0.05', 'perf'] if a in set(t.agente)]
        fig, ax = plt.subplots(figsize=(8, 3.6))
        w = 0.26
        for j, n in enumerate((4, 5, 6)):
            tt = t[t.n == n].set_index('agente').reindex(agents)
            x = np.arange(len(agents)) + (j - 1) * w
            ax.bar(x, tt.vince_chi_inizia * 100, w - 0.03, color=C[j], label=f'{n} teste')
            ax.errorbar(x, tt.vince_chi_inizia * 100, yerr=[(tt.vince_chi_inizia - tt.ic_lo) * 100, (tt.ic_hi - tt.vince_chi_inizia) * 100], fmt='none',
                        ecolor='#555555', elinewidth=0.8, capsize=2)
        ax.axhline(50, color='#666666', lw=0.8, ls='--')
        ax.set_xticks(np.arange(len(agents)))
        ax.set_xticklabels(agents)
        ax.set_ylabel('% partite vinte da chi inizia')
        ax.set_ylim(0, 105)
        ax.set_title('Tre Lune, agente contro se stesso: vantaggio di chi inizia (IC 95%)', loc='left', fontsize=10)
        ax.legend(frameon=False, ncol=3, loc='upper left')
        fig.tight_layout()
        fig.savefig(os.path.join(FIG, 'fig_vantaggio_primo.png'))
        plt.close(fig)
    for n in (4, 5, 6):
        L = RES.get(f'ladder_n{n}')
        if not L:
            continue
        tab = pd.DataFrame(L['table'])
        fig, ax = plt.subplots(figsize=(6.5, 3.4))
        y = np.arange(len(tab))
        ax.barh(y, tab.BT_elo, color=C[0], height=0.6)
        ax.errorbar(tab.BT_elo, y, xerr=[(tab.BT_elo - tab.BT_lo).clip(lower=0), (tab.BT_hi - tab.BT_elo).clip(lower=0)], fmt='none', ecolor='#555555', elinewidth=0.8, capsize=2)
        for yi, (v, hi) in enumerate(zip(tab.BT_elo, tab.BT_hi)):
            ax.text(max(v, hi) + 25, yi, f'{v:.0f}', va='center', fontsize=8, color='#666666')
        ax.set_yticks(y)
        ax.set_yticklabels(tab.agente)
        ax.set_xlabel('forza (Bradley-Terry, scala Elo; casuale = 0)')
        ax.set_title(f'Classifica degli agenti, {n} teste, Tre Lune (IC 95% bootstrap)', loc='left', fontsize=10)
        fig.tight_layout()
        fig.savefig(os.path.join(FIG, f'fig_classifica_n{n}.png'))
        plt.close(fig)
    rp = RES.get('restricted')
    if rp:
        names = {1: 'senza Sonno', 2: 'senza Rabbia', 3: 'senza Magie', 4: 'rotazioni di 1 scatto', 8: 'solo rotazioni massime',
                 16: 'apertura senza mosse d\'attesa', 32: 'niente Magie nella Luna 1', 64: 'niente Magie sulla base',
                 128: 'niente Magie sulla cima', 256: 'apertura solo di 1 scatto'}
        t = pd.DataFrame(rp)
        t['mask'] = t.A.str.split(':r').str[1].astype(int)
        t = t.sort_values('punteggio_A')
        fig, ax = plt.subplots(figsize=(7.5, 3.8))
        y = np.arange(len(t))
        ax.barh(y, t.punteggio_A * 100, color=C[1], height=0.6)
        ax.errorbar(t.punteggio_A * 100, y, xerr=[(t.punteggio_A - t.ic_lo) * 100, (t.ic_hi - t.punteggio_A) * 100], fmt='none', ecolor='#555555',
                    elinewidth=0.8, capsize=2)
        for yi, (v, hi) in enumerate(zip(t.punteggio_A, t.ic_hi)):
            ax.text(hi * 100 + 1.5, yi, f'{v * 100:.0f}%', va='center', fontsize=8, color='#666666')
        ax.axvline(50, color='#666666', lw=0.8, ls='--')
        ax.set_yticks(y)
        ax.set_yticklabels([names.get(m, str(m)) for m in t['mask']])
        ax.set_xlim(0, 100)
        ax.set_xlabel('% partite vinte dall\'agente ristretto contro lo stesso agente libero')
        ax.set_title('Restricted play, 6 teste: AB(6) con una restrizione contro AB(6) (IC 95%)', loc='left', fontsize=10)
        fig.tight_layout()
        fig.savefig(os.path.join(FIG, 'fig_restricted.png'))
        plt.close(fig)
    dp = RES.get('depth')
    if dp:
        t = pd.DataFrame(dp)
        fig, axs = plt.subplots(1, 2, figsize=(9, 3.4))
        for j, n in enumerate((4, 6)):
            tt = t[t.n == n].copy()
            tt['d'] = tt.A.str[2:].astype(int)
            tt = tt.sort_values('d')
            axs[0].plot(tt.d, tt.punteggio_A * 100, marker='o', color=C[j], lw=2, label=f'{n} teste')
            axs[0].fill_between(tt.d, tt.ic_lo * 100, tt.ic_hi * 100, color=C[j], alpha=0.15, lw=0)
            axs[1].plot(tt.d, tt.errA_100, marker='o', color=C[j], lw=2, label=f'{n} teste')
        axs[0].axhline(50, color='#666666', lw=0.8, ls='--')
        axs[0].set_xlabel('profondità d (mezzi turni)')
        axs[0].set_ylabel('% vittorie di AB(d) contro AB(d−1)')
        axs[0].legend(frameon=False)
        axs[1].set_xlabel('profondità d (mezzi turni)')
        axs[1].set_ylabel('errori decisivi ogni 100 mosse')
        axs[1].set_ylim(bottom=0)
        axs[0].set_title('Guadagno di un mezzo turno di calcolo', loc='left', fontsize=10)
        axs[1].set_title('Errori (oracolo esatto) di AB(d)', loc='left', fontsize=10)
        fig.tight_layout()
        fig.savefig(os.path.join(FIG, 'fig_profondita.png'))
        plt.close(fig)


if __name__ == '__main__':
    for n in (4, 5, 6):
        ladder(n)
    selfplay()
    for e in ('depth', 'restricted', 'rules', 'mcts'):
        pair_table(e)
    repobots()
    agent_cost()
    sample_sizes()
    figures()
    with open(os.path.join(OUT, 'risultati_statistici.json'), 'w') as f:
        json.dump(RES, f, indent=1, default=float)
    print(json.dumps({k: (v if k in ('numerosita',) else '...') for k, v in RES.items()}, indent=1))
