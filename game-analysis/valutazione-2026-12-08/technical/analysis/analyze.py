"""Analisi statistica delle simulazioni (valutazione del 08/12/2026).

Legge simulations/raw/**.csv e scrive i riassunti in simulations/*.csv, simulations/risultati.json e i grafici in reports/figures/.
Metodi: intervalli di Wilson al 95%, test binomiale esatto (bilaterale), modello di Bradley-Terry con vantaggio della prima mossa
(stima di massima verosimiglianza, scala Elo) con intervalli bootstrap (partite ricampionate dentro ogni coppia, 200 repliche),
entropia di Shannon delle aperture.
"""
import glob, json, math, os, re, sys
from collections import Counter, defaultdict
import numpy as np
import pandas as pd
from scipy import optimize, stats
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
# MAKOKA_SET=variante_terra: stessa analisi sui dati di una variante (simulations/<set>/, reports/<set>/figures/)
SET = os.environ.get("MAKOKA_SET", "")
SIM = os.path.join(BASE, "simulations", SET) if SET else os.path.join(BASE, "simulations")
RAW = os.path.join(SIM, "raw")
FIG = os.path.join(BASE, "reports", SET, "figures") if SET else os.path.join(BASE, "reports", "figures")
os.makedirs(FIG, exist_ok=True)
os.makedirs(FIG, exist_ok=True)

# palette (istanza di riferimento, modo chiaro): slot 1 blu, 2 arancio, 3 acqua; testi grigi
C1, C2, C3, C4 = "#257de0", "#f47230", "#00b894", "#6a4ce2"
TXT, TXT2, GRID = "#191919", "#666666", "#e5e5e5"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10, "axes.edgecolor": "#bbbbbb", "axes.labelcolor": TXT, "xtick.color": TXT2,
                     "ytick.color": TXT2, "axes.grid": True, "grid.color": GRID, "grid.linewidth": 0.8, "axes.spines.top": False, "axes.spines.right": False,
                     "axes.titlesize": 11, "axes.titleweight": "bold", "axes.titlecolor": TXT, "figure.dpi": 150})

AGENT_ORDER = ["rand", "greedy", "tact", "mcts1000", "mcts5000", "ab4", "ab6", "ab8", "eps20", "eps5", "perf"]
AGENT_LABEL = {"rand": "Casuale", "greedy": "Greedy", "tact": "Tattico (AB3)", "ab4": "Alpha-beta 4", "ab6": "Alpha-beta 6", "ab8": "Alpha-beta 8",
               "mcts1000": "MCTS 1000", "mcts5000": "MCTS 5000", "eps20": "Perfetto ε=20%", "eps5": "Perfetto ε=5%", "perf": "Perfetto"}


def wilson(k, n, z=1.96):
    if n == 0:
        return (float("nan"),) * 3
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return p, c - h, c + h


def binom_p(k, n):
    return float(stats.binomtest(k, n, 0.5).pvalue) if n else float("nan")


def load(group):
    out = []
    for f in sorted(glob.glob(os.path.join(RAW, group, "*.csv"))):
        d = pd.read_csv(f, dtype={"lunas": str})  # come testo: «011» non deve diventare 11
        if len(d):
            out.append(d)
    return pd.concat(out, ignore_index=True) if out else pd.DataFrame()


def per_player_cols(d):
    """Righe per (partita, giocatore) con le mosse e gli errori."""
    rows = []
    for _, r in d.iterrows():
        for side, other in (("A", "B"), ("B", "A")):
            rows.append(dict(n=r.n, agent=r["agent" + side], moves=r["judged" + side], err=r["err" + side], errOpen=r["errOpen" + side],
                             fly=r["fly" + side], sleep=r["sleep" + side], rage=r["rage" + side]))
    return pd.DataFrame(rows)


