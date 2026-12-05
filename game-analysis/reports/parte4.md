### 8.4 Torneo tra agenti e classifiche (classe C)

**Disegno.** A ogni altezza i 10 agenti giocano un girone all'italiana di Tre Lune: 45 coppie × 200 partite = **9.000 partite per altezza**
(27.000 in tutto). Ogni seme si gioca due volte con i ruoli scambiati. Ogni partita è giudicata mossa per mossa dall'oracolo esatto. Dati:
`simulations/raw/ladder/` (una riga per partita) e `simulations/games/ladder/` (tutte le mosse).

**Tre modelli di classifica** calcolati sugli stessi dati (`analysis/analyze.py`):
- **Bradley–Terry**: algoritmo MM di Hunter (2004), con 0,5 vittorie fittizie per coppia per gestire l'agente imbattuto; IC 95% da 200
  repliche bootstrap delle partite;
- **Elo sequenziale**: K = 16, media su 50 ordini casuali delle partite;
- **Glicko-2**: Glickman 2012, τ = 0,5, partite divise in 30 periodi.

Tutte le scale sono ancorate a `rand` = 0. Come raccomandano Glickman e Jones per i confronti testa a testa, il modello di riferimento è il
Bradley–Terry (tutte le partite insieme, nessun effetto d'ordine). Elo e Glicko-2 servono da controllo.

{{LADDER_TABLE}}

![Classifica a 4 teste](figures/fig_classifica_n4.png)

![Classifica a 6 teste](figures/fig_classifica_n6.png)

**Lettura.**
- I tre metodi danno lo **stesso ordine** (scarti di poche decine di punti, dentro gli intervalli). La classifica è robusta.
- La scala è **ampia**: {{ELO_RANGE}} punti tra casuale e perfetto. Il gioco distingue bene i livelli di abilità degli agenti.
- `greedy` è appena sopra il casuale: chiudere collegamenti, cioè l'istinto ingenuo, è quasi sempre sbagliato in un gioco di parità.
- `ab4` e `ab6` sono vicini a 4 teste (la profondità oltre 4–5 mezzi turni conta poco, § 10) e restano **centinaia di punti sotto**
  il giocatore perfetto. Il loro tasso di errori decisivi è di 10–14 ogni 100 mosse.
- `eps0.05` (perfetto, ma il 5% delle mosse è casuale) fa 2–3 errori decisivi ogni 100 mosse e perde lo stesso contro `ab4` e `ab6`
  (35–43% di vittorie). Il motivo si vede nei dati di `eps0.05` contro `ab4` a 4 teste. Nelle partite vinte da `ab4` l'ultimo cambio di
  esito avviene in mediana **7 mezzi turni** prima della fine: `eps` sbaglia a caso anche nel finale, e `ab4`, che vede 4 mezzi turni avanti,
  non restituisce l'errore. Nelle partite vinte da `eps` l'ultimo cambio avviene in mediana **68 mezzi turni** prima della fine: `ab4`
  sbaglia presto, in apertura o nella gestione delle Magie, e da lì `eps` gioca perfetto. Il gioco ha quindi una fase iniziale strategica,
  dove sbaglia il calcolatore, e una finale tattica, dove sbaglia chi si distrae (C).
- **MCTS con simulazioni casuali** (`mcts2000`, esperimento a parte, `simulations/mcts_summary.csv`) vale quanto l'agente tattico: vince il 51%
  contro `tact` a 4 teste e il 44% a 6 teste, e perde il 92,5% delle partite contro la versione con simulazioni «informate»
  (`mctsh2000`), che sale a metà classifica. Le simulazioni casuali non distinguono le posizioni di parità, perché in un gioco di zugzwang la mossa giusta è spesso unica (§ 10).

### 8.5 I bot del gioco giudicati dall'oracolo

I quattro livelli del bot del gioco (Facile «Lepre Veloce», Medio «Fiume Calmo», Difficile «Falco Notturno», Maestro «Luna Grigia»)
sono stati fatti giocare tra loro **con il codice del repository**, importato in sola lettura (`technical/validation/repoBots.ts`), nella Tre
Lune con le regole attuali. Ogni mossa è stata poi giudicata dal solutore esatto (`engine/judge`). Le partite sono 2.520, in
`simulations/games/repobots/`, e il riassunto è in `simulations/repobots_summary.csv`.

Come funzionano i livelli (dal codice, `src/domain/interlock/sleep.ts`):
- **Facile**: chiude il totem se può, altrimenti gira a caso; usa il Sonno a caso nell'8% delle mosse.
- **Medio**: ricerca a 3 mezzi turni.
- **Difficile**: ricerca ad approfondimento progressivo, fino a 7 mezzi turni entro 350 ms.
- **Maestro**: ricerca ad approfondimento progressivo, fino a 19 mezzi turni entro 5 s, e nel 4% delle mosse gioca apposta la mossa del Difficile.
- **In apertura** ogni livello ragiona solo con probabilità 30% / 65% / 85% / 96%, altrimenti gira una testa a caso.

{{REPOBOTS_TABLE}}

**Lettura (C).**
- **La scala dei livelli esiste**: ogni livello batte il precedente. Medio vince il 100% delle partite contro Facile, Difficile l'85–96%
  contro Medio, Maestro il 70–95% contro Difficile. Lo scarto tra Maestro e Difficile, però, è significativo solo a 4 e 5 teste: a 6
  teste Difficile vince il 30% [15–52] delle partite contro il Maestro, un intervallo che comprende il 50%.
- **Posizione sulla scala degli agenti**, per tasso di errori decisivi nelle partite contro se stessi. È un confronto indiretto, perché i bot
  non hanno giocato contro gli agenti C++:
  - Facile (33–38 ogni 100 mosse) è nella fascia del casuale (30–35);
  - Medio (20–24) è al livello di `tact` e `ab2` (21–25);
  - Difficile (13–17) è poco meglio di `ab4` e `ab6` (15–24);
  - il Maestro fa 9–10 errori a 4 teste e **15 a 5 e 6 teste**, quasi quanto il Difficile, molto più dell'agente `eps0.05` (circa 2) e
    del giocatore perfetto (0).
- **Il Maestro non è un maestro.** Da 5 teste in su il livello più alto sbaglia una mossa decisiva ogni 6–7. È più vicino al Difficile
  che al giocatore perfetto, che contro di lui vincerebbe ogni partita iniziata. Resta un avversario impegnativo per chi impara, ma il nome
  promette un livello che a 5 e 6 teste il bot non raggiunge.
- **I bot sbagliano soprattutto in apertura**: il 48–75% dei loro errori decisivi, con le quote più alte per Difficile e Maestro (63–75%). È la fase in cui il
  bot ragiona solo con una certa probabilità e giudica il totem di fine apertura con una ricerca di 2–3 mezzi turni. Conferma il § 9.4:
  la lotta di parità dell'apertura non si vince con il calcolo a breve.
- **Il vantaggio di chi inizia compare già al livello Difficile**: tra due Difficile chi inizia vince il 57–61% delle 100 partite per
  altezza, con l'intervallo appena sopra il 50% a 5 e 6 teste. Tra Facili e Medi è al 44–51%. È lo stesso andamento degli agenti del § 9.1.
- **Il tempo conta.** Il Maestro ha impiegato in media 3 s a partita a 4 teste, 48 s a 5 e 60 s a 6 su una macchina cloud a 4 core.
  Su un telefono lento la sua ricerca, limitata dal tempo, si ferma prima, e il bot gioca più debole (B2 del § 4.4). Con 20 partite per
  coppia, le vittorie dei confronti con il Maestro hanno intervalli larghi. I tassi di errore, misurati su 950–1.250 mosse per coppia,
  sono più stabili.

## 9. Equilibrio competitivo

### 9.1 Vantaggio della prima mossa: teoria e pratica

**Teoria (A).** Con gioco perfetto vince chi inizia la prima Luna, a ogni altezza (§ 8.1). L'equilibrio teorico **non esiste**.

**Pratica (C).** Ogni agente gioca **contro se stesso**: 2.000 Tre Lune per agente e altezza (380–400 per MCTS), con chi inizia sorteggiato a
coppie. La differenza tra i ruoli è quindi solo strutturale: l'abilità è identica. Score = vittorie / partite (le patte non esistono).

![Vantaggio di chi inizia per livello di abilità](figures/fig_vantaggio_primo.png)

{{FPA_TABLE}}

**Il vantaggio di chi inizia cresce con l'abilità.** È il risultato pratico più importante sull'equilibrio:
- per gli agenti deboli e medi (casuale, greedy, tattico, alpha-beta 2–4, MCTS) la quota di chi inizia è statisticamente indistinguibile dal
  50% (p > 0,05), con un'eccezione marginale a 4 teste (`ab4`: 52,5%, p = 0,024);
- `ab6` a 4 teste vince il 57% quando inizia (p < 0,001);
- `eps0.05` vince il {{FPA_EPS}} quando inizia (p < 0,001 a ogni altezza);
- `perf` vince il 100%.

Questo distingue i due effetti chiesti dall'incarico. Ai livelli bassi il vantaggio strutturale esiste ma **è nascosto dagli errori**, che sono
così frequenti (10–20 per partita) da rendere irrilevante chi inizia. Ai livelli alti gli errori diminuiscono e il vantaggio emerge. Non
si può dichiarare equilibrato il gioco perché `rand` e `ab4` stanno al 50%. Quel 50% misura gli errori degli agenti, non l'equilibrio delle
regole.

Nel girone tra agenti diversi (§ 8.4) chi inizia vince il 50,6–50,9% delle 9.000 partite per altezza: la differenza di abilità domina.

**Numerosità.** Con 2.000 partite la semiampiezza dell'IC 95% è ≤ 2,2 punti. Uno scarto di 5 punti dal 50% (es. 55%) si rileva con
potenza 80% già con 783 partite. Gli scarti misurati per `eps0.05` (6–13 punti) e per `ab6` a 4 teste (7 punti) sono quindi solidi. Gli scarti
di 1–2 punti degli agenti deboli sono compatibili con zero e lo resterebbero anche con molte più partite: non sono un vantaggio
rilevante.

### 9.2 Il meccanismo «chi perde inizia»

La regola compensa davvero chi è indietro? Nei dati (classe C, `simulations/selfplay_summary.csv`):
- tra agenti forti ma imperfetti la **rimonta** (perdere la prima Luna e vincere la partita) avviene nel 15–44% delle partite. La partita
  non è decisa dalla prima Luna, e questo è un pregio per l'esperienza (D);
- con gioco perfetto non c'è rimonta (0%): chi inizia vince la prima Luna e poi la partita, spendendo poche Magie (0,55–0,72 in tutto nella
  prima Luna, contro 3,5–5,5 degli agenti alpha-beta).

