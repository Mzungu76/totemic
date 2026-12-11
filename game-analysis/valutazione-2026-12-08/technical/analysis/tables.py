"""Tabelle Markdown del rapporto generate dai CSV di simulations/ (così ogni numero del rapporto viene dai dati).
Scrive reports/parti/tab_*.md. Da eseguire dopo analyze.py."""
import glob, os
import numpy as np
import pandas as pd

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SET = os.environ.get("MAKOKA_SET", "")  # variante: simulations/<set>/ e reports/<set>/parti/
SIM = os.path.join(BASE, "simulations", SET) if SET else os.path.join(BASE, "simulations"); RAW = os.path.join(SIM, "raw")
OUT = os.path.join(BASE, "reports", SET, "parti") if SET else os.path.join(BASE, "reports", "parti"); os.makedirs(OUT, exist_ok=True)
LAB = {"rand": "Casuale", "greedy": "Greedy", "tact": "Tattico (AB3)", "ab1": "AB1", "ab2": "AB2", "ab3": "AB3", "ab4": "AB4", "ab5": "AB5",
       "ab6": "AB6", "ab7": "AB7", "ab8": "AB8", "ab9": "AB9", "mcts1000": "MCTS 1000", "mcts5000": "MCTS 5000", "eps20": "Perfetto ε=20%",
       "eps5": "Perfetto ε=5%", "perf": "Perfetto", "ab6-nofly": "AB6 senza Volo", "ab6-nomagic": "AB6 senza Magie", "ab6-nosleep": "AB6 senza Sonno",
       "ab6-norage": "AB6 senza Rabbia", "ab6-onlyrot": "AB6 solo rotazioni", "ab6-step1": "AB6 rotazioni di 1 scatto", "ab6-step2": "AB6 rotazioni ≤ 2 scatti"}
for _k, _v in [("nofly", "senza Volo"), ("nomagic", "senza Magie"), ("nosleep", "senza Sonno"), ("norage", "senza Rabbia"), ("nohunt", "senza Caccia"),
               ("onlyrot", "solo rotazioni"), ("step1", "rotazioni di 1 scatto"), ("step2", "rotazioni ≤ 2 scatti")]:
    LAB.setdefault(f"ab6-{_k}", f"AB6 {_v}"); LAB[f"ab4-{_k}"] = f"AB4 {_v}"  # AB4: restricted play delle varianti Caccia
ORDER = ["rand", "greedy", "tact", "mcts1000", "mcts5000", "ab4", "ab6", "ab8", "eps20", "eps5", "perf"]


def pc(x, d=1):
    return "—" if pd.isna(x) else f"{100 * x:.{d}f}".replace(".", ",")


def num(x, d=1):
    return "—" if pd.isna(x) else f"{x:,.{d}f}".replace(",", " ").replace(".", ",").replace(" ", ".")


def pv(p):
    if pd.isna(p):
        return "—"
    return "< 0,001" if p < 0.001 else f"{p:.3f}".replace(".", ",")


def ci(lo, hi):
    return f"{pc(max(0.0, lo))}–{pc(min(1.0, hi))}"


def md(rows, head):
    out = ["| " + " | ".join(head) + " |", "|" + "|".join("---" for _ in head) + "|"]
    out += ["| " + " | ".join(str(c) for c in r) + " |" for r in rows]
    return "\n".join(out) + "\n"


def w(name, text):
    open(os.path.join(OUT, name), "w").write(text)


def order_key(a):
    k = {"rand": 0, "greedy": 1, "tact": 2, "mcts1000": 3, "mcts5000": 4, "eps20": 7, "eps5": 8, "perf": 9}
    if a in k:
        return k[a]
    if a.startswith("ab") and a[2:].isdigit():
        return 5 + int(a[2:]) / 10
    return 99


# self-play
S = pd.read_csv(os.path.join(SIM, "selfplay_summary.csv"))
for st, fname in (("tre_lune", "tab_selfplay.md"), ("scintilla", "tab_scintilla.md")):
    T = S[S.set == st].copy(); T["o"] = T.agent.map(order_key); T = T.sort_values(["n", "o"])
    rows = []
    for _, r in T.iterrows():
        base = [r.n, LAB.get(r.agent, r.agent), int(r.games), pc(r.starter_rate), ci(r.ci_lo, r.ci_hi), pv(r.p_value)]
        if st == "tre_lune":
            base += [pc(r.luna1_starter_rate), pc(r.later_luna_starter_rate) + " (" + ci(r.later_luna_ci_lo, r.later_luna_ci_hi) + ")", pc(r.three_lunas, 0), pc(1 - r.luna1_winner_wins_match, 0), num(r.plies_mean, 0)]
        else:
            base += [num(r.plies_mean, 0), pc(r.closer_win_rate, 0)]
        rows.append(base)
    head = ["Teste", "Agente", "Partite distinte", "Vince chi inizia %", "IC 95%", "p (test binomiale)"]
    head += ["1ª Luna vinta da chi la inizia %", "Lune 2–3 vinte da chi le inizia (perdente della precedente) %, IC 95%", "Partite alla 3ª Luna %", "Rimonte (perde la 1ª Luna, vince) %", "Mezzi turni"] if st == "tre_lune" else ["Mezzi turni", "Chi chiude l'apertura vince %"]
    w(fname, md(rows, head))

