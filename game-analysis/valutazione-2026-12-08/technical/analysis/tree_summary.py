"""Riassunto della complessità dell'albero di gioco (stima di Allis) misurata da technical/engine/tree sulle partite archiviate.
Ingresso: simulations/albero_di_gioco_partite.csv (una riga per partita). Uscita: simulations/albero_di_gioco_riassunto.csv.
Nel self-play le partite gemelle (id dispari) sono identiche a quelle pari e vengono scartate."""
import os
import numpy as np
import pandas as pd

SIM = os.path.join(os.path.dirname(__file__), "..", "..", "simulations", os.environ.get("MAKOKA_SET", ""))
d = pd.read_csv(os.path.join(SIM, "albero_di_gioco_partite.csv"))
d = d[d.game % 2 == 0].copy()
d["modalita"] = np.where(d.target == 2, "tre_lune", "scintilla")
lp = d.assign(l=d.log10_per_luna.astype(str).str.split(";")).explode("l")
lp["l"] = lp.l.astype(float)
k = ["modalita", "n", "agentA"]
r = d.groupby(k).agg(partite=("game", "size"), lune_per_partita=("lunas", "mean"), mezzi_turni=("plies", "mean"),
                     mosse_legali_medie=("branching_mean", "mean"), log10_partita_media=("log10_match", "mean"),
                     log10_partita_mediana=("log10_match", "median"), log10_partita_p90=("log10_match", lambda x: x.quantile(0.9)))
r["log10_luna_media"] = lp.groupby(k).l.mean()
r["log10_luna_mediana"] = lp.groupby(k).l.median()
r.rename_axis(index={"agentA": "agente"}).reset_index().round(2).to_csv(os.path.join(SIM, "albero_di_gioco_riassunto.csv"), index=False)
print("scritto albero_di_gioco_riassunto.csv")