### 9.3 Le Magie decidono anche in pratica

Nella seconda e nella terza Luna i due giocatori arrivano spesso con un numero diverso di Magie. Quando succede (C, agenti contro se stessi):

{{MAGIE_TABLE}}

Per gli agenti alpha-beta a 4–6 mezzi turni la regola teorica del § 8.2 («vince chi ha più Magie») si realizza nel 93–100% delle seconde Lune e
nell'86–91% delle terze (79–85% delle seconde per `tact`, che vede 2 mezzi turni). È anche un effetto
del loro modo di valutare (contano Lune e Magie), ma l'oracolo conferma che la regola è vera e non un artefatto. Per il giocatore casuale
non vale (≈ 50%), perché spreca le Magie. Per il giocatore perfetto la quota nella Luna 2 è più bassa: 71–73% a 4 e 6 teste, **0%** a 5 teste. Non è una contraddizione. Nella Luna 2
chi inizia è sotto di una Luna, e per la tabella della partita intera (§ 8.2) gli servono quasi sempre almeno **due** Magie in più: una sola non
basta. A 5 teste il vincitore della prima Luna, che ha speso una Magia, vince anche la seconda contro un avversario con una Magia in più, e la
partita finisce 2-0 (le Tre Lune di `perf` a 5 teste non arrivano mai alla terza). Nella Luna 3, che decide la partita, vince sempre chi
ha più Magie (100% a 4 e 6 teste). Il messaggio per l'autore: **già a un livello intermedio una partita si legge contando le Magie**.

