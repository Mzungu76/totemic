# Assembla il rapporto finale da reports/parte*.md e comparison/confronto.md -> reports/rapporto.md
import re, pathlib
R = pathlib.Path(__file__).resolve().parents[2] / 'reports'
C = pathlib.Path(__file__).resolve().parents[2] / 'comparison' / 'confronto.md'
def rd(n): return (R / n).read_text()
conf = C.read_text()
# il confronto diventa la sezione 15: titoli abbassati di un livello, rimossa la sezione 4 (va nei §§ 16-17)
conf = conf.split('## 4. Posizionamento')[0]
conf = re.sub(r'^# Confronto con i giochi esistenti\n', '## 15. Confronto con giochi similari\n', conf, flags=re.M)
conf = re.sub(r'^## (\d)\. ', lambda m: '### 15.' + m.group(1) + ' ', conf, flags=re.M)
conf = re.sub(r'^### (?!15\.)', '#### ', conf, flags=re.M)
conf = conf.replace('`sources/fonti.md`', '§ 22')
order = ['parte1.md', 'parte_sintesi.md', 'parte2.md', 'parte3.md', 'parte4.md', 'parte4a_prof.md', 'parte4b_var.md', 'parte_umani.md',
         'parte4c_strat.md', 'parte6a.md', 'CONF', 'parte6b.md', 'parte5.md', 'parte6c.md', 'parte7.md', 'parte8.md']
out = []
for o in order:
    if o == 'CONF': out.append(conf)
    elif (R / o).exists(): out.append(rd(o))
    else: out.append(f'\n> [manca {o}]\n')
txt = '\n\n'.join(out)
txt = txt.replace('{{VERDETTO_ESPERTO}}', (R / 'verdetto_esperto.md').read_text().strip())
for fr in sorted((R / 'frammenti').glob('*.md')):
    txt = txt.replace('{{' + fr.stem + '}}', fr.read_text().strip())
left = re.findall(r'\{\{[A-Z0-9_]+\}\}', txt)
(R / 'rapporto.md').write_text(txt)
print('scritto', R / 'rapporto.md', len(txt.split()), 'parole; segnaposto rimasti:', left)
