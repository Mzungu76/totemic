"""Impagina reports/variante_terra/confronto.md (tabelle da reports/variante_terra/parti) in HTML e PDF, come build_report.py."""
import glob, os, re, subprocess
import pandas as pd

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
REP = os.path.join(BASE, "reports", "variante_terra"); PARTI = os.path.join(REP, "parti")
RAW = os.path.join(BASE, "simulations", "variante_terra", "raw")
src = open(os.path.join(REP, "confronto.md")).read()
n_games = sum(len(pd.read_csv(f)) for f in glob.glob(os.path.join(RAW, "*", "n*_t*.csv")))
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
    footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#666">MAKOKA — variante «animali di terra», 9/12/2026 — pagina <span class="pageNumber"></span> di <span class="totalPages"></span></div>' });
  await b.close();
})();
"""
jsf = os.path.join(REP, ".pdf.cjs"); open(jsf, "w").write(js)
subprocess.run(["node", jsf, html, os.path.join(REP, "confronto.pdf")], check=True)
os.remove(jsf)
print("confronto scritto:", n_games, "partite simulate")
