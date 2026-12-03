import re,sys
def load(f):
    t=open(f).read(); R={}
    cur=None
    for l in t.splitlines():
        m=re.match(r"TREGIRI (\w+) vs (\w+): vince \w+ ([\d.]+)% \| 2-0 (\d+)%, vince la partita chi perde il 1o giro (\d+)%, chi inizia il 1o giro vince la partita ([\d.]+)% \| giro 3 \(in (\d+)% delle partite\): gettoni a inizio giro \w+ ([\d.]+) \w+ ([\d.]+), gettoni diversi (\d+)%, chi ne ha di piu' vince il giro (\d+)%",l)
        if m: cur=(m[1][:3]+'-'+m[2][:3]); R[cur]={'M':m.groups()[2:]}; continue
        m=re.match(r"TG(\d) \w+ vs \w+: vince \w+ ([\d.]+)%, chi inizia ([\d.]+)%, mezzi turni ([\d.]+).*ribaltoni/partita: apertura ([\d.]+) medio ([\d.]+) finale ([\d.]+) \| fase decisiva: apertura (\d+)% medio (\d+)% finale (\d+)% \| rimonte: dal medio (\d+)% dal finale (\d+)%.*dopo l'ultimo ribaltone ([\d.]+) mezzi turni \(in volata <=2: (\d+)%, decisa presto >=8: (\d+)%\).*effetti/giro ([\d.]+) di cui finale ([\d.]+), finale con effetti (\d+)%.*vince chi ha usato effetti da sotto (\d+)% \| gettoni a inizio giro \w+ ([\d.]+) \w+ ([\d.]+), effetti usati \w+ ([\d.]+) \w+ ([\d.]+)",l)
        if m and cur: R[cur]['G'+m[1]]=m.groups()[1:]
        m=re.match(r"LIVELLO (\w+):(.*)",l)
        if m:
            R['LV_'+m[1]]=re.findall(r"\| (\w+): decisioni (\d+), con posta in gioco (\d+)%, percepite (\d+)%, posta percepita (\d+)%, errori da posizione vinta ([\d.]+)%.*?effetti ([\d.]+)%",m[2])
    return R
for f in sys.argv[1:]:
    R=load(f); print("=====",f)
    for k,v in R.items():
        if k.startswith('LV_'):
            print(k, ' | '.join(f"{p[0]} posta{p[2]} perc{p[4]} err{p[5]} fx{p[6]}" for p in v)); continue
        M=v['M']; print(f"{k}: vince A {M[0]} | 2-0 {M[1]} rimonta {M[2]} start1 {M[3]} | g3 in {M[4]}% tok {M[5]}/{M[6]} diversi {M[7]} piu'->vince {M[8]}")
        for g in ('G1','G2','G3'):
            if g in v:
                x=v[g]; print(f"   {g}: A{x[0]:>5} start{x[1]:>5} pl{x[2]:>5} flip me{x[4]} fi{x[5]} dec ap{x[6]} me{x[7]} fi{x[8]} | rimfin{x[10]} dopo{x[11]} presto{x[13]} | fx{x[14]} fin{x[15]} finconfx{x[16]} salva{x[17]} | tok {x[18]}/{x[19]} usati {x[20]}/{x[21]}")
