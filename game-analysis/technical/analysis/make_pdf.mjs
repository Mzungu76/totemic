// Markdown -> HTML (pandoc) -> PDF (Chromium via Playwright). Uso: node make_pdf.mjs input.md output.pdf
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { chromium } from 'playwright';

const [, , inp, out] = process.argv;
const css = `
@page { size: A4; margin: 18mm 16mm 18mm 16mm; }
html, body { max-width: none !important; margin: 0 !important; padding: 0 !important; }
body { font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; font-size: 10pt; line-height: 1.45; color: #191919; }
h1 { font-size: 20pt; margin: 0 0 6pt; } h2 { font-size: 14pt; margin-top: 18pt; border-bottom: 1px solid #ccc; padding-bottom: 3pt; page-break-after: avoid; }
h3 { font-size: 11.5pt; margin-top: 12pt; page-break-after: avoid; } h4 { font-size: 10.5pt; }
table { border-collapse: collapse; width: 100%; margin: 6pt 0 10pt; font-size: 8.6pt; page-break-inside: auto; }
th, td { border: 1px solid #d0d0d0; padding: 3pt 5pt; vertical-align: top; overflow-wrap: break-word; hyphens: auto; } td code, th code { overflow-wrap: anywhere; } th { background: #f2f4f7; text-align: left; }
tr { page-break-inside: avoid; }
code { font-size: 8.6pt; background: #f4f4f4; padding: 0 2pt; } pre { background: #f6f6f6; padding: 6pt; font-size: 8pt; white-space: pre-wrap; }
img { max-width: 100%; display: block; margin: 6pt auto; page-break-inside: avoid; }
blockquote { border-left: 3px solid #257de0; margin: 8pt 0; padding: 2pt 10pt; color: #333; background: #f7faff; }
.cover { page-break-after: always; text-align: left; padding-top: 60mm; }
.cover h1 { font-size: 24pt; } .cover p { font-size: 11pt; }
hr { border: 0; border-top: 1px solid #ddd; }
`;
const html = execFileSync('pandoc', [inp, '-f', 'gfm+tex_math_dollars', '-t', 'html5', '--standalone', '--metadata', 'title=Valutazione indipendente di MAKOKA', '--metadata', 'lang=it', '--mathml'], { encoding: 'utf8' })
  .replace('</head>', `<style>${css}</style></head>`)
  .replace(/<header id="title-block-header">[\s\S]*?<\/header>/, '');
const tmp = resolve(dirname(out), '_tmp_report.html');
writeFileSync(tmp, html);
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('file://' + tmp);
await page.waitForTimeout(300);
await page.pdf({ path: out, format: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: '<div style="font-size:7pt;color:#888;width:100%;text-align:center">Valutazione indipendente di MAKOKA · pagina <span class="pageNumber"></span> di <span class="totalPages"></span></div>',
  margin: { top: '16mm', bottom: '16mm', left: '15mm', right: '15mm' } });
await browser.close();
console.log('PDF scritto:', out, readFileSync(out).length, 'byte');
