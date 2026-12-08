"""Assembla reports/rapporto.md dalle parti e dalle tabelle generate, poi produce reports/rapporto.html e reports/rapporto.pdf
(pandoc → HTML con MathML → Chromium/Playwright → PDF)."""
import glob, os, re, subprocess
import pandas as pd

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
REP = os.path.join(BASE, "reports"); PARTI = os.path.join(REP, "parti"); RAW = os.path.join(BASE, "simulations", "raw")


def part(name):
    return open(os.path.join(PARTI, name)).read()


p3 = part("p3.md"); i = p3.index("# 21. Bibliografia")
p5 = part("p5.md"); j = p5.index("# Appendice A")
doc = "\n\n".join([part("p1.md"), part("p2a.md"), part("p2b.md"), p3[:i], part("p4.md"), p5[:j], p3[i:], p5[j:]])

n_games = sum(len(pd.read_csv(f)) for f in glob.glob(os.path.join(RAW, "*", "n*_t*.csv")))
doc = doc.replace("{{N_PARTITE}}", f"{n_games:,}".replace(",", "."))


def tab(m):
    f = os.path.join(PARTI, m.group(1) + ".md")
    return open(f).read() if os.path.exists(f) else "*(tabella non disponibile)*\n"


doc = re.sub(r"\{\{(tab_[a-z_]+)\}\}", tab, doc)
open(os.path.join(REP, "rapporto.md"), "w").write(doc)

css = os.path.join(REP, "stile.css")
html = os.path.join(REP, "rapporto.html")
subprocess.run(["pandoc", os.path.join(REP, "rapporto.md"), "-f", "markdown+tex_math_dollars+pipe_tables", "-t", "html5", "--standalone",
                "--mathml", "--toc", "--toc-depth=2", "-V", "lang=it", "--metadata", "toc-title=Indice", "--css", "stile.css",
                "-o", html], check=True, cwd=REP)
js = r"""
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + process.argv[2], { waitUntil: 'load' });
  await p.pdf({ path: process.argv[3], format: 'A4', printBackground: true, margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' },
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#666">MAKOKA — valutazione indipendente, 8/12/2026 — pagina <span class="pageNumber"></span> di <span class="totalPages"></span></div>' });
  await b.close();
})();
"""
jsf = os.path.join(REP, ".pdf.cjs"); open(jsf, "w").write(js)
subprocess.run(["node", jsf, html, os.path.join(REP, "rapporto.pdf")], check=True)
os.remove(jsf)
print("rapporto scritto:", n_games, "partite simulate")
