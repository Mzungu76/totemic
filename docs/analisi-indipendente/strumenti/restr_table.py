import re,sys
lab={(0,0,0):'base (tutte le regole)',(0,0,1):'A senza Sonno',(0,0,2):'A senza Rabbia',(0,0,4):'A senza Paura',(0,0,7):'A senza effetti',
(0,0,8):'B senza Sonno',(0,0,16):'B senza Rabbia',(0,0,32):'B senza Paura',(0,0,56):'B senza effetti',(0,0,63):'nessun effetto (solo rotazioni)',
(0,0,9):'nessuno ha il Sonno',(0,0,18):'nessuno ha la Rabbia',(0,0,36):'nessuno ha la Paura',(2,0,0):'A: solo rotazioni di 1 scatto',(0,2,0):'B: solo rotazioni di 1 scatto',
(8,0,0):'A: solo rotazioni massime',(0,8,0):'B: solo rotazioni massime',(4,0,0):'A: niente effetti in apertura',(0,4,0):'B: niente effetti in apertura',
(16,0,0):'A: effetti solo in apertura',(0,16,0):'B: effetti solo in apertura',(1,0,0):'A può passare (timer)',(0,1,0):'B può passare (timer)'}
res={}
for l in open(sys.argv[1]):
    m=re.search(r'n=(\d) target=(\d) mode=wl rA=(\d+) rB=(\d+) inv=(\d+) winnerStarts=(\d) -> chi inizia (\w+), mezzi turni \d+, stati (\d+), ([\d.]+)s',l)
    if not m: continue
    n,t,ra,rb,inv,ws,w,st,sec=m.groups()
    k=(int(ra),int(rb),int(inv)) if ws=='0' else 'ws'
    res[(k,int(n),int(t))]=(w=='VINCE',int(st),float(sec))
cols=[(4,1),(5,1),(6,1),(4,2),(5,2),(6,2)]
print('| Configurazione (A = chi inizia il 1º giro) | '+' | '.join(f"{'Scintilla' if t==1 else 'Tre Lune'} {n} teste" for n,t in cols)+' |')
print('|---'*(len(cols)+1)+'|')
keys=list(lab.keys())+['ws']
for k in keys:
    row=[]
    for c in cols:
        r=res.get((k,)+c)
        row.append('—' if r is None else ('**A**' if r[0] else 'B'))
    if all(x=='—' for x in row): continue
    print(f"| {lab.get(k,'il giro dopo lo inizia chi ha vinto') if k!='ws' else 'il giro dopo lo inizia chi ha VINTO'} | "+' | '.join(row)+' |')
