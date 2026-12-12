"""Statistiche e grafici della valutazione. Legge simulations/raw/**, technical/results/**; scrive simulations/*.csv,
simulations/risultati.json e reports/figures/*.png. Uso: python3 analizza.py <cartella valutazione>"""
import csv, glob, json, math, os, random, sys, re
from collections import Counter, defaultdict

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = sys.argv[1]
SIM = os.path.join(ROOT, "simulations")
FIG = os.path.join(ROOT, "reports", "figures")
RES = os.path.join(ROOT, "technical", "results")
os.makedirs(FIG, exist_ok=True)
Z = 1.959964
out = {}


def wilson(k, n):
    if n == 0:
        return (float("nan"),) * 3
    p = k / n
    d = 1 + Z * Z / n
    c = (p + Z * Z / (2 * n)) / d
    h = Z * math.sqrt(p * (1 - p) / n + Z * Z / (4 * n * n)) / d
    return p, c - h, c + h


def binom_p(k, n, p0=0.5):
    """test binomiale bilaterale esatto"""
    from scipy.stats import binomtest
    return binomtest(k, n, p0).pvalue


def read(f):
    with open(f) as h:
        return list(csv.DictReader(h))


def load(pattern):
    return {os.path.basename(f)[:-4]: read(f) for f in sorted(glob.glob(os.path.join(SIM, "raw", pattern)))}


# ---------------- vantaggio di chi inizia (self-play) ----------------
rows = []
for sub in ["selfplay", "scintilla", "perfetto"]:
    for name, r in load(sub + "/*.csv").items():
        if not r:
            continue
        if sub == "perfetto" and not name.endswith("_self") and "perf_vs_perf" not in name:
            continue
        n = len(r)
        k = sum(x["vincitore"] == "0" for x in r)
        p, lo, hi = wilson(k, n)
        mosse = sum(int(x["mosse"]) for x in r) / n
        rows.append(dict(insieme=sub, nome=name, teste=r[0]["n"], formato="Tre Lune" if r[0]["target"] == "2" else "Scintilla", agente=r[0]["A"],
                         partite=n, vittorie_primo=k, quota_primo=round(p, 4), ic95_basso=round(lo, 4), ic95_alto=round(hi, 4),
                         p_binomiale=round(binom_p(k, n), 5) , mosse_medie=round(mosse, 1),
                         magie_medie=round(sum(int(x["magie_A"]) + int(x["magie_B"]) for x in r) / n, 2),
                         voli_medi=round(sum(int(x["voli"]) for x in r) / n, 2), balzi_medi=round(sum(int(x["balzi"]) for x in r) / n, 2),
                         lune_medie=round(sum(int(x["lune"]) for x in r) / n, 2),
                         risvegli=sum(int(x["risvegli"]) for x in r), blocchi=sum(int(x["blocchi"]) for x in r), salti=sum(int(x["salti"]) for x in r)))
with open(os.path.join(SIM, "vantaggio_primo.csv"), "w") as h:
    w = csv.DictWriter(h, fieldnames=list(rows[0].keys()))
    w.writeheader()
    w.writerows(rows)
out["vantaggio_primo"] = rows

# ---------------- scala degli agenti e Bradley-Terry ----------------
def pair_rows(n):
    res = []
    for sub in ["ladder", "depth", "perfetto"]:
        for name, r in load(sub + "/*.csv").items():
            if not r or r[0]["n"] != str(n) or r[0]["A"] == r[0]["B"]:
                continue
            a, b = r[0]["A"], r[0]["B"]
            k = sum(x["agente_vincitore"] == a for x in r)
            res.append((a, b, k, len(r) - k, r))
    for name, r in load("selfplay/*.csv").items():
        if r and r[0]["n"] == str(n):
            pass
    return res