def dedupe_selfplay(d):
    """Disegno appaiato: le partite 2k e 2k+1 hanno lo stesso seme e i ruoli scambiati. In self-play (stesso agente) sono la stessa
    partita: si tiene solo la partita pari, così ogni partita distinta conta una volta."""
    if not len(d):
        return d
    same = d.agentA == d.agentB
    return d[~same | (d.game % 2 == 0)]


def luna_starter_stats(g):
    """Lune vinte da chi le inizia. lunas: un carattere per Luna, 0 = la vince chi ha iniziato la partita. La Luna 1 la inizia chi
    inizia la partita (0); la Luna successiva la inizia chi ha perso la precedente."""
    won = tot = 0
    for s in g.lunas.astype(str):
        st = 0
        for c in s:
            w = int(c); won += (w == st); tot += 1; st = 1 - w
    return won, tot


def summarize_selfplay(d, label):
    rows = []
    d = dedupe_selfplay(d)
    for (n, a, t), g in d.groupby(["n", "agentA", "target"]):
        k = int(g.starter_won.sum()); N = len(g)
        lw, lt = luna_starter_stats(g); lp, llo, lhi = wilson(lw, lt)
        l1 = int((g.lunas.astype(str).str[0] == "0").sum()); l1p, l1lo, l1hi = wilson(l1, N)
        # Lune 2 e 3: le inizia chi ha perso la precedente
        lnw, lnt = lw - l1, lt - N; lnp, lnlo, lnhi = wilson(lnw, lnt) if lnt > 0 else (float("nan"),) * 3
        snow = (((g.lunas.astype(str).str[0] == "0").astype(int)) == g.starter_won).mean()  # chi vince la Luna 1 vince la partita
        p, lo, hi = wilson(k, N)
        lunas = g.lunas.astype(str)
        three = (lunas.str.len() == 3).mean() if t == 2 else float("nan")
        pp = per_player_cols(g)
        moves = pp.moves.sum()
        rows.append(dict(set=label, n=n, target=t, agent=a, games=N, starter_wins=k, starter_rate=p, ci_lo=lo, ci_hi=hi, p_value=binom_p(k, N),
                         luna1_starter_rate=l1p, luna1_ci_lo=l1lo, luna1_ci_hi=l1hi, luna1_p_value=binom_p(l1, N), luna1_winner_wins_match=snow, lunas_total=lt, luna_starter_rate=lp, luna_ci_lo=llo, luna_ci_hi=lhi, luna_p_value=binom_p(lw, lt), later_lunas=lnt, later_luna_starter_rate=lnp, later_luna_ci_lo=lnlo, later_luna_ci_hi=lnhi, later_luna_p_value=binom_p(lnw, lnt) if lnt > 0 else float("nan"),
                         three_lunas=three, plies_mean=g.plies.mean(), plies_sd=g.plies.std(), fly_per_game=(g.flyA + g.flyB).mean(),
                         magic_per_game=(g.sleepA + g.sleepB + g.rageA + g.rageB).mean(), sleep_share=(g.sleepA + g.sleepB).sum() / max(1, (g.sleepA + g.sleepB + g.rageA + g.rageB).sum()),
                         closer_win_rate=g.closer_wins.sum() / max(1, g.closer_lunas.sum()), closer_lunas=int(g.closer_lunas.sum()),
                         err_per100=(100 * pp.err.sum() / moves) if moves else float("nan"), err_open_share=(pp.errOpen.sum() / pp.err.sum()) if pp.err.sum() else float("nan"),
                         ms_per_game=(g.msA + g.msB).mean(), wake_wins=int(g.wake_wins.sum()), stuck=int(g.stuck.sum()), skips=int(g.skips.sum())))
    return pd.DataFrame(rows)


