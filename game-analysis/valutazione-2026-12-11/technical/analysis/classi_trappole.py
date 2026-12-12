import csv, itertools, sys
def feats(t):
    n=len(t); f={}
    for i,v in enumerate(t): f[f'testa{i}={v}']=1
    f['multinsieme='+''.join(map(str,sorted(t)))]=1
    f[f'somma={sum(t)}']=1
    f['parità='+''.join('dp'[v%2] for v in t)]=1
    f[f'valori_diversi={len(set(t))}']=1
    f[f'max={max(t)}']=1; f[f'min={min(t)}']=1
    f[f'conta5={t.count(5)}']=1; f[f'conta1={t.count(1)}']=1
    d=[t[i+1]-t[i] for i in range(n-1)]
    if all(x>0 for x in d): f['crescente']=1
    if all(x<0 for x in d): f['decrescente']=1
    if t==t[::-1]: f['simmetrico']=1
    if all(t[i]==t[i%2] for i in range(n)): f['alternato']=1
    return f
def run(fn, minsize):
    rows=[(tuple(map(int,r['totem'].split('-'))), int(r['vince_chi_riparte'])) for r in csv.DictReader(open(fn))]
    base=sum(w for _,w in rows)/len(rows)
    cls={}
    for t,w in rows:
        fs=list(feats(t))
        for a in fs: cls.setdefault(a,[]).append(w)
        for a,b in itertools.combinations(sorted(fs),2): cls.setdefault(a+' & '+b,[]).append(w)
    ok=[(sum(v)/len(v),len(v),k) for k,v in cls.items() if len(v)>=minsize]
    ok.sort()
    print(f'{fn}: totem {len(rows)}, chi riparte vince {base:.3f}; classi con almeno {minsize} totem: {len(ok)}; le 3 peggiori per chi riparte:')
    for r,s,k in ok[:3]: print(f'   {r:.3f}  ({s} totem)  {k}')
for n,m in ((4,10),(5,20)):
    for suf in ('','_link0'): run(f'totem_n{n}{suf}.csv', m)