# coppie
P = pd.read_csv(os.path.join(SIM, "pairs_summary.csv"))
P = P[P.A != P.B]
dep = P[P.A.str.match(r"^ab\d$") & P.B.str.match(r"^ab\d$")].copy()
dep["dA"] = dep.A.str[2:].astype(int); dep["dB"] = dep.B.str[2:].astype(int); dep = dep[dep.dB == dep.dA + 1].sort_values(["n", "dA"])
rows = [[r.n, f"AB{r.dB} contro AB{r.dA}", int(r.games), pc(1 - r.A_score), ci(1 - r.ci_hi, 1 - r.ci_lo), num(r.msB_per_game / max(1, r.plies_mean / 2), 2), num(r.nodesB_per_game / max(1, r.plies_mean / 2), 0)] for _, r in dep.iterrows()]
w("tab_depth.md", md(rows, ["Teste", "Confronto", "Partite", "Vince il più profondo %", "IC 95%", "ms per mossa (più profondo)", "nodi per mossa (più profondo)"]))
RSTR = P.A.str.match(r"^ab\d-")
RB = "AB4" if P.A.str.startswith("ab4-").any() else "AB6"
lad = P[~P.index.isin(dep.index) & ~RSTR].copy()
lad["o"] = lad.A.map(order_key) * 100 + lad.B.map(order_key); lad = lad.sort_values(["n", "o"])
rows = [[r.n, LAB.get(r.A, r.A), LAB.get(r.B, r.B), int(r.games), pc(r.A_score), ci(r.ci_lo, r.ci_hi), pv(r.p_value)] for _, r in lad.iterrows()]
w("tab_ladder.md", md(rows, ["Teste", "Agente A", "Agente B", "Partite", "Punteggio di A %", "IC 95%", "p"]))
rs = P[RSTR].copy(); rs["o"] = rs.A.map(list(LAB).index); rs = rs.sort_values(["n", "o"])
rows = [[r.n, LAB.get(r.A, r.A), int(r.games), pc(r.A_score), ci(r.ci_lo, r.ci_hi), pv(r.p_value), num(r.plies_mean, 0)] for _, r in rs.iterrows()]
w("tab_restricted.md", md(rows, ["Teste", f"Agente ristretto (contro {RB} completo)", "Partite", "Punteggio del ristretto %", "IC 95%", "p", "Mezzi turni"]))

# rating
B = pd.read_csv(os.path.join(SIM, "ratings_bradley_terry.csv")); B["o"] = B.agent.map(order_key); B = B.sort_values(["n", "o"])
rows = [[r.n, LAB.get(r.agent, r.agent), num(r.elo, 0), f"{num(r.elo_lo, 0)}–{num(r.elo_hi, 0)}"] for _, r in B.iterrows()]
txt = md(rows, ["Teste", "Agente", "Elo (Casuale = 0)", "IC 95% bootstrap"])
h = B.groupby("n").first()
txt += "\nVantaggio di chi inizia stimato nel modello: " + "; ".join(f"{n} teste {num(r.first_move_elo, 0)} Elo (IC {num(r.first_move_lo, 0)}…{num(r.first_move_hi, 0)})" for n, r in h.iterrows()) + ".\n"
w("tab_bt.md", txt)

# errori (4 teste)
E = pd.read_csv(os.path.join(SIM, "errori_per_agente_n4.csv"))
E = E[E.agent.isin(ORDER) | E.agent.str.match(r"^ab\d$")].copy()
E["o"] = E.agent.map(order_key); E = E.sort_values("o")
rows = [[LAB.get(r.agent, r.agent), int(r.moves), int(r.err), num(r.err_per100, 1), pc(r.err_open_share, 0)] for _, r in E.iterrows()]
w("tab_errori.md", md(rows, ["Agente", "Mosse giudicate", "Errori decisivi", "Errori ogni 100 mosse", "di cui in apertura %"]))