def pair_summary(d):
    rows = []
    for (n, t, a, b), g in d.groupby(["n", "target", "agentA", "agentB"]):
        N = len(g); k = int((g.winner == "A").sum())
        p, lo, hi = wilson(k, N)
        ga = g[g.starter == "A"]; gb = g[g.starter == "B"]
        rows.append(dict(n=n, target=t, A=a, B=b, games=N, A_wins=k, A_score=p, ci_lo=lo, ci_hi=hi, p_value=binom_p(k, N),
                         A_score_when_starting=(ga.winner == "A").mean() if len(ga) else float("nan"), A_score_when_second=(gb.winner == "A").mean() if len(gb) else float("nan"),
                         starter_rate=g.starter_won.mean(), plies_mean=g.plies.mean(), nodesA_per_game=g.nodesA.mean(), nodesB_per_game=g.nodesB.mean(),
                         msA_per_game=g.msA.mean(), msB_per_game=g.msB.mean()))
    return pd.DataFrame(rows)


def bradley_terry(d, boot=200, seed=7):
    """P(i batte j quando i inizia) = σ(β_i − β_j + h). β del Casuale fissato a 0. Restituisce Elo = β·400/ln10 e h in Elo."""
    agents = sorted(set(d.agentA) | set(d.agentB), key=lambda a: AGENT_ORDER.index(a) if a in AGENT_ORDER else 99)
    idx = {a: i for i, a in enumerate(agents)}
    # partite tra agenti diversi + self-play (servono a stimare h)
    S = np.array([idx[s] for s in np.where(d.starter == "A", d.agentA, d.agentB)])
    O = np.array([idx[s] for s in np.where(d.starter == "A", d.agentB, d.agentA)])
    W = d.starter_won.values.astype(float)
    ref = idx["rand"] if "rand" in idx else 0

    def fit(S, O, W):
        k = len(agents)

        def nll(x):
            beta = np.insert(x[:-1], ref, 0.0); h = x[-1]
            z = beta[S] - beta[O] + h
            ll = W * -np.logaddexp(0, -z) + (1 - W) * -np.logaddexp(0, z)
            return -ll.sum() + 1e-4 * (x[:-1] ** 2).sum()  # leggera regolarizzazione: separazioni complete
        r = optimize.minimize(nll, np.zeros(k), method="L-BFGS-B")
        beta = np.insert(r.x[:-1], ref, 0.0)
        return beta * 400 / math.log(10), r.x[-1] * 400 / math.log(10)

    elo, h = fit(S, O, W)
    rng = np.random.default_rng(seed)
    key = d.agentA + "|" + d.agentB
    groups = [np.where(key.values == kk)[0] for kk in key.unique()]
    B = []; H = []
    for _ in range(boot):
        ii = np.concatenate([rng.choice(gi, len(gi)) for gi in groups])
        e, hh = fit(S[ii], O[ii], W[ii]); B.append(e); H.append(hh)
    B = np.array(B); H = np.array(H)
    res = pd.DataFrame(dict(agent=agents, elo=elo, elo_lo=np.percentile(B, 2.5, axis=0), elo_hi=np.percentile(B, 97.5, axis=0)))
    return res, h, np.percentile(H, 2.5), np.percentile(H, 97.5)


def sample_size(p0=0.5, delta=0.05, alpha=0.05, power=0.8):
    za, zb = stats.norm.ppf(1 - alpha / 2), stats.norm.ppf(power)
    p1 = p0 + delta
    return math.ceil(((za * math.sqrt(p0 * (1 - p0)) + zb * math.sqrt(p1 * (1 - p1))) / delta) ** 2)


