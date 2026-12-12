"""Impagina reports/<insieme>/confronto.md (tabelle da reports/<insieme>/parti) in HTML e PDF, come build_report.py.
Insieme da MAKOKA_SET (predefinito variante_terra; variante_terra_magie per la via intermedia)."""
import glob, os, re, subprocess
import pandas as pd

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SET = os.environ.get("MAKOKA_SET", "variante_terra")
NOME = {"variante_terra": "variante «animali di terra», 9/12/2026", "variante_terra_magie": "via intermedia «terra con Magie», 9/12/2026",
        "variante_terra_partita": "variante «una volta a partita», 9/12/2026",
        "variante_terra_giocatore": "variante «una volta per giocatore», 9/12/2026",
        "confronto_magie": "confronto attuali, Balzo, 2 Magie e senza Magie, 12/12/2026",
        "variante_caccia1": "Magia Caccia 1 «ruota e poi un altro», 11/12/2026", "variante_caccia2": "Magia Caccia 2 «due rotazioni», 11/12/2026"}[SET]
REP = os.path.join(BASE, "reports", SET); PARTI = os.path.join(REP, "parti")
RAW = os.path.join(BASE, "simulations", SET, "raw")
RAWS = [os.path.join(BASE, "simulations", d, "raw") if d else os.path.join(BASE, "simulations", "raw") for d in ("", "variante_balzosalto", "variante_balzosalto_magie2", "variante_balzosenzamagie")] if SET == "confronto_magie" else [RAW]
src = open(os.path.join(REP, "confronto.md")).read()
n_games = sum(len(pd.read_csv(f)) for r in RAWS for f in glob.glob(os.path.join(r, "*", "n*_t*.csv")))
doc = src.replace("{{N_PARTITE}}", f"{n_games:,}".replace(",", "."))
doc = re.sub(r"\{\{(tab_[a-z_]+)\}\}", lambda m: open(os.path.join(PARTI, m.group(1) + ".md")).read(), doc)
md = os.path.join(REP, "confronto_completo.md"); open(md, "w").write(doc)
html = os.path.join(REP, "confronto.html")
subprocess.run(["pandoc", md, "-f", "markdown+tex_math_dollars+pipe_tables", "-t", "html5", "--standalone", "--mathml", "--toc", "--toc-depth=1",
                "-V", "lang=it", "--metadata", "toc-title=Indice", "--css", "../stile.css", "-o", html], check=True, cwd=REP)
js = r"""
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + process.argv[2], { waitUntil: 'load' });
  await p.pdf({ path: process.argv[3], format: 'A4', printBackground: true, margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' },
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#666">MAKOKA — ' + process.argv[4] + ' — pagina <span class="pageNumber"></span> di <span class="totalPages"></span></div>' });
  await b.close();
})();
"""
jsf = os.path.join(REP, ".pdf.cjs"); open(jsf, "w").write(js)
subprocess.run(["node", jsf, html, os.path.join(REP, "confronto.pdf"), NOME], check=True)
os.remove(jsf)
print("confronto scritto:", n_games, "partite simulate")
