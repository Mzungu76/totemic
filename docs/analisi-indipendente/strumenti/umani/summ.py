import re,sys
for f in sys.argv[1:]:
    t=open(f).read(); print("=====",f)
    for l in t.splitlines():
        if l.startswith('  SCHEMI') or l.startswith('  EVAL'): print(l[:200])
        m=re.match(r"(?:GIRO|TG\d) (\w+) vs (\w+): vince \w+ ([\d.]+)%, chi inizia ([\d.]+)%, mezzi turni ([\d.]+), varieta' \(prime 8 mosse diverse\) (\d+)% \| ribaltoni/partita: apertura ([\d.]+) medio ([\d.]+) finale ([\d.]+) \| fase decisiva: apertura (\d+)% medio (\d+)% finale (\d+)% \| rimonte: dal medio (\d+)% dal finale (\d+)% .*sconfitta a sorpresa (\d+)% \| dopo l'ultimo ribaltone ([\d.]+) mezzi turni \(in volata <=2: (\d+)%, decisa presto >=8: (\d+)%\) \| ribaltoni visibili \(<=3\) (\d+)% profondi \(>=8\) (\d+)% \| effetti/giro ([\d.]+) di cui finale ([\d.]+), finale con effetti (\d+)%, effetti di chi sta perdendo ([\d.]+), ribaltone subito dopo un effetto di chi perdeva ([\d.]+)/giro, vince chi ha usato effetti da sotto (\d+)%",l)
        if m:
            g=m.groups(); tg=l.split()[0]; tk=re.search(r"gettoni a inizio giro \w+ ([\d.]+) \w+ ([\d.]+), effetti usati \w+ ([\d.]+) \w+ ([\d.]+)",l)
            if tk: print(f"   {tg} gettoni inizio {tk.group(1)}/{tk.group(2)} effetti usati {tk.group(3)}/{tk.group(4)}")
            print(f"{tg} "+f"{g[0][:3]}-{g[1][:3]} A{g[2]:>5} start{g[3]:>5} pl{g[4]:>5} | flip ap{g[6]} me{g[7]} fi{g[8]} | dec ap{g[9]} me{g[10]} fi{g[11]} | rim me{g[12]} fi{g[13]} | sorpr{g[14]} | dopo{g[15]} volata{g[16]} presto{g[17]} | vis{g[18]} prof{g[19]} | fx{g[20]} fin{g[21]} finfx{g[22]} loserfx{g[23]} twist{g[24]} salva{g[25]}")
        m=re.match(r"LIVELLO (\w+):(.*)",l)
        if m:
            print("LV",m.group(1))
            for ph in re.findall(r"\| (\w+): decisioni (\d+), con posta in gioco (\d+)%, percepite (\d+)%, posta percepita (\d+)%, errori da posizione vinta ([\d.]+)% \(sulle decisioni con posta ([\d.]+)%\), effetti ([\d.]+)%, errori profondi \(>=8\) (\d+)% visibili \(<=3\) (\d+)%",m.group(2)):
                print("   %-8s dec %6s posta %3s%% percepita %3s%% err %5s%% fx %5s%% profondi %3s%% visibili %3s%%"%(ph[0],ph[1],ph[2],ph[4],ph[5],ph[7],ph[8],ph[9]))
        if l.startswith('TREGIRI'): print(l)
