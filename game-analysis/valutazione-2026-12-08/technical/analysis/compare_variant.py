"""Figure di confronto tra regole attuali e varianti (dati già riassunti da analyze.py in ciascun insieme).
Senza argomenti: regole attuali contro variante «animali di terra», uscite in reports/variante_terra/figures/.
Con MAKOKA_CMP=terramagie: tre regolamenti (attuali, «terra», «terra con Magie»), uscite in reports/variante_terra_magie/figures/.
Con MAKOKA_CMP=terrapartita: quattro regolamenti (in più «una volta a partita»), uscite in reports/variante_terra_partita/figures/.
Con MAKOKA_CMP=terragiocatore: attuali, «terra», «una volta a partita», «una volta per giocatore»; uscite in
reports/variante_terra_giocatore/figures/ (la via intermedia resta nelle tabelle del confronto, non nei grafici: quattro serie al massimo).
Con MAKOKA_CMP=caccia1 o caccia2: regole attuali e varianti Caccia (caccia2 mostra anche la Caccia 1); uscite in reports/variante_<cmp>/figures/.
Per la Caccia il restricted play usa AB4, e per le regole attuali il riferimento è simulations/riferimento_ab4 (stessi semi e numeri)."""
import os
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SIM = os.path.join(BASE, "simulations")
CMP = os.environ.get("MAKOKA_CMP", "")
TRE = CMP in ("terramagie", "terrapartita")  # (terragiocatore: insieme proprio, sotto)
# (etichetta, colore = slot categoriale in ordine fisso, cartella dei dati, simbolo: secondo canale oltre al colore)
SETS = [("Regole attuali", "#257de0", SIM, "o"), ("Variante «terra»", "#f47230", os.path.join(SIM, "variante_terra"), "s")]
if TRE:
    SETS.append(("Via intermedia «terra con Magie»", "#00b894", os.path.join(SIM, "variante_terra_magie"), "D"))
if CMP == "terrapartita":
    SETS.append(("«Una volta a partita»", "#f2a600", os.path.join(SIM, "variante_terra_partita"), "^"))
if CMP == "terragiocatore":
    SETS += [("«Una volta a partita»", "#f2a600", os.path.join(SIM, "variante_terra_partita"), "^"),
             ("«Una volta per giocatore»", "#00b894", os.path.join(SIM, "variante_terra_giocatore"), "D")]
CAC = CMP in ("caccia1", "caccia2")
if CAC:
    SETS = [("Regole attuali", "#257de0", SIM, "o"), ("Caccia 1 («ruota e poi un altro»)", "#f47230", os.path.join(SIM, "variante_caccia1"), "s")]
    if CMP == "caccia2":
        SETS.append(("Caccia 2 («due rotazioni»)", "#00b894", os.path.join(SIM, "variante_caccia2"), "D"))
OUT = {"caccia1": "variante_caccia1", "caccia2": "variante_caccia2", "terramagie": "variante_terra_magie", "terrapartita": "variante_terra_partita", "terragiocatore": "variante_terra_giocatore"}.get(CMP, "variante_terra")
FIG = os.path.join(BASE, "reports", OUT, "figures"); os.makedirs(FIG, exist_ok=True)
TXT, TXT2, GRID = "#191919", "#666666", "#e5e5e5"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 9.5, "axes.edgecolor": "#bbbbbb", "axes.labelcolor": TXT, "xtick.color": TXT2,
                     "ytick.color": TXT2, "axes.grid": True, "grid.color": GRID, "grid.linewidth": 0.8, "axes.spines.top": False,
                     "axes.spines.right": False, "axes.titlesize": 10.5, "axes.titleweight": "bold", "axes.titlecolor": TXT, "figure.dpi": 150})
LAB0 = {"rand": "Casuale", "greedy": "Greedy", "tact": "Tattico (AB3)", "mcts1000": "MCTS 1000", "mcts5000": "MCTS 5000",
       "ab4": "Alpha-beta 4", "ab6": "Alpha-beta 6", "ab8": "Alpha-beta 8"}
LAB = {k: v for k, v in LAB0.items() if not (CAC and k == "ab8")}  # AB8 non gioca con la Caccia (troppo lento)
ORDER = list(LAB)


