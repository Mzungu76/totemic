# Statistiche comportamentali dalle partite registrate: entropia delle aperture, firme d'uso degli effetti, durata.
import sys, math, collections, re
def H(c):
    t=sum(c.values()); return -sum(v/t*math.log2(v/t) for v in c.values() if v)
for f in sys.argv[1:]:
    first=collections.Counter(); sig=collections.Counter(); fxlap=collections.Counter(); rotsize=collections.Counter(); games=0; plies=[]
    fxphase=collections.Counter(); winsig=collections.Counter()
    for line in open(f):
        head,_,body=line.partition(' : ')
        toks=body.split(); games+=1
        lap=1; s=[]; np=0; fm=None
        for t in toks:
            if t=='|': continue
            if t in('A','B'): lap+=1; continue
            who,ph,ty=t[0],t[1],t[2]; np+=1
            if fm is None: fm=t[2:]
            if ty=='R': rotsize[t.split('.')[1]]+=1
            elif ty in 'ZGF':
                s.append(f"{who}{lap}{ph}{ty}"); fxlap[lap]+=1; fxphase[ph]+=1
        first[fm]+=1; sig[' '.join(s)]+=1; plies.append(np)
    print(f"== {f}: partite {games}, mezzi turni medi {sum(plies)/games:.1f} (min {min(plies)}, max {max(plies)})")
    print(f"  prima mossa: {len(first)} distinte, entropia {H(first):.2f} bit; più frequenti {first.most_common(4)}")
    print(f"  firme d'uso degli effetti (chi, giro, fase, effetto): {len(sig)} distinte su {games}, entropia {H(sig):.2f} bit; più frequenti {sig.most_common(3)}")
    print(f"  effetti per giro {dict(sorted(fxlap.items()))}; per fase {dict(fxphase)} ; ampiezza rotazioni {dict(sorted(rotsize.items()))}")
