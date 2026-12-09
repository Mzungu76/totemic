"""Esperimento «regole superflue»: Tre Lune con e senza la ricarica sull'1-1, stessi agenti, semi e numeri di partite.
Confronto appaiato (le prime due Lune sono identiche; cambia solo la terza). Uscita: simulations/regole_superflue/senza_ricarica/confronto.csv."""
import os
import pandas as pd

B = os.path.join(os.path.dirname(__file__), "..", "..", "simulations")
rows = []
for n in [4, 5, 6]:
    for a in ["rand", "greedy", "tact", "ab4", "ab6", "ab8"] + (["eps20", "eps5", "perf"] if n == 4 else []):
        r = {"teste": n, "agente": a}
        for lab, d in [("con", os.path.join(B, "raw", "selfplay")), ("senza", os.path.join(B, "regole_superflue", "senza_ricarica", "raw", "selfplay"))]:
            x = pd.read_csv(os.path.join(d, f"n{n}_t2_{a}_vs_{a}.csv"), dtype={"lunas": str})
            L = x.lunas.astype(str); win0 = x.starter_won == 1
            lost1 = L.str[0] == "1"
            r["partite"] = len(x)
            r[f"rimonte_{lab}"] = 100 * ((lost1 & win0) | (~lost1 & ~win0)).mean()
            r[f"terza_luna_{lab}"] = 100 * (L.str.len() == 3).mean()
            t = L[L.str.len() == 3]
            # terza Luna: la inizia chi ha perso la seconda; la vince chi l'inizia?
            r[f"terza_vinta_da_chi_inizia_{lab}"] = 100 * (t.str[2] != t.str[1]).mean() if len(t) else float("nan")
            r[f"vince_chi_inizia_{lab}"] = 100 * win0.mean()
            r[f"diversa_{lab}"] = L
        r["partite_diverse"] = int((r.pop("diversa_con") != r.pop("diversa_senza")).sum())
        rows.append(r)
d = pd.DataFrame(rows).round(1)
d.to_csv(os.path.join(B, "regole_superflue", "senza_ricarica", "confronto.csv"), index=False)
print(d.to_string())

# Test appaiato sulle rimonte, per altezza: solo partite distinte (id pari), agenti imperfetti.
from scipy.stats import binomtest
out = []
for n in [4, 5, 6]:
    b = c = tot = cb_con = cb_sen = 0
    for a in ["rand", "greedy", "tact", "ab4", "ab6", "ab8"] + (["eps20", "eps5"] if n == 4 else []):
        X = {}
        for lab, d in [("con", os.path.join(B, "raw", "selfplay")), ("senza", os.path.join(B, "regole_superflue", "senza_ricarica", "raw", "selfplay"))]:
            x = pd.read_csv(os.path.join(d, f"n{n}_t2_{a}_vs_{a}.csv"), dtype={"lunas": str}).sort_values("game")
            x = x[x.game % 2 == 0]
            L = x.lunas; w = x.starter_won == 1; l1 = L.str[0] == "1"
            X[lab] = ((l1 & w) | (~l1 & ~w)).values
        b += int((X["con"] & ~X["senza"]).sum()); c += int((~X["con"] & X["senza"]).sum()); tot += len(X["con"])
        cb_con += int(X["con"].sum()); cb_sen += int(X["senza"].sum())
    out.append(dict(teste=n, partite_distinte=tot, rimonte_con=round(100 * cb_con / tot, 1), rimonte_senza=round(100 * cb_sen / tot, 1),
                    solo_con=b, solo_senza=c, p=round(binomtest(b, b + c).pvalue, 3)))
o = pd.DataFrame(out)
o.to_csv(os.path.join(B, "regole_superflue", "senza_ricarica", "rimonte_test.csv"), index=False)
print(o.to_string())