def panels(rows, get, title, xlabel, fname, xlim):
    fig, axs = plt.subplots(1, 3, figsize=(10.5, {2: 0.42, 3: 0.56, 4: 0.7}[len(SETS)] * len(rows) + 1.9), sharey=True)
    offs = {2: (-0.17, 0.17), 3: (-0.25, 0, 0.25), 4: (-0.3, -0.1, 0.1, 0.3)}[len(SETS)]
    for ax, n in zip(axs, (4, 5, 6)):
        for off, src, (lab, col, _, mk) in zip(offs, range(len(SETS)), SETS):
            for i, r in enumerate(rows):
                v = get(src, n, r)
                if v is None:
                    continue
                p, lo, hi = v
                ax.hlines(i + off, lo * 100, hi * 100, color=col, lw=2)
                ax.plot(p * 100, i + off, mk, color=col, ms=5.5 if mk != "D" else 4.8, mec="white", mew=1.2, label=lab if i == 0 else None)
        ax.axvline(50, color=TXT2, lw=1, ls="--")
        ax.set_title(f"{n} teste"); ax.set_xlim(*xlim); ax.grid(axis="y", visible=False)
        ax.set_yticks(range(len(rows))); ax.set_yticklabels([r[1] for r in rows]); ax.invert_yaxis()
    axs[1].set_xlabel(xlabel)
    h, l = axs[0].get_legend_handles_labels()
    fig.legend(h, l, loc="upper center", ncol=min(len(SETS), 2 if len(SETS) == 4 else 3), frameon=False, bbox_to_anchor=(0.5, 1.04 if len(SETS) == 4 else 1.0))
    fig.suptitle(title, y=1.11 if len(SETS) == 4 else 1.07, fontweight="bold", fontsize=11, color=TXT)
    fig.tight_layout(); fig.savefig(os.path.join(FIG, fname), bbox_inches="tight"); plt.close(fig)


# 1. Lune 2 e 3 vinte da chi le inizia (cioè da chi ha perso la precedente)
S = [pd.read_csv(os.path.join(d, "selfplay_summary.csv")) for _, _, d, _ in SETS]


def g1(src, n, r):
    d = S[src]; d = d[(d.set == "tre_lune") & (d.n == n) & (d.agent == r[0])]
    if not len(d):
        return None
    x = d.iloc[0]; return x.later_luna_starter_rate, x.later_luna_ci_lo, x.later_luna_ci_hi


panels([(a, LAB[a]) for a in ORDER], g1, "Rimonte: chi ha perso una Luna e inizia la successiva, quanto spesso la vince?",
       "% Lune 2–3 vinte da chi le inizia (IC 95%)", "confronto_rimonte.png", (10, 75 if CAC else 70))

# 2. Restricted play tra agenti
RB = "ab4" if CAC else "ab6"
RS = [pd.read_csv(os.path.join(os.path.join(SIM, "riferimento_ab4") if (CAC and i == 0) else d, "restricted_summary.csv")) for i, (_, _, d, _) in enumerate(SETS)]
RR = [(f"{RB}-nofly", "senza Volo"), (f"{RB}-nosleep", "senza Sonno"), (f"{RB}-norage", "senza Rabbia")] + ([(f"{RB}-nohunt", "senza Caccia")] if CAC else []) + \
     [(f"{RB}-nomagic", "senza Magie" if CAC else "senza Sonno né Rabbia"), (f"{RB}-onlyrot", "solo rotazioni"), (f"{RB}-step2", "rotazioni ≤ 2 scatti"),
      (f"{RB}-step1", "rotazioni di 1 scatto")]


def g2(src, n, r):
    d = RS[src]; d = d[(d.n == n) & (d.A == r[0])]
    if not len(d):
        return None
    x = d.iloc[0]; return x.A_score, x.ci_lo, x.ci_hi


panels(RR, g2, f"Restricted play: {RB.upper()} con una restrizione contro {RB.upper()} completo", "% vittorie del giocatore ristretto (IC 95%)",
       "confronto_restricted.png", (-2, 70))
print("figure di confronto scritte")