ladder = []
bt_all = {}
for n in [4, 5, 6]:
    pr = pair_rows(n)
    for a, b, ka, kb, r in pr:
        p, lo, hi = wilson(ka, ka + kb)
        sa = sum(float(x["secondi_A"]) for x in r) / sum(int(x["mosse"]) for x in r) * 2
        sb = sum(float(x["secondi_B"]) for x in r) / sum(int(x["mosse"]) for x in r) * 2
        ladder.append(dict(teste=n, A=a, B=b, partite=ka + kb, vittorie_A=ka, quota_A=round(p, 4), ic95_basso=round(lo, 4), ic95_alto=round(hi, 4),
                           secondi_per_mossa_A=round(sa, 5), secondi_per_mossa_B=round(sb, 5),
                           nodi_per_partita_A=round(sum(int(x["nodi_A"]) for x in r) / len(r)), nodi_per_partita_B=round(sum(int(x["nodi_B"]) for x in r) / len(r))))
    # Bradley-Terry (MM di Hunter 2004) con bootstrap sulle partite
    def bt(pairs):
        ags = sorted({a for a, b, *_ in pairs} | {b for a, b, *_ in pairs})
        g = {a: 1.0 for a in ags}
        for _ in range(500):
            ng = {}
            for i in ags:
                wins = sum(ka for a, b, ka, kb in pairs if a == i) + sum(kb for a, b, ka, kb in pairs if b == i)
                den = sum((ka + kb) / (g[a] + g[b]) for a, b, ka, kb in pairs if i in (a, b))
                ng[i] = max(wins, 0.5) / den if den else g[i]
            s = math.exp(sum(math.log(v) for v in ng.values()) / len(ng))
            g = {k: v / s for k, v in ng.items()}
        return g
    pairs = [(a, b, ka, kb) for a, b, ka, kb, r in pr]
    if not pairs:
        continue
    g = bt(pairs)
    boots = defaultdict(list)
    rng = random.Random(n)
    for _ in range(200):
        bp = []
        for a, b, ka, kb in pairs:
            N = ka + kb
            kk = sum(rng.random() < ka / N for _ in range(N))
            bp.append((a, b, kk, N - kk))
        gb = bt(bp)
        for k, v in gb.items():
            boots[k].append(400 * math.log10(v))
    ref = "tact" if "tact" in g else sorted(g)[0]
    tab = []
    for k, v in sorted(g.items(), key=lambda t: -t[1]):
        e = 400 * math.log10(v / g[ref])
        bs = sorted(x - 400 * math.log10(g[ref]) for x in boots[k])
        tab.append(dict(teste=n, agente=k, elo_rel_tattico=round(e), ic95_basso=round(bs[5]), ic95_alto=round(bs[194])))
    bt_all[n] = tab
with open(os.path.join(SIM, "scala_agenti.csv"), "w") as h:
    w = csv.DictWriter(h, fieldnames=list(ladder[0].keys()))
    w.writeheader()
    w.writerows(ladder)
with open(os.path.join(SIM, "bradley_terry.csv"), "w") as h:
    w = csv.DictWriter(h, fieldnames=["teste", "agente", "elo_rel_tattico", "ic95_basso", "ic95_alto"])
    w.writeheader()
    for n, t in bt_all.items():
        w.writerows(t)
out["scala"] = ladder
out["bradley_terry"] = bt_all

# ---------------- profondità ----------------
fig, ax = plt.subplots(figsize=(7, 4))
for n, col in zip([4, 5, 6], ["#2a6f97", "#e07a5f", "#3d405b"]):
    pts = []
    for x in ladder:
        m1, m2 = re.match(r"ab(\d+)$", x["A"]), re.match(r"ab(\d+)$", x["B"])
        if x["teste"] == n and m1 and m2 and int(m1.group(1)) == int(m2.group(1)) + 1:
            pts.append((int(m2.group(1)), x["quota_A"], x["ic95_basso"], x["ic95_alto"]))
    pts.sort()
    if pts:
        ax.errorbar([p[0] + (n - 5) * 0.08 for p in pts], [p[1] for p in pts], yerr=[[p[1] - p[2] for p in pts], [p[3] - p[1] for p in pts]], marker="o", color=col, label=f"{n} teste", capsize=3)
ax.axhline(0.5, color="#999", lw=0.8, ls="--")
ax.set_xlabel("profondità d (mezze mosse) dell'agente più debole")
ax.set_ylabel("quota di vittorie di ab(d+1) contro ab(d)")
ax.set_title("Un passo di ricerca in più: quanto vale?")
ax.legend(frameon=False)
fig.tight_layout()
fig.savefig(os.path.join(FIG, "profondita.png"), dpi=160)

# ---------------- grafico vantaggio di chi inizia ----------------
fig, ax = plt.subplots(figsize=(8, 4.2))
order = ["rand", "greedy", "tact", "ab2", "ab4", "ab6"]
for i, n in enumerate([4, 5, 6]):
    xs, ys, lo, hi = [], [], [], []
    for j, a in enumerate(order):
        m = [r for r in rows if r["insieme"] == "selfplay" and r["teste"] == str(n) and r["agente"] == a]
        if m:
            xs.append(j + (i - 1) * 0.22); ys.append(m[0]["quota_primo"]); lo.append(m[0]["quota_primo"] - m[0]["ic95_basso"]); hi.append(m[0]["ic95_alto"] - m[0]["quota_primo"])
    ax.errorbar(xs, ys, yerr=[lo, hi], fmt="o", capsize=3, label=f"{n} teste")
pe = [r for r in rows if "perf_vs_perf" in r["nome"]]
xt = order + (["perfetto"] if pe else [])
if pe:
    ax.plot([len(order)], [pe[0]["quota_primo"]], "k*", ms=12, label="perfetto (4 teste)")
