import re,sys,math,collections
lines=open(sys.argv[1]).read().split('\n')
res={}; names=[]; start=collections.defaultdict(lambda:[0,0]); err=collections.defaultdict(lambda:[0,0,0.0,0]); gl=[]
cur=None
for l in lines:
    m=re.match(r'(\S+) vs (\S+) n=\d t=\d .*: A (\d+)/(\d+) = .*chi inizia vince ([\d.]+).*mezzi turni medi ([\d.]+)',l)
    if m:
        a,b,w,g,q,pl=m.groups(); w=int(w); g=int(g)
        res[(a,b)]=(w,g); res[(b,a)]=(g-w,g)
        for x in(a,b):
            if x not in names: names.append(x)
        start['all'][0]+=round(float(q)*g); start['all'][1]+=g
        if a==b or True: pass
        gl.append((a,b,float(pl),float(q),g)); continue
    m=re.match(r'\s+oracolo (\S+): posizioni vinte (\d+), errori \(vinta->persa\) ([\d.]+)%, frazione media di mosse vincenti ([\d.]+)',l)
    if m:
        a,wp,e,fr=m.groups(); wp=int(wp)
        E=err[a]; E[0]+=wp; E[1]+=float(e)/100*wp; E[2]+=float(fr)*wp
order=sys.argv[2].split(',') if len(sys.argv)>2 else names
order=[o for o in order if o in names]
print('| riga contro colonna | '+' | '.join(order)+' | punteggio medio |')
print('|---'*(len(order)+2)+'|')
for a in order:
    row=[]; tot=0; G=0
    for b in order:
        if a==b: row.append('—'); continue
        w,g=res[(a,b)]; row.append(f"{100*w/g:.0f}%"); tot+=w; G+=g
    print(f"| **{a}** | "+' | '.join(row)+f" | {100*tot/G:.1f}% |")
# Bradley-Terry (MM) -> scala Elo
s={a:1.0 for a in order}
for it in range(2000):
    for a in order:
        W=sum(res[(a,b)][0] for b in order if b!=a)+0.5
        den=sum(res[(a,b)][1]/(s[a]+s[b]) for b in order if b!=a)
        s[a]=W/den
    m=math.exp(sum(math.log(v) for v in s.values())/len(s)); s={k:v/m for k,v in s.items()}
base=s[order[0]]
print('\nElo (Bradley-Terry, Random = 0): '+', '.join(f"{a} {400*math.log10(s[a]/base):.0f}" for a in order))
print(f"\nchi inizia il primo giro vince (tutte le partite): {start['all'][0]}/{start['all'][1]} = {start['all'][0]/start['all'][1]:.3f}")
print('errori (posizione vinta -> mossa perdente), dall\'oracolo esatto:')
for a in order:
    E=err[a]
    if E[0]: print(f"  {a}: {E[1]/E[0]*100:.1f}% su {E[0]} posizioni vinte; frazione media di mosse vincenti disponibili {E[2]/E[0]:.3f}")