def main():
    R = {}
    sp = load("selfplay"); sc = load("scintilla"); ld = load("ladder"); dp = load("depth"); rs = load("restricted")
    # ── self-play: vantaggio di chi inizia
    S1 = pd.concat([summarize_selfplay(sp, "tre_lune") if len(sp) else pd.DataFrame(), summarize_selfplay(sc, "scintilla") if len(sc) else pd.DataFrame()])
    S1.to_csv(os.path.join(SIM, "selfplay_summary.csv"), index=False)
    R["selfplay"] = S1.to_dict(orient="records")
    # ── coppie
    allpairs = pd.concat([x for x in (ld, dp, rs) if len(x)], ignore_index=True)
    P = pair_summary(allpairs) if len(allpairs) else pd.DataFrame()
    P.to_csv(os.path.join(SIM, "pairs_summary.csv"), index=False)
    if len(dp):
        pair_summary(dp).to_csv(os.path.join(SIM, "depth_summary.csv"), index=False)
    if len(rs):
        RS = pair_summary(rs); RS.to_csv(os.path.join(SIM, "restricted_summary.csv"), index=False); R["restricted"] = RS.to_dict(orient="records")
    # ── Bradley-Terry per altezza (scala tra agenti + self-play)
    bt_all = []
    for n in sorted(set(sp.n) if len(sp) else []):
        dd = pd.concat([dedupe_selfplay(sp[sp.n == n]), ld[ld.n == n] if len(ld) else pd.DataFrame()], ignore_index=True)
        dd = dd[dd.agentA.isin(AGENT_ORDER) & dd.agentB.isin(AGENT_ORDER)]
        # il self-play del giocatore perfetto (vince sempre chi inizia, per costruzione) non entra nella stima del vantaggio della prima mossa
        dd = dd[~((dd.agentA == "perf") & (dd.agentB == "perf"))]
        if dd.agentA.nunique() < 3:
            continue
        bt, h, hlo, hhi = bradley_terry(dd)
        bt["n"] = n; bt["first_move_elo"] = h; bt["first_move_lo"] = hlo; bt["first_move_hi"] = hhi
        bt_all.append(bt)
    if bt_all:
        BT = pd.concat(bt_all); BT.to_csv(os.path.join(SIM, "ratings_bradley_terry.csv"), index=False); R["bt"] = BT.to_dict(orient="records")
    # ── errori per livello (4 teste, oracolo)
    parts = [dedupe_selfplay(x[x.n == 4]) for x in (sp, ld, dp, rs) if len(x)]
    four = pd.concat(parts, ignore_index=True) if parts else pd.DataFrame()
    if len(four):
        pp = per_player_cols(four)
        E = pp.groupby("agent").agg(moves=("moves", "sum"), err=("err", "sum"), errOpen=("errOpen", "sum"), fly=("fly", "sum"), sleep=("sleep", "sum"), rage=("rage", "sum")).reset_index()
        E["err_per100"] = 100 * E.err / E.moves; E["err_open_share"] = E.errOpen / E.err.replace(0, np.nan)
        E.to_csv(os.path.join(SIM, "errori_per_agente_n4.csv"), index=False); R["errors_n4"] = E.to_dict(orient="records")
    # ── scelte lungo le partite (oracolo)
    LN = []
    for f in sorted(glob.glob(os.path.join(RAW, "lines", "lines_*.csv"))):
        a = re.search(r"lines_(.+)\.csv", f).group(1); d = pd.read_csv(f); d["agent"] = a; LN.append(d)
    if LN:
        L = pd.concat(LN)
        rows = []
        for (a, ph), g in L.groupby(["agent", "phase"]):
            w = g[g.mover_wins == 1]
            rows.append(dict(agent=a, phase=ph, positions=len(g), legal_mean=g.legal.mean(), legal_p10=g.legal.quantile(.1), legal_p90=g.legal.quantile(.9),
                             mover_wins_share=g.mover_wins.mean(), win_moves_mean=w.win_moves.mean(), win_share_of_legal=(w.win_moves / w.legal).mean(),
                             single_win_move=(w.win_moves == 1).mean(), le2_win_moves=(w.win_moves <= 2).mean(),
                             fly_among_win=(w.win_fly.sum() / w.win_moves.sum()) if len(w) else float("nan"), magic_among_win=(w.win_magic.sum() / w.win_moves.sum()) if len(w) else float("nan"),
                             only_special_wins=((w.win_rot == 0)).mean(), legal_fly_mean=g.legal_fly.mean(), legal_magic_mean=g.legal_magic.mean()))
        # complessità dell'albero (stima di Allis): somma di log10(mosse legali) lungo ogni Luna giocata
        gt = []
        for a, g in L.groupby("agent"):
            per = g.groupby(["game", "lap"]).agg(lg=("legal", lambda x: np.log10(x.clip(lower=1)).sum()), plies=("legal", "size")).reset_index()
            gt.append(dict(agent=a, lunas=len(per), log10_tree_mean=per.lg.mean(), log10_tree_median=per.lg.median(), log10_tree_p90=per.lg.quantile(.9),
                           plies_mean=per.plies.mean(), branching_mean=g.legal.mean()))
        GT = pd.DataFrame(gt); GT.to_csv(os.path.join(SIM, "albero_di_gioco_n4.csv"), index=False); R["game_tree_n4"] = GT.to_dict(orient="records")
        LS = pd.DataFrame(rows); LS.to_csv(os.path.join(SIM, "scelte_lungo_le_partite_n4.csv"), index=False); R["lines"] = LS.to_dict(orient="records")
        # profilo per mezzo turno (perfetto)
        perf = L[L.agent == "perf"].copy()
        if len(perf):
            # finestre di 4 mezzi turni (tolgono l'alternanza tra chi vince e chi perde); mosse vincenti solo dove chi muove vince
            perf["bin"] = (perf.ply // 4) * 4 + 2
            lg = perf.groupby("bin").agg(legal=("legal", "mean"), cnt=("legal", "size"))
            w = perf[perf.mover_wins == 1].groupby("bin").agg(win=("win_moves", "mean"), one=("win_moves", lambda x: (x == 1).mean()), cw=("win_moves", "size"))
            prof = lg.join(w, how="left"); prof = prof[(prof.cnt >= 40) & (prof.cw >= 20)]
            fig, ax = plt.subplots(figsize=(7.2, 3.4))
            ax.plot(prof.index, prof.legal, color=C1, lw=2, label="mosse legali (tutte le posizioni)")
            ax.plot(prof.index, prof.win, color=C2, lw=2, label="mosse che conservano la vittoria (chi muove vince)")
            ax.set_xlabel("mezzo turno nella Luna (finestre di 4)"); ax.set_ylabel("numero medio di mosse"); ax.set_ylim(0, None)
            ax.set_title("4 teste, partite perfette: quante mosse ci sono e quante sono giuste")
            ax.legend(frameon=False, loc="upper right"); fig.tight_layout(); fig.savefig(os.path.join(FIG, "scelte_perfetto.png")); plt.close(fig)
            prof.to_csv(os.path.join(SIM, "profilo_scelte_perfetto_n4.csv"))
    # ── aperture: entropia delle prime mosse
    ent = []
    for f in sorted(glob.glob(os.path.join(SIM, "games", "selfplay_*.txt"))):
        firsts = Counter(); seconds = Counter(); tot = 0
        m = re.search(r"selfplay_n(\d)_t2_(.+)_vs_", os.path.basename(f))
        for line in open(f):
            gid = int(line.split()[0][1:])
            if gid % 2:
                continue  # partita gemella (stesso seme, ruoli scambiati)
            mv = line.split(" : ")[1].split()
            if len(mv) >= 2:
                firsts[mv[0]] += 1; seconds[" ".join(mv[:2])] += 1; tot += 1
        H1 = -sum(c / tot * math.log2(c / tot) for c in firsts.values()); H2 = -sum(c / tot * math.log2(c / tot) for c in seconds.values())
        top = firsts.most_common(1)[0]
        ent.append(dict(n=int(m.group(1)), agent=m.group(2), games=tot, distinct_first=len(firsts), H_first_bits=H1, distinct_first2=len(seconds), H_first2_bits=H2,
                        top_first=top[0], top_first_share=top[1] / tot))
    if ent:
        EN = pd.DataFrame(ent); EN.to_csv(os.path.join(SIM, "aperture_entropia.csv"), index=False); R["openings"] = EN.to_dict(orient="records")
    # ── bot del repository giudicati dall'oracolo (4 teste)
    RB = []
    for f in sorted(glob.glob(os.path.join(RAW, "repobots", "judged_*.csv"))):
        d = pd.read_csv(f, dtype={"lunas": str})
        if len(d):
            RB.append(d)
    if RB:
        B = pd.concat(RB, ignore_index=True)
        rows = []
        for (la, lb), g in B.groupby(["levelA", "levelB"]):
            N = len(g); k = int((g.winner == 0).sum()); p, lo, hi = wilson(k, N)  # giocatore 0 = livello A
            sw = int((g.winner == g.starter).sum()); sp_, slo, shi = wilson(sw, N)
            rows.append(dict(levelA=la, levelB=lb, games=N, A_wins=k, A_score=p, ci_lo=lo, ci_hi=hi, starter_rate=sp_, starter_lo=slo, starter_hi=shi,
                             errA_per100=100 * g.errA.sum() / g.movesA.sum(), errB_per100=100 * g.errB.sum() / g.movesB.sum(),
                             msA_per_move=g.msA.sum() / g.movesA.sum(), msB_per_move=g.msB.sum() / g.movesB.sum()))
        RBS = pd.DataFrame(rows); RBS.to_csv(os.path.join(SIM, "bot_repository_n4.csv"), index=False); R["repobots"] = RBS.to_dict(orient="records")
        lv = []
        for side in ("A", "B"):
            lv.append(pd.DataFrame(dict(level=B["level" + side], moves=B["moves" + side], err=B["err" + side], errOpen=B["errOpen" + side])))
        LV = pd.concat(lv).groupby("level").sum().reset_index(); LV["err_per100"] = 100 * LV.err / LV.moves
        LV.to_csv(os.path.join(SIM, "bot_repository_errori_n4.csv"), index=False); R["repobots_errors"] = LV.to_dict(orient="records")
    R["sample_size"] = {"rilevare 55% contro 50% (α=0,05, potenza 0,8)": sample_size(0.5, 0.05), "rilevare 60% contro 50%": sample_size(0.5, 0.10),
                        "semiampiezza IC95% ±5% a p=0,5": math.ceil((1.96 ** 2) * 0.25 / 0.05 ** 2), "semiampiezza IC95% ±7% a p=0,5": math.ceil((1.96 ** 2) * 0.25 / 0.07 ** 2)}
    json.dump(R, open(os.path.join(SIM, "risultati.json"), "w"), indent=1, ensure_ascii=False, default=float)
    figures(S1, P, rs)
    print("ok")


def figures(S1, P, rs):
    # 1. vantaggio di chi inizia per agente (Tre Lune): un pannello, una riga per agente, un colore per altezza
    T = S1[(S1.get("set") == "tre_lune")] if len(S1) else S1
    if len(T):
        ags = [a for a in AGENT_ORDER if a in set(T.agent)]
        fig, ax = plt.subplots(figsize=(7.6, 0.5 * len(ags) + 1.6))
        for j, (n, c) in enumerate(zip([4, 5, 6], [C1, C2, C3])):
            t = T[T.n == n]
            if not len(t):
                continue
            y = np.array([ags.index(a) for a in t.agent]) + (j - 1) * 0.22
            ax.hlines(y, t.ci_lo * 100, t.ci_hi * 100, color=c, lw=2)
            ax.plot(t.starter_rate * 100, y, "o", color=c, ms=6, mec="white", mew=1.5, label=f"{n} teste")
        ax.axvline(50, color=TXT2, lw=1, ls="--")
        ax.set_yticks(range(len(ags))); ax.set_yticklabels([AGENT_LABEL.get(a, a) for a in ags]); ax.invert_yaxis()
        ax.set_xlim(20, 105); ax.set_xlabel("% partite vinte da chi inizia la prima Luna (IC 95% di Wilson)")
        ax.set_title("Tre Lune, stesso agente contro sé stesso: vince chi inizia?", pad=28)
        ax.legend(frameon=False, loc="lower center", bbox_to_anchor=(0.5, 1.0), ncol=3); ax.grid(axis="y", visible=False)
        fig.tight_layout(); fig.savefig(os.path.join(FIG, "vantaggio_prima_mossa.png")); plt.close(fig)
    # 2. scala di profondità
    if len(P):
        D = P[P.A.str.match(r"^ab\d+$") & P.B.str.match(r"^ab\d+$")].copy()
        D["dA"] = D.A.str[2:].astype(int); D["dB"] = D.B.str[2:].astype(int)
        D = D[D.dB == D.dA + 1]
        if len(D):
            fig, ax = plt.subplots(figsize=(7.2, 3.6))
            for n, c in zip([4, 5, 6], [C1, C2, C3]):
                t = D[D.n == n].sort_values("dA")
                sc = 1 - t.A_score
                ax.errorbar(t.dB + (n - 5) * 0.08, sc * 100, yerr=[(sc - (1 - t.ci_hi)) * 100, ((1 - t.ci_lo) - sc) * 100], color=c, lw=2, marker="o", ms=6, mec="white", capsize=0, label=f"{n} teste")
            ax.axhline(50, color=TXT2, lw=1, ls="--")
            ax.set_xlabel("profondità d (mezzi turni) dell'agente più profondo"); ax.set_ylabel("% vittorie di AB(d) contro AB(d−1)")
            ax.set_title("Quanto rende un mezzo turno di calcolo in più (Tre Lune)"); ax.legend(frameon=False)
            fig.tight_layout(); fig.savefig(os.path.join(FIG, "profondita.png")); plt.close(fig)
    # 3. restricted play: un pannello, una riga per restrizione, un colore per altezza
    if len(rs):
        RS = pair_summary(rs)
        RS = RS[RS.A != RS.B]
        # agente di base del restricted play: AB6 (regole attuali e varianti «terra»), AB4 (varianti Caccia, più lente)
        rb = "ab4" if any(str(a).startswith("ab4-") for a in RS.A) else "ab6"
        lab = {f"{rb}-{k}": v for k, v in [("nofly", "senza Volo"), ("nosleep", "senza Sonno"), ("norage", "senza Rabbia"), ("nohunt", "senza Caccia"),
               ("nomagic", "senza Magie"), ("onlyrot", "solo rotazioni"), ("step2", "rotazioni ≤ 2 scatti"), ("step1", "rotazioni di 1 scatto")]}
        rows = [k for k in lab if k in set(RS.A)]
        fig, ax = plt.subplots(figsize=(7.6, 0.5 * len(rows) + 1.6))
        for j, (n, c) in enumerate(zip([4, 5, 6], [C1, C2, C3])):
            t = RS[RS.n == n]
            if not len(t):
                continue
            y = np.array([rows.index(a) for a in t.A]) + (j - 1) * 0.22
            ax.hlines(y, t.ci_lo * 100, t.ci_hi * 100, color=c, lw=2)
            ax.plot(t.A_score * 100, y, "o", color=c, ms=6, mec="white", mew=1.5, label=f"{n} teste")
        ax.axvline(50, color=TXT2, lw=1, ls="--")
        ax.set_yticks(range(len(rows))); ax.set_yticklabels([lab[k] for k in rows]); ax.invert_yaxis()
        ax.set_xlim(-2, 75); ax.set_xlabel(f"% vittorie dell'agente ristretto contro {rb.upper()} completo (IC 95%)")
        ax.set_title("Restricted play: quanto vale ogni possibilità (Tre Lune)", pad=28)
        ax.legend(frameon=False, loc="lower center", bbox_to_anchor=(0.5, 1.0), ncol=3); ax.grid(axis="y", visible=False)
        fig.tight_layout(); fig.savefig(os.path.join(FIG, "restricted_play.png")); plt.close(fig)

if __name__ == "__main__":
    main()