ax.set_xticks(range(len(xt)))
ax.set_xticklabels(xt)
ax.axhline(0.5, color="#999", lw=0.8, ls="--")
ax.set_ylim(0.3, 1.05)
ax.set_ylabel("partite vinte da chi inizia")
ax.set_title("Tre Lune: chi inizia, a parità di agente")
ax.legend(frameon=False, fontsize=8)
fig.tight_layout()
fig.savefig(os.path.join(FIG, "vantaggio_primo.png"), dpi=160)

# ---------------- entropia delle aperture ----------------
ent = []
for f in sorted(glob.glob(os.path.join(SIM, "games", "selfplay_*.txt"))):
    firsts, pairs = Counter(), Counter()
    for line in open(f):
        mv = line.split(" : ")[1].split()
        firsts[mv[0]] += 1
        pairs[" ".join(mv[:2])] += 1
    def H(c):
        t = sum(c.values())
        return -sum(v / t * math.log2(v / t) for v in c.values())
    nn = int(re.search(r"_n(\d)_", f).group(1))
    ent.append(dict(archivio=os.path.basename(f), teste=nn, partite=sum(firsts.values()), prime_mosse_diverse=len(firsts), entropia_prima_bit=round(H(firsts), 3),
                    entropia_max_bit=round(math.log2(5 * nn), 3), coppie_diverse=len(pairs), entropia_coppie_bit=round(H(pairs), 3),
                    prima_piu_frequente=firsts.most_common(1)[0][0], quota_piu_frequente=round(firsts.most_common(1)[0][1] / sum(firsts.values()), 3)))
if ent:
    with open(os.path.join(SIM, "entropia_aperture.csv"), "w") as h:
        w = csv.DictWriter(h, fieldnames=list(ent[0].keys()))
        w.writeheader()
        w.writerows(ent)
out["entropia"] = ent

# ---------------- restricted play ----------------
rp = os.path.join(RES, "restricted_n4.csv")
if os.path.exists(rp):
    lines = [l.strip().split(",") for l in open(rp)]
    rr = [l for l in lines if l[0] == "RESTR" and l[1] != "restrizione"]
    out["restricted"] = [dict(restrizione=l[1], chi=l[2], posizioni=int(l[3]), vinte_senza=int(l[4]), vinte_con=int(l[5]), perse=int(l[6]), guadagnate=int(l[7])) for l in rr]
    out["restricted_info"] = [l for l in lines if l[0] != "RESTR"]
    fig, ax = plt.subplots(figsize=(8, 4.5))
    names = [d["restrizione"] for d in out["restricted"] if d["chi"] == "chi muove"]
    mover = [(d["vinte_senza"] - d["vinte_con"]) / d["posizioni"] for d in out["restricted"] if d["chi"] == "chi muove"]
    opp = [(d["vinte_con"] - d["vinte_senza"]) / d["posizioni"] for d in out["restricted"] if d["chi"] == "avversario"]
    y = range(len(names))
    ax.barh([i + 0.2 for i in y], mover, height=0.4, label="la restrizione è di chi muove: posizioni vinte perse", color="#e07a5f")
    ax.barh([i - 0.2 for i in y], opp, height=0.4, label="la restrizione è dell'avversario: posizioni guadagnate", color="#2a6f97")
    ax.set_yticks(list(y))
    ax.set_yticklabels(names, fontsize=8)
    ax.set_xlabel("quota delle posizioni campionate il cui valore esatto cambia")
    ax.set_title("Restricted play esatto (4 teste, Scintilla)")
    ax.legend(frameon=False, fontsize=7, loc="lower right")
    fig.tight_layout()
    fig.savefig(os.path.join(FIG, "restricted_play.png"), dpi=160)

# ---------------- errori (oracolo) ----------------
ep = os.path.join(RES, "errori_n4.csv")
if os.path.exists(ep):
    out["errori"] = read(ep)

# ---------------- distribuzione delle scelte ----------------
fig, axs = plt.subplots(1, 3, figsize=(11, 3.4), sharey=True)
for ax, n in zip(axs, [4, 5, 6]):
    f = os.path.join(RES, f"branching_n{n}.csv")
    if not os.path.exists(f):
        continue
    r = read(f)
    for ph, col in [("apertura", "#e07a5f"), ("dopo", "#2a6f97")]:
        h = {int(x["chiave"]): int(x["valore"]) for x in r if x["tipo"] == "hist" and x["fase"] == ph}
        t = sum(h.values())
        ks = sorted(h)
        ax.bar(ks, [h[k] / t for k in ks], alpha=0.6, color=col, label=ph)
    ax.set_title(f"{n} teste")
    ax.set_xlabel("mosse legali")
axs[0].set_ylabel("frazione delle decisioni")
axs[0].legend(frameon=False)
fig.tight_layout()
fig.savefig(os.path.join(FIG, "scelte.png"), dpi=160)

with open(os.path.join(SIM, "risultati.json"), "w") as h:
    json.dump(out, h, ensure_ascii=False, indent=1)
print("ok")