### 9.4 L'apertura: chi la chiude perde, ma solo per chi lo sa

Il calcolo esatto dice che chi chiude l'apertura perde la Luna nell'83–86% dei totem di fine apertura (A). Nelle partite, però, chi chiude
l'apertura perde la prima Luna:
- circa nel 50% dei casi per tutti gli agenti di ricerca e per il casuale;
- nel 49–71% dei casi per `eps0.05`;
- nel 50–100% dei casi per `perf` (100% a 4 teste, 50% a 5 teste, 68% a 6 teste).

A 5 teste, con le Magie in gioco, il giocatore perfetto vince la Luna anche quando chiude l'apertura nella metà dei casi: le Magie
rimettono in discussione la parità dell'apertura.

La lotta di parità dell'apertura esiste solo per chi la conosce. Gli agenti alpha-beta fino a 6 mezzi turni non la vedono (§ 10). È una
buona notizia per la profondità del gioco: la parità non si risolve con il calcolo a breve, e si può imparare. Per l'equilibrio è una cattiva
notizia: chi la impara vince quando inizia.

### 9.5 Altezza, modalità e varianti di regola

**Altezza e modalità.** La tabella del § 9.1 conferma in pratica i valori teorici. Nella Scintilla a 5 teste, l'unica combinazione vinta dal
secondo (A), l'agente quasi perfetto vince da primo solo il 32,8% delle partite. Nelle altre combinazioni vince da primo il 56–70%. Il
vantaggio pratico segue quindi il valore teorico appena gli errori diminuiscono: le tabelle esatte del § 8 non sono una curiosità
matematica, descrivono ciò che succede tra giocatori forti.

**Varianti di regola (C).** Stesse varianti dell'analisi esatta (§ 12), giocate da agenti imperfetti a 6 teste: `ab4` contro se stesso
(vantaggio di chi inizia) e `ab6` contro `ab3` (quanto la variante premia il giocatore più forte). 400 partite per variante e coppia
(`simulations/rules_summary.csv`).

{{RULES_TABLE}}

{{RULES_COMMENT}}