# scelte e albero
L = pd.read_csv(os.path.join(SIM, "scelte_lungo_le_partite_n4.csv")); G = pd.read_csv(os.path.join(SIM, "albero_di_gioco_n4.csv"))
L["o"] = L.agent.map(order_key); L = L.sort_values(["o", "phase"])
rows = [[LAB.get(r.agent, r.agent), r.phase, int(r.positions), num(r.legal_mean, 1), pc(r.mover_wins_share, 0), num(r.win_moves_mean, 1), pc(r.single_win_move, 0), pc(r.le2_win_moves, 0)] for _, r in L.iterrows()]
w("tab_scelte.md", md(rows, ["Partite di", "Fase", "Posizioni", "Mosse legali (media)", "Chi muove vince %", "Mosse vincenti (media, se vince)", "Una sola mossa vincente %", "Al più 2 %"]))
G["o"] = G.agent.map(order_key); G = G.sort_values("o")
rows = [[LAB.get(r.agent, r.agent), int(r.lunas), num(r.plies_mean, 0), num(r.branching_mean, 1), num(r.log10_tree_mean, 0), num(r.log10_tree_median, 0), num(r.log10_tree_p90, 0)] for _, r in G.iterrows()]
w("tab_albero.md", md(rows, ["Lune giocate da", "Lune", "Mezzi turni per Luna", "Mosse legali medie", "log10 albero (media)", "mediana", "90° percentile"]))

# albero di gioco per partita intera (tree.cpp sulle partite archiviate)
f = os.path.join(SIM, "albero_di_gioco_riassunto.csv")
if os.path.exists(f):
    A = pd.read_csv(f); A["o"] = A.agente.map(order_key)
    MOD = {"tre_lune": "Tre Lune", "scintilla": "Scintilla"}
    A["m"] = A.modalita.map({"tre_lune": 0, "scintilla": 1}); A = A.sort_values(["m", "n", "o"])
    rows = [[MOD[r.modalita], r.n, LAB.get(r.agente, r.agente), int(r.partite), num(r.mezzi_turni, 0), num(r.mosse_legali_medie, 1), num(r.log10_luna_media, 0), num(r.log10_partita_media, 0), num(r.log10_partita_mediana, 0), num(r.log10_partita_p90, 0)] for _, r in A.iterrows()]
    w("tab_albero_partita.md", md(rows, ["Modalità", "Teste", "Partite di", "Partite", "Mezzi turni per partita", "Mosse legali medie", "log10 per Luna (media)", "log10 partita (media)", "mediana", "90° percentile"]))

# aperture
EN = pd.read_csv(os.path.join(SIM, "aperture_entropia.csv")); EN["o"] = EN.agent.map(order_key); EN = EN.sort_values(["n", "o"])
rows = [[r.n, LAB.get(r.agent, r.agent), int(r.games), int(r.distinct_first), num(r.H_first_bits, 2), num(np.log2(20 if r.n == 4 else 25 if r.n == 5 else 30), 2), int(r.distinct_first2), num(r.H_first2_bits, 2), f"{r.top_first} ({pc(r.top_first_share, 0)}%)"] for _, r in EN.iterrows()]
w("tab_aperture.md", md(rows, ["Teste", "Agente", "Partite", "Prime mosse diverse", "Entropia prima mossa (bit)", "Massimo possibile (bit)", "Coppie di mosse diverse", "Entropia prime due (bit)", "Prima mossa più frequente"]))

# costo degli agenti (tempo e nodi per mossa), da tutte le partite
rows = []
allg = pd.concat([pd.read_csv(f, dtype={"lunas": str}) for f in glob.glob(os.path.join(RAW, "*", "n*_t*.csv"))], ignore_index=True)
recs = []
for side in ("A", "B"):
    recs.append(pd.DataFrame(dict(n=allg.n, agent=allg["agent" + side], ms=allg["ms" + side], nodes=allg["nodes" + side], moves=allg.plies / 2)))
C = pd.concat(recs); C = C[C.agent.isin(ORDER)]
C = C.groupby(["n", "agent"]).sum().reset_index(); C["o"] = C.agent.map(order_key); C = C.sort_values(["n", "o"])
rows = [[r.n, LAB.get(r.agent, r.agent), num(r.ms / r.moves, 3), num(r.nodes / r.moves, 0)] for _, r in C.iterrows()]
w("tab_costo.md", md(rows, ["Teste", "Agente", "ms per mossa (circa)", "nodi per mossa (circa)"]))

# bot del repository
f = os.path.join(SIM, "bot_repository_n4.csv")
if os.path.exists(f):
    R = pd.read_csv(f); NM = {0: "Lepre Veloce (0)", 1: "Fiume Calmo (1)", 2: "Falco Notturno (2)", 3: "Luna Grigia (3)"}
    rows = [[NM[r.levelA], NM[r.levelB], int(r.games), pc(r.A_score), ci(r.ci_lo, r.ci_hi), pc(r.starter_rate), num(r.errA_per100, 1), num(r.errB_per100, 1), num(r.msA_per_move, 0), num(r.msB_per_move, 0)] for _, r in R.iterrows()]
    w("tab_repobots.md", md(rows, ["Bot A", "Bot B", "Partite", "Punteggio di A %", "IC 95%", "Vince chi inizia %", "Errori di A ogni 100 mosse", "Errori di B", "ms per mossa A", "ms per mossa B"]))
print("tabelle scritte")
