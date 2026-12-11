# Laboratorio delle regole (pagina nascosta)

Una pagina per provare regolamenti nuovi **senza toccare l'app**: si scrivono più versioni, si giocano, si misurano e si confrontano.

## Come si entra
- Indirizzo: `…/#/lab` (nessun pulsante dell'app ci porta). La prima volta chiede un **codice**; il browser lo ricorda finché non si
  preme «Blocca». Nel codice dell'app c'è solo l'impronta SHA-256 del codice, non il codice. Non è una protezione forte (chi studia il
  codice può vedere le regole in prova): serve a non farci arrivare i giocatori per caso.
- Regolamenti e misure restano **in questo browser** (`localStorage`: `makoka.lab.rules.v1`, `makoka.lab.measures.v1`). Le partite del
  laboratorio non vanno sul server e non contano per classifica, bravura, punti o enigmi.
- Il codice del laboratorio si scarica solo quando si apre la pagina (non appesantisce l'app).

## Cosa c'è
- **Regolamenti**: le versioni già pronte (Ufficiale con Magie, Ufficiale nel laboratorio, Magie insieme, Ufficiale + sposta ovunque (anche con 2 per Luna), Base senza Magie, Sposta in su, Sposta in giù, Sposta in giù e dorme,
  Sposta ovunque e dorme, le due con le regole dell'aquila, e le due con al massimo 2 spostamenti per Luna) più quelle create da te (Duplica / Nuova versione). Le regole combinabili oggi: apertura sì/no; «Sposta» no, in
  su, in giù, ovunque; se lo spostamento può infilarsi tra due teste allineate; se la testa spostata dorme per la mossa dell'avversario (come il
  Sonno: non gira, fa da muro, non si allinea con nessuno; mentre dorme non si sposta niente; se l'avversario completa il totem la Luna è
  di chi l'ha addormentata; chi resta senza mosse salta il turno); aquila come le altre, «in cima per chiudere» (il totem si chiude solo con
  l'aquila in cima) o «non si sposta» (solo lei; le altre possono infilarsi sopra e farla scendere); limite di spostamenti a testa per Luna;
  «solo per incastrarsi» (la testa va solo dove si allinea: con la testa sotto, con quella sopra o, in fondo, con il Fuoco); freno sulla
  testa appena spostata (non cambia altezza, né spostandola né facendola scivolare: nella mossa dopo, al turno dopo di chi l'ha spostata, o
  per un giro); chi si sposta: tutte le teste o solo aquila e gufo (mai uno al posto dell'altro, ma possono scavalcarsi).
- **Gioca**: la versione scelta sul totem vero, contro un bot o in due. I bot sono quelli dell'app: Cucciolo (a caso), Esploratore
  (coglie le vittorie, non le regala), Stratega (3 mezze mosse), Sciamano (ricerca sempre più profonda, mezzo secondo a mossa), Maestro
  (gioco perfetto con la tavola esatta; la tavola si prepara a parte e finché non è pronta, o se le posizioni sono troppe, riflette un
  secondo e mezzo a mossa). I bot hanno un worker tutto loro, quindi rispondono subito anche mentre si misura o si genera. «Analisi»
  colora ogni mossa: verde vince, rosso perde, viola si può girare in tondo per sempre (e in quante mosse). «Annulla» torna indietro.
- **Misura**: analisi esatta (tutte le posizioni) e partite tra bot. **Confronta**: tabella con tutte le versioni misurate a quell'altezza.

## Le misure
- *Analisi esatta* (`src/lab/solver.ts`): il gioco è imparziale e piccolo, quindi si analizzano tutte le posizioni raggiungibili all'indietro
  dalla fine. Dà: posizioni possibili, mosse possibili a turno, chi vince col gioco perfetto, durata col gioco perfetto, prime mosse
  vincenti, posizioni «senza fine» (chi perde può spostare all'infinito), quante mosse mantengono la vittoria quando si è avanti, quote di
  posizioni con una sola mossa vincente. Sul telefono oltre 600.000 posizioni si rinuncia (es. 5 teste con le Magie): restano le partite tra
  bot. **Su un computer** (non telefono o tablet, almeno 8 GB se il browser lo dice) il limite sale a 6 milioni: l'ufficiale a 5 teste
  (3,2 milioni di posizioni) si analizza per intero in due o tre minuti. Il generatore resta ai limiti piccoli.
- *Partite tra bot* (`src/lab/stats.ts`): Medio contro Medio (durata, vantaggio di chi inizia, Lune senza fine dopo 200 mosse, quante mosse
  sono spostamenti) e tre **gradini di bravura** (Facile–Casuale, Medio–Facile, Perfetto–Medio): più sono alti, più conta giocare bene.
- Il regolamento **ufficiale** si misura solo con le partite tra bot (una Luna con 3 Magie; bot dell'app fino a Difficile).
- **Per confrontare con altri giochi** (le misure classiche di Allis 1994 e van den Herik 2002): posizioni possibili in potenze di 10,
  complessità dell'albero, fattore di ramificazione *b*, durata *d*, esito col gioco perfetto. Sotto la tabella c'è un riferimento (Tris,
  Forza 4, Dama, Othello, Scacchi, Go) con le versioni misurate accanto. Per essere confrontabile si misura **come per gli altri giochi**:
  *b* e *d* contati in partite intere tra buoni giocatori. Quindi 30 **incontri completi al meglio delle Tre Lune** (vince chi ne prende 2;
  la Luna dopo la inizia chi ha perso; al massimo 5 Lune) tra due bot **Sciamano** (ricerca a tempo, 20 ms a mossa), o Difficile per
  l'ufficiale dell'app (che ha le Magie per tutto l'incontro; nel laboratorio invece ogni Luna riparte con le Magie piene). Albero =
  b^d sull'incontro intero. Le posizioni vengono dall'analisi esatta; se sono troppe per l'app si usa il conto fatto a parte su un computer
  (`KNOWN_STATES` in `stats.ts`, segnato †). Le misure vecchie (una Luna, Medio–Medio) restano segnate con * finché non si rifanno.
  Le altre misure (tabella tra versioni) restano su una Luna, che basta per confrontare le regole tra loro.
- **Analisi esatta, in più**: quota di posizioni in cui la scelta conta (non tutte le mosse danno lo stesso esito), quota media di mosse
  «sicure» (che non peggiorano l'esito), profondità media e massima delle posizioni decise.
- **Partite tra bot, in più**: durata P10/mediana/P90, *cambi di fronte* (quante volte il vincitore teorico cambia in una partita: più
  sono, più la partita è combattuta), a che punto della partita l'esito si decide per sempre.
- **Bravura**: scala **Elo** (Casuale = 0, poi Facile, Medio, Perfetto, sommando i gradini: 400·log10(p/(1−p)), tagliato a ±800) e quante
  «classi» da 200 Elo separano il caso dal gioco perfetto (scacchi umani: ~15–20); per ogni bot, errori per mossa (mosse che peggiorano
  l'esito teorico) e quota di posizioni vincenti buttate.
- Le misure salvate prima di queste aggiunte non hanno i nuovi campi: rifarle con «Misura tutte».

## Genera (generatore di versioni)
Scheda «Genera» (`src/lab/explore.ts`, `src/features/lab/LabGen.tsx`): combina le opzioni del regolamento (apertura, Sposta e direzione,
rottura degli allineamenti, limite, sonno, aquila, Magie e come si giocano), prendendo solo i valori usati dalle versioni presenti oppure
tutti, e misura ogni combinazione con l'analisi esatta (con l'altezza scelta; 4 teste consigliate, con 5–6 molte sono troppo grandi). Le
opzioni che non contano si tolgono (senza Sposta non contano limite, sonno e aquila), così non ci sono doppioni. Le combinazioni rapide
vengono prima; si può fermare e riprendere (i risultati restano nel browser, `makoka.lab.gen.v1`).

Obiettivi, anche più di uno: più posizioni, albero più grande (mosse a turno ^ durata media col gioco perfetto, in potenze di 10), Lune
più lunghe col gioco perfetto, la scelta conta, più precisione (poche mosse sicure), più scelta a turno, partenza aperta (prime mosse
vincenti). Con più obiettivi conta il posto medio in classifica (0–100). Si possono escludere le versioni patte col gioco perfetto.
Cambiare obiettivi riordina subito, senza ricalcolare. «Salva come versione» la aggiunge ai regolamenti, pronta per «Misura» (bot ed Elo).

Tre modi: **Opzioni delle versioni** (tutte le combinazioni dei valori usati dai regolamenti presenti); **Tutte, a caso** (20 combinazioni
a caso alla volta tra tutte le opzioni, oltre 650.000 combinazioni, comprese quelle che nessun regolamento usa); **Migliora le prime**
(le combinazioni a un'opzione di distanza dalle prime 3 in classifica: ricerca locale guidata dagli obiettivi scelti).

Opzioni nuove del motore (anche nell'editor): apertura corta (`openMax`, scatti massimi per lasciare il Fuoco), rotazioni con scatti
massimi (`maxSteps`), giro esatto fino al primo allineamento (`turnExact`), giro nei due sensi (`bothWays`), il Fuoco per ultimo
(`fireLast`, la base si allinea al Fuoco solo completando il totem o se non c'è altra mossa), chi completa il totem perde (`misere`),
un solo tipo di Magia (`magicTypes`).

Altri strumenti di Genera:
- **Migliora queste**: si scelgono una o più versioni; a ogni giro si misurano tutte le versioni con una regola diversa (aggiunta, tolta
  o cambiata) e si passa alla migliore per gli obiettivi scelti, finché nessun cambio migliora (ricerca in salita). Il percorso si vede
  sotto il pulsante.
- **Meno regole**: obiettivo (quante regole si aggiungono al gioco base) e filtro **«Solo le più semplici»**: restano solo le versioni che
  nessun'altra batte con non più regole e numeri non peggiori negli obiettivi scelti (frontiera di Pareto). Con gli obiettivi posizioni,
  albero e la scelta conta dà le versioni più semplici che li mantengono.
- Valori in più per tutte le opzioni: 4 Magie a testa, apertura fino a 4 o 2 scatti.
- **Obiettivi Elo** (con «Misura anche l'Elo»: per ogni combinazione 10 partite per coppia di bot, molto più lento): *quanto si può
  migliorare* = Elo del Perfetto con il Casuale a 0; *quanto serve per vincere* = Elo tra il Medio e il Perfetto (con il Perfetto che
  vince sempre il gradino arriva al tetto di 800: a pari Elo conta quanto sbaglia il Medio, errori per mossa dalla tavola esatta). In
  classifica restano solo le versioni con l'Elo misurato.

## Motore
Se nessuno dei due ha mosse (può succedere con «aquila in cima per chiudere») la Luna è patta: totem bloccato. L'analisi esatta usa le
mosse del motore stesso (le regole stanno in un posto solo); è più lenta, quindi a 5 teste con l'aquila in cima può servire un minuto.

`src/lab/engine.ts` è separato da quello ufficiale (`src/domain/interlock/sleep.ts`). Senza «Sposta» è identico al gioco base ufficiale
senza Magie: lo controlla `src/lab/lab.test.ts` (stesse mosse e stessa fine in partite casuali, 1.966 posizioni a 4 teste).
Con le **Magie** (3 a testa, Sonno o Rabbia, una alla volta) è identico all'ufficiale (Scintilla, una Luna): stesse mosse e stessa fine in
partite casuali con molte Magie, compresi Rabbia che blocca e turno saltato; a 4 teste l'analisi esatta ritrova il risultato del rapporto
indipendente (vince chi inizia, 1 prima mossa vincente su 20). L'analisi esatta con le Magie arriva a 4 teste (5 teste supera le 600.000 posizioni).
Opzione `magicStack`: «una alla volta» (app) oppure «anche con Magie attive» (versione «Magie insieme»): una Magia per turno, anche mentre
ne agiscono altre, su una testa che in quella Luna non ne ha mai ricevuta una; le Magie non si annullano tra loro. La durata resta quella
dell'app (la mossa dell'avversario), quindi chi muove trova attiva al più la Magia dell'avversario. Il motore tiene comunque teste
addormentate e arrabbiate come maschere (più muri e più divieti insieme), pronto per durate più lunghe.

## Portare una regola nell'app ufficiale
Quando una versione convince:
1. si scrive la regola nel motore ufficiale (`sleep.ts`: mosse, applicazione, bot e solutore del Maestro), con i test;
2. si aggiornano interfaccia della partita, «Come si gioca», Impara, tutorial, enigmi (`puzzle.ts`) se servono;
3. online: nuova versione del protocollo (`src/online/protocol.ts`), le stanze salvate con le regole vecchie si chiudono;
4. documenti: `docs/versioni.md` (nuova sezione), `README.md`.
Il laboratorio resta com'è, con la versione promossa al posto di «Ufficiale» come riferimento.

## Prime misure (06/12/2026)
- **«Sposta» senza limite (in su o in giù)**: col gioco perfetto **nessuno vince**: chi sta perdendo sposta le teste e la Luna gira in tondo
  (posizioni senza fine: 77% a 4 teste, 88% a 5, 95% a 6). Senza un limite la regola non regge.
- **Con un limite (1–3 spostamenti a testa per Luna)** le Lune tornano a finire sempre; più spostamenti = più posizioni (×3 con 1, ×6 con
  2 a 4 teste), più mosse a turno e partite perfette più lunghe. «In giù» allunga le partite perfette più di «in su» (5 teste, 3
  spostamenti: 103 mosse contro 85).
- **«Sposta in giù e dorme»** (06/12/2026): il sonno **non basta** a fermare le Lune infinite (senza limite: posizioni senza fine 78% a
  4 teste, 88% a 5, 94% a 6). Con un limite le Lune finiscono sempre; rispetto a «in giù» senza sonno ci sono più posizioni (il sonno è
  un'informazione in più), meno mosse a turno, partite perfette un po' più corte (5 teste, 3 spostamenti: 97 mosse contro 103) e più
  mosse buone quando si è avanti (gioco più tollerante). A 6 teste con il limite le posizioni sono troppe per l'analisi esatta.
- **«Sposta ovunque e dorme»** (06/12/2026): stesso risultato senza limite (posizioni senza fine 89% a 4 teste, 95% a 5, 97% a 6). Con un
  limite le Lune finiscono; rispetto a «in giù e dorme» più posizioni, circa le stesse mosse a turno, gioco ancora più tollerante (quando
  sei avanti tengono la vittoria il 57–63% delle mosse a 5 teste) e il gradino Medio–Facile più basso (60–87%): spostando in tutte e due
  le direzioni il bot Facile si difende meglio. A 5 teste con 3 spostamenti la partita perfetta dura 101 mosse.
- **Aquila «in cima per chiudere»** (06/12/2026): con un limite di spostamenti il gioco **si blocca spesso**: se a spostamenti finiti
  l'aquila non è in cima, il totem non si può più chiudere. Col gioco perfetto nessuno vince (posizioni patte 75–81% con 2 spostamenti,
  4–5 teste) e tra i bot Medio il 37–57% delle Lune finisce bloccato. Il bot più forte vince molto meno (Medio–Facile 33–53%): conta più
  bloccare che giocare bene. Così com'è non funziona; servirebbe un modo per riportare sempre l'aquila in cima.
- **Aquila «non si sposta»** (06/12/2026): cambia poco. Con «in giù» l'aquila resta sempre in cima (nessuno può scendere sotto di lei
  passandole sopra): il gioco è «in giù» con una testa in meno da spostare (meno mosse a turno, partite perfette un po' più corte: 5 teste,
  2 spostamenti, 75 mosse contro 93). Con «ovunque» le posizioni crescono (si sa dov'è l'aquila) e il resto è quasi uguale.

## Esempio di misure nuove (5 teste, 30 partite)
| | Base senza Magie | In giù, 2 spostamenti |
|---|---|---|
| La scelta conta | 85% | 65% |
| Mosse sicure | 31% | 56% |
| Profondità media / massima | 26 / 64 | 27 / 96 |
| Cambi di fronte (Medio–Medio) | 8,4 | 9,8 |
| Scala Elo Casuale→Facile→Medio→Perfetto | 0 · 458 · 840 · 1638 | 0 · 585 · 792 · 1590 |
| Errori per mossa (Casuale / Facile / Medio) | 68% / 61% / 39% | 70% / 59% / 39% |

## Magie insieme (06/12/2026)
Regola: una Magia per turno, al posto della mossa, anche mentre ne agiscono altre, su una testa che in quella Luna non ne ha mai ricevuta
una; le Magie non si annullano tra loro; ognuna dura la mossa dell'avversario, come nell'app. Una prima prova con più Magie nella stessa
mossa è stata tolta (non era la regola voluta).

| 4 teste (analisi esatta, 40 partite) | Una alla volta (app) | Magie insieme |
|---|---|---|
| Posizioni | 211.811 | 211.970 |
| Col gioco perfetto | vince chi inizia, 77 mosse | vince chi inizia, 75 |
| Prime mosse vincenti | 1 su 20 | 4 su 20 |
| La scelta conta | 65% | 81% |
| Mosse sicure | 58% | 49% |
| Mosse a turno (Medio–Medio) | 9,5 | 9,7 |
| Vince chi inizia (Medio–Medio) | 60% | 47% |
| Elo Casuale→Facile→Medio→Perfetto | 0 · 636 · 804 · 1602 | 0 · 636 · 827 · 1625 |

A 5 teste (30 partite, senza analisi esatta) vince chi inizia nel 53% (app) e nel 50% (Magie insieme) delle partite Medio–Medio.
«Magie insieme» ha più posizioni in cui la scelta conta, meno mosse sicure (serve più precisione), chi inizia non è più favorito tra bot
uguali e la scala di bravura resta lunga.

## Ufficiale + sposta ovunque (06/12/2026)
Le Magie dell'app (3, una alla volta) più «Sposta ovunque» senza sonno. 4 teste, 40 partite:
- **Senza limite**: col gioco perfetto è patta (97% delle posizioni: chi sta perdendo sposta all'infinito), come le altre versioni con spostamenti
  illimitati. Tra bot Medio però nessuna patta: Lune di 39,5 mosse (il doppio dell'ufficiale), 13,6 mosse a turno, il 35% delle mosse è uno
  spostamento e le Magie scendono al 9%; vince chi inizia il 60%. Scala Elo 0 · 636 · 937 · 1735.
- **2 spostamenti per Luna**: oltre 600.000 posizioni, niente analisi esatta a 4 teste. Lune di 23,4 mosse, 12,5 mosse a turno, 13% spostamenti
  e 14% Magie; vince chi inizia il 60%.

## Spostamento senza contatori (06/12/2026)
Domanda: le Magie dell'app più lo spostamento in verticale, senza limite per Luna; che regola semplice evita le patte? 4 teste, 3 Magie
una alla volta, analisi esatta («patta» = col gioco perfetto chi sta perdendo fa durare la Luna per sempre; tra parentesi la quota di
posizioni patte).

Il freno: la testa appena spostata **non cambia altezza in nessun modo**, né spostandola né spostando un'altra testa che la farebbe
scivolare (quindi niente scambio immediato: per portare B sopra A, A dovrebbe scendere).

| Spostamento | Nessun freno | Ferma nella mossa dopo | Ferma per un giro | Solo per incastrarsi |
|---|---|---|---|---|
| In su | patta (81%) | patta (79%) | patta (80%) | **vince chi inizia (0%)** |
| In giù | patta (75%) | patta (72%) | patta (72%) | **vince chi inizia (0%)** |
| Ovunque | patta (97%) | patta (96%) | non misurata (troppo lunga) | **vince chi inizia (0%)** |

Anche «non rompe allineamenti» lascia la patta (74–96%), e così un freno più debole che blocca solo la testa stessa (lì lo scambio si fa
subito). Il freno a tempo si aggira **aspettando**: in Makoka c'è sempre una mossa d'attesa (girare di qualche scatto una testa in cima
che non si allinea), e dopo l'attesa la testa non è più ferma. L'analisi esatta trova giri di 4 mosse con «ferma per un giro»: sposto la
testa in 2 sopra quella in 3, tu giri quella in cima, io giro l'altra, tu giri di nuovo quella in cima, e il totem è come prima (con
le teste scambiate; dopo altre 4 mosse anche l'ordine degli animali torna uguale). Ogni regola che ferma una testa per un tempo fisso fa
lo stesso: rimanda il giro, non lo impedisce.

«Solo per incastrarsi» funziona senza contatori: la rotazione non apre mai collegamenti e uno spostamento per incastrarsi ne chiude almeno
uno, quindi i collegamenti chiusi crescono e la Luna finisce (le Magie ne riaprono, ma sono poche). Confronto con l'ufficiale (Elo con 60
partite per gradino; con ~ solo 20):

| Versione | Esito perfetto | Prime mosse vincenti | La scelta conta | Albero | Mosse a turno | Spostamenti (Medio–Medio) | Elo Casuale → Perfetto |
|---|---|---|---|---|---|---|---|
| Ufficiale | vince chi inizia in 77 | 1/20 | 65% | 10^22,1 | 8,5 | — | 1590 |
| Ufficiale + incastro (ovunque) | vince chi inizia in 73 | 2/20 | 68% | 10^22,5 | 9,3 | 3% | 1837 |
| Incastro in giù | vince chi inizia in 73 | 1/20 | 67% | 10^22,5 | 9,0 | 2% | 1667 |
| Incastro in su | vince chi inizia in 91 | 1/20 | 66% | 10^22,7 | 8,8 | 1% | ~1611 |
| Incastro ovunque + Magie insieme | vince chi inizia in 75 | 2/20 | 81% | 10^24,5 | 10,8 | 3% | 1393 |
| Sposta su e dorme (per confronto) | vince chi inizia in 89 | 4/20 | 48% | 10^30,9 | 9,5 | 10% | ~1787 |

Le posizioni restano 211.811 come l'ufficiale: nel modello le teste contano solo per il loro orientamento, quindi spostarle in verticale
non crea posizioni nuove, solo strade nuove tra le stesse. Per lo stesso motivo «Ufficiale + sposta ovunque» senza limite sembra avere un
albero enorme nella scheda Misure (10^41 contro 10^21): lì l'albero viene dalla durata delle partite tra bot Medio (37 mosse invece di 21),
che si allungano perché nessuno riesce a chiudere, non perché il gioco sia più ricco.

In breve: l'incastro toglie le patte e lascia il gioco com'era, un po' più aperto (2 prime mosse vincenti, la scelta conta un po' di più,
partite tra bot più equilibrate). Gli spostamenti sono rari (2–3% delle mosse): un colpo ogni tanto, non un'altra cosa da calcolare a ogni
turno. L'Elo in più (1837 contro 1590) sta quasi tutto nel primo gradino: chi gioca a caso perde di più contro chi sta appena attento.
Con Magie insieme la scelta conta di più (81%) ma la scala Elo si accorcia (1393). Versioni pronte: «Ufficiale + incastro» e, per provare
lo scambio infinito a mano, «Ufficiale + sposta in su · ferma un giro».

## Si spostano solo aquila e gufo (06/12/2026)
Idea: lo spostamento in verticale è il potere degli uccelli. Solo l'aquila e il gufo (se non allineati) si spostano, e nessuno dei due
può finire al posto dell'altro (niente scambio diretto; scavalcarsi sì). 4 teste (dal basso lupo, puma, gufo, aquila), 3 Magie una alla
volta, analisi esatta (oltre il limite dell'app: fatta fuori, fino a 8 milioni di posizioni) ed Elo con 60 partite per gradino.

| Versione | Posizioni | Esito perfetto | Prime mosse vincenti | La scelta conta | Albero | Elo Casuale → Perfetto | Spostamenti (Medio–Medio) | Chi inizia (Medio–Medio) |
|---|---|---|---|---|---|---|---|---|
| Ufficiale | 211.811 | vince chi inizia in 77 | 1/20 | 65% | 10^22,1 | 1590 | — | 57% |
| **Uccelli in giù** | 2.323.920 | vince chi inizia in 107 | 2/20 | 63% | 10^30,8 | 1574 | 7% | 60% |
| Uccelli in giù · non rompe | 2.323.787 | vince chi inizia in 109 | 4/20 | 64% | 10^29,3 | 1430 | 6% | 67% |
| Uccelli in giù · incastro | 1.852.836 | vince chi inizia in 77 | 3/20 | 68% | 10^20,4 | — | — | — |
| Uccelli ovunque | 2.535.331 | patta (85%) | — | 58% | — | — | — | — |
| Uccelli ovunque · incastro | 2.091.577 | vince chi muove per secondo in 78 | 0/20 | 68% | 10^20,6 | — | — | — |

- **In su** è identica all'ufficiale: gli uccelli partono in cima (gufo sotto l'aquila), il gufo non può salire al posto dell'aquila e
  l'aquila non può salire oltre, quindi nessuno si sposta mai.
- **In giù non ci sono patte, senza contatori**: ogni spostamento abbassa gli uccelli. Se uno scavalca l'altro, quello sale di un posto,
  ma chi scavalca scende di almeno due (non può fermarsi al posto dell'altro), quindi la somma delle altezze dei due uccelli scende
  sempre. Gli spostamenti finiscono da soli: al massimo 4 per Luna con 4 teste (2n − 4 con n teste).
- Le posizioni sono davvero di più (circa 11 volte): ora conta dove stanno gli uccelli, mentre nell'ufficiale l'ordine non cambia mai.
- **Ovunque** torna patta col gioco perfetto, già dalla partenza (85% delle posizioni), anche senza rompere allineamenti (77%) e anche con
  la testa appena spostata ferma nella mossa dopo (75–78%). Il giro tipico: un uccello libero fa la spola tra due posti, e in quelle
  posizioni allinearlo fa perdere chi lo allinea. In pratica però è rara: tra bot Medio 0 patte su 100 partite (Lune di 26 mosse; con
  «non rompe» 10 su 100). Per giocarla davvero servirebbe una regola di fine come negli scacchi (stessa posizione tre volte = patta).

Versioni pronte: «Ufficiale + uccelli in giù» e «Ufficiale + uccelli in giù · non rompe». Nel laboratorio l'analisi esatta a 4 teste di
queste versioni supera il limite di 600.000 posizioni (a 3 teste si fa).

## Confronto con gli altri giochi, fatto come per loro (06/12/2026)
Allis (1994) conta mosse a turno e durata in **partite intere tra buoni giocatori** (scacchi: 35 mosse, 80 mezze mosse → 10^123). Prima
il laboratorio usava una Luna sola tra bot Medio, quindi l'albero era sottostimato di molto. Ora: 30 incontri al meglio delle Tre Lune tra
due Sciamano (20 ms a mossa; Difficile per l'ufficiale dell'app). Gli incontri sono molto diversi tra loro (2 o 3 Lune, Lune corte o
lunghe: uno vale 10^60, un altro 10^110), quindi la media ha un margine, mostrato in tabella (±, due errori standard). Con i primi 10
incontri il margine era di circa ±10: per questo misure ripetute davano numeri diversi. Il tempo a mossa invece conta poco (10, 40 e
200 ms danno lo stesso albero entro il margine). Gli incontri si fermano dopo un minuto (versioni con tante Lune patte):
il margine allora è più largo. 5 teste, 30 incontri:

| Versione | Lune per incontro | Mezze mosse | Mosse a turno | Albero | Posizioni (una Luna) |
| --- | --- | --- | --- | --- | --- |
| Ufficiale (app, Magie per tutto l'incontro) | 2,6 | 56 | 10,9 | 10^58 ±6 | 3,2 milioni (10^6,5) |
| Ufficiale nel laboratorio (Magie piene a ogni Luna) | 2,4 | 75 | 10,5 | 10^76 ±7 | 3,2 milioni |
| Ufficiale + uccelli in giù | 2,4 | 80 | 11,2 | 10^84 ±7 | più di 16,8 milioni (> 10^7,2) |
| Base senza Magie | 2,5 | 53 | 9,3 | 10^51 ±5 | 12.426 |

Per «uccelli in giù» 90 incontri in più (3 blocchi da 10 a 10, 40 e 200 ms) hanno dato in media 10^87, con blocchi da 10^80 a 10^97.

Posizioni a 5 teste contate su un computer (analisi esatta, 2–16 minuti e fino a 1 GB a versione): l'ufficiale e quasi tutte le versioni
con le Magie stanno sui 3,2 milioni, «solo Sonno» 2,4 milioni, «aquila in cima» 1,3 milioni, «aquila ferma» 0,74 milioni. Con gli uccelli
si supera il limite delle mappe di JavaScript (2^24 voci), quindi solo «più di». «Sposta ovunque (2 per Luna)» e «sposta in su · ferma un giro» non sono finite in 20 minuti.
A 4 teste le versioni con gli uccelli hanno 2,3 milioni di posizioni, «sposta ovunque (2 per Luna)» 1,9 milioni, «ferma un giro» 1,0
milioni. Il telefono si ferma a 600.000, un PC (nel laboratorio) a 6 milioni.

Lettura: per l'albero l'incontro di Makoka a 5 teste (10^58–10^87) sta tra l'Othello (10^58) e gli scacchi (10^123). Per le posizioni di una
Luna (10^6,5–10^7,2) è piccolo, tra il Tris e il Forza 4: si può risolvere per intero, ma la partita è lunga e varia. Contando anche il
punteggio dell'incontro e le Magie già spese le posizioni crescono di poco (un fattore di qualche decina).

## Modalità «Volo» nell'app (06/12/2026)
«Ufficiale + uccelli in giù» si prova nell'app, in **Allenamento → Regole → Volo (in prova)**, contro gli spiriti o in due sullo stesso
telefono, a Tre Lune o Scintilla. Le regole sono quelle dell'app (Magie per tutto l'incontro, +1 allo spareggio) più il volo: dopo
l'apertura, al posto di una mossa, l'aquila o il gufo, se non allineati e se nessuna testa dorme, scendono dove vogliono (mai al posto
dell'altro uccello); le teste in mezzo salgono di un posto. Con la Rabbia il volo non può far trovare la testa arrabbiata allineata con
una testa (o il Fuoco) con cui prima non lo era. A ogni Luna il totem torna com'era. Non dà punti né Elo.
- Motore: `voloMoves`, mossa con `steps` −4 e `to` (`src/domain/interlock/sleep.ts`); `perm` dice chi sta dove.
- Bot: in apertura quello dell'app; dopo, il motore del laboratorio (`src/domain/interlock/voloBot.ts`). Come i bot dell'app, ogni livello
  «ragiona» con una certa probabilità (Facile 30%, Medio 65%, Difficile 93%, Maestro 97%) e altrimenti gioca d'istinto (prende la
  vittoria, non la regala subito). Ragionare = ricerca a tempo (150, 300, 600, 1200 ms) e, quando non trova né vittorie né sconfitte,
  un giudizio: lasciare all'avversario meno risposte sicure (come nel Nim) e tenere Magie e voli per quando servono. Prima il Medio
  sceglieva a caso tra le mosse che non perdono a 3 mezze mosse, quindi sembrava giocare senza un'idea.
  Misure (5 teste, Tre Lune, 16 incontri): Medio nuovo contro quello di prima 12–4; Medio–Facile 12–4, Difficile–Medio 13–3,
  Maestro–Difficile 9–7; Difficile nuovo contro quello di prima 9–7. Le mosse sono le stesse del laboratorio (test su 160 partite a caso
  con più di 100 voli: stesse mosse e stesse posizioni a ogni passo).
- In partita, quando apri il cerchio degli spiriti sull'aquila o sul gufo e può scendere, sopra la sua testa compare la sua icona; toccandola scegli dove.
- Il volo si vede: la testa esce dal totem e si posa nel posto scelto mentre le altre salgono (`src/rendering/scene/flight.ts`). L'aquila
  sale a destra e scende in picchiata (luce calda, scia di vento, piume d'oro, onda d'urto e scossone `EAGLE_SHAKE`); il gufo fa una planata
  a sinistra: al decollo scende il buio, gira la faccia verso chi guarda (se mostrava la schiena o un fianco) e nel buio si vedono
  quasi solo i suoi occhi accesi, le piume e la polvere di luna; posato, gli occhi si spengono, torna girato com'era e la luce
  ritorna piano. Anche l'aquila al decollo gira la faccia verso chi guarda; in volo
  tutti e due la tengono dritta in camera e pendono in avanti di circa 25° verso il posto d'arrivo, poi posati tornano girati com'erano.
  Mentre scegli il posto la testa non si muove: si illuminano l'uccello e il posto. Il bot aspetta la fine dell'effetto prima di muovere. Con animazioni ridotte o istantanee resta solo un bagliore.
- Prossimo passo: giocarla tra persone e misurare gli incontri veri (Lune, vantaggio di chi inizia, quanto si vola).

## Quanto pesano le Magie (07/12/2026)
Nuova versione nel laboratorio, **«Uccelli in giù (senza Magie)»**: il gioco base più il volo dell'aquila e del gufo verso il basso,
cioè il Volo dell'app senza le Magie. Confronto con la base e con le due versioni con le Magie. Posizioni dall'analisi esatta, albero
dagli incontri a Tre Lune tra Sciamani (come per gli altri giochi; ± = due errori standard), il resto dalle partite tra i bot del
laboratorio (Medio contro Medio, 40 partite; scala di bravura Casuale → Maestro, in Elo, con un gradino al massimo di 800).

| 5 teste | Posizioni | Albero (Tre Lune) | Mosse a turno | Luna Medio–Medio | Ribaltoni | Bravura (Elo) |
|---|---|---|---|---|---|---|
| Base | 12 426 | 10^53 ±3 (90 incontri) | 9,1 | 15 mosse | 8,4 | 1579 |
| Uccelli in giù (senza Magie) | 152 376 | 10^51 ±3 (90 incontri) | 10,0 | 17 mosse | 10,3 | 1581 |
| Ufficiale (Magie) | 3 210 178 | ~10^75 ±7 (74 e 76 in due serie da 30) | 10,5 | — | — | — |
| Ufficiale + uccelli in giù | più di 16,8 milioni | ~10^87 (90 incontri) | 11,3 | — | — | — |

| 4 teste | Posizioni | Albero (Tre Lune) | Luna Medio–Medio | Ribaltoni | Bravura (Elo) | Mosse che tengono la vittoria |
|---|---|---|---|---|---|---|
| Base | 1 966 | 10^43 ±3 (90 incontri) | 12 | 5,9 | 1314 | 19% |
| Uccelli in giù (senza Magie) | 14 916 | 10^40 ±2 (90 incontri) | 13 | 6,3 | 1207 | 19% |
| Ufficiale (Magie) | 211 811 | 10^59 ±5 (30 incontri) | 21 | 9,8 | 1602 | 47% |
| Ufficiale + uccelli in giù | 2 323 958 | 10^64 ±7 (30 incontri) | 25 | 11,6 | 1811 | 48% |

- **Le Magie sono quasi tutto il peso.** A 5 teste moltiplicano le posizioni per circa 260 (da 12 mila a 3,2 milioni) e allungano
  l'albero di circa 10^22; con gli uccelli, di più di 100 volte e di circa 10^36.
- **Gli uccelli senza Magie restano snelli.** Le posizioni crescono di 12 volte (152 mila: un computer le risolve in 6 secondi), ma
  l'albero resta quello della base (10^51 contro 10^53): ci sono più mosse a turno, ma le Lune finiscono un po' prima.
- **Le Magie rendono la partita più lunga e più mossa**: la Luna dura quasi il doppio, il risultato si ribalta più spesso e la scala
  di bravura è più larga. Senza Magie servono più precisione e meno pazienza: nelle posizioni vinte solo una mossa su cinque tiene la
  vittoria (con le Magie quasi una su due).
- Con il gioco perfetto vince sempre chi inizia la Luna, in tutte e quattro. Senza Magie le mosse d'apertura vincenti sono 2 su 25
  (uccelli) e 5 su 25 (base).

## Per la Scintilla: uccelli e meno Magie (07/12/2026)
Nuove versioni **«Uccelli in giù + 1 Magia»** e **«+ 2 Magie»** (a testa, per Luna). Misura su **una Luna sola**, come la Scintilla:
albero dalle Lune giocate tra Sciamani (90 Lune, 20 ms a mossa, chi inizia si alterna). La Scintilla ufficiale ha 3 Magie: è «Ufficiale nel
laboratorio».

| 5 teste, una Luna | Posizioni | Albero della Luna | Mosse a turno | Durata (mezze mosse) | Magie e voli a Luna |
|---|---|---|---|---|---|
| Base | 12 426 | 10^21 ±1 | 9,0 | 22 | — |
| Uccelli (senza Magie) | 152 376 | 10^20 ±1 | 10,0 | 20 | 1,0 voli |
| **Uccelli + 1 Magia** | **8 769 170** | **10^26 ±2** | 11,2 | 25 | 1,9 Magie, 1,4 voli |
| Uccelli + 2 Magie | più di 16,8 milioni | 10^31 ±2 | 11,5 | 29 | 3,6 Magie, 1,7 voli |
| Scintilla ufficiale (3 Magie) | 3 210 178 | 10^31 ±2 | 10,3 | 31 | 4,5 Magie |
| Ufficiale + uccelli (3 Magie) | più di 16,8 milioni | 10^35 ±2 | 11,4 | 33 | 4,6 Magie, 2,2 voli |

| 4 teste | Posizioni | Albero della Luna | Luna Medio–Medio | Ribaltoni | Deciso al | Bravura (Elo) | Mosse che tengono la vittoria | Prime mosse vincenti |
|---|---|---|---|---|---|---|---|---|
| Base | 1 966 | 10^17 | 12 | 5,9 | 63% | 1314 | 19% | 2 su 20 |
| Uccelli (senza Magie) | 14 916 | 10^16 | 13 | 6,3 | 67% | 1207 | 19% | 3 su 20 |
| **Uccelli + 1 Magia** | **565 497** | **10^19** | 18 | 8,4 | 72% | 1395 | 40% | 1 su 20 |
| Uccelli + 2 Magie | 1 742 551 | 10^24 | 23 | 7,8 | 57% | 1648 | 66% | 4 su 20 |
| Scintilla ufficiale (3 Magie) | 211 811 | 10^24 | 21 | 9,8 | 72% | 1602 | 47% | 1 su 20 |
| Ufficiale + uccelli (3 Magie) | 2 323 958 | 10^26 | 25 | 11,6 | 75% | 1811 | 48% | 3 su 20 |

- **Uccelli + 1 Magia sta a metà strada**: l'albero (10^26 a 5 teste) è a metà tra la base (10^21) e la Scintilla ufficiale (10^31), la
  Luna è più corta di un quinto (25 mezze mosse invece di 31), ma resta mossa (8,4 ribaltoni a 4 teste: più vicina alle Magie, 9,8, che
  alla base, 5,9) e perdona come le Magie (40% delle mosse tiene la vittoria, contro il 19% senza Magie).
- Con 2 Magie si torna all'albero della Scintilla ufficiale: il risparmio vero c'è solo con una Magia.
- Con il gioco perfetto vince chi inizia, con una sola prima mossa vincente su 20 (4 teste) o 25 (5 teste), come nell'ufficiale.

## Si vola anche nel Sonno? (07/12/2026)

Regola provata solo nel laboratorio (`shiftAsleep`): gli uccelli volano anche mentre una testa dorme; la testa che dorme non vola e, se un
uccello la scavalca, scivola con le altre (`slide`) o non cambia altezza (`still`). Confronto con «Ufficiale + uccelli in giù» (3 Magie) e
«Uccelli + 1 Magia».

| | Posizioni (4 teste) | Mosse a turno (esatto, 4 t.) | Prime vincenti | Luna sola 4 t. | Luna sola 5 t. | Tre Lune 5 t. |
|---|---|---|---|---|---|---|
| Ufficiale + uccelli (oggi) | 2 323 958 | 9,2 | 3/20 | 10^25,8 ±1,7 | 10^35,0 ±1,7 | 10^88,9 ±4,4 |
| … si vola nel Sonno | 2 323 958 | 9,7 | 3/20 | 10^25,6 ±1,8 | 10^34,4 ±1,6 | 10^87,0 ±4,4 |
| … si vola nel Sonno, chi dorme sta fermo | 2 323 958 | 9,5 | 3/20 | — | 10^34,8 ±1,6 | — |
| Uccelli + 1 Magia (oggi) | 565 497 | 9,3 | 1/20 | 10^19,4 ±1,4 | 10^25,9 ±1,6 | — |
| … si vola nel Sonno | 565 497 | 9,7 | 1/20 | 10^19,8 ±1,4 | 10^25,8 ±1,4 | — |

- **Le posizioni non cambiano**: la regola non crea posizioni nuove, solo nuove strade tra quelle che c'erano già.
- **L'albero non cambia** (le differenze stanno dentro il margine): il Sonno agisce in circa l'8% dei turni (4% con una Magia); lì un volo è
  possibile in un caso su tre e dà 2–4 mosse in più. In una Luna si vola nel Sonno 0,1–0,3 volte su 1,5–2,3 voli.
- Chi inizia vince ancora col gioco perfetto, con le stesse prime mosse vincenti; la partita perfetta resta lunga uguale (109 mezze mosse con
  3 Magie a 4 teste; 85 contro 83 con una Magia).

Adottata nell'app (07/12/2026): nel Volo gli uccelli volano anche nel Sonno (versione `slide`: l'uccello che dorme non vola, la testa che
dorme scavalcata sale con le altre e il volo la sveglia) e nella Rabbia (come già prima: il volo non può allineare la testa arrabbiata). Il bot
del Volo usa `magie-uccelli-sonno`.

## Dove sta il gufo? (08/12/2026)

Due prove sulle regole del Volo di oggi (`VOLO_RULES`), solo nel laboratorio. Script: `VARS=base,low,order,orderlow npx tsx
scripts/lab/owlLab.ts exact|match …`.

- **Gufo al posto del puma** (`owlLow`): il gufo parte terzo dall'alto, il puma sotto l'aquila. Aquila e gufo partono lontani.
- **Uccelli in fila** (`birdOrder`): il gufo vola in su o in giù ma resta sempre sotto l'aquila; l'aquila vola solo in giù e resta sempre
  sopra il gufo. L'aquila non sposta mai il gufo: quando scende si ferma sopra di lui.

Calcolo esatto (gioco perfetto):

| | Posizioni | Mosse a turno | Chi vince | Partita perfetta | Prime vincenti | Posizioni patte |
|---|---|---|---|---|---|---|
| 4 teste, 3 Magie — oggi | 2 323 958 | 9,7 | chi inizia | 109 | 3/20 | — |
| 4 teste, 3 Magie — gufo al posto del puma | 1 479 084 | 9,4 | chi inizia | 103 | 4/20 | — |
| 4 teste, 3 Magie — uccelli in fila | 1 267 963 | 9,8 | **patta** | — | 0/20 | **43%** |
| 4 teste, 0 Magie — oggi / gufo giù / in fila / in fila e gufo giù | 14 916 / 9 736 / 8 441 / 8 441 | 9,5 / 9,1 / 9,6 / 9,6 | chi inizia / chi inizia / patta / patta | 73 / 59 / — / — | 3 / 3 / 0 / 0 su 20 | — / — / 36% / 37% |
| 5 teste, 0 Magie — oggi / gufo giù / in fila / in fila e gufo giù | 152 376 / 113 501 / 82 401 / 82 401 | 12,1 / 11,6 / 12,1 / 12,1 | chi inizia / chi inizia / patta / patta | 109 / 109 / — / — | 2 / 1 / 0 / 0 su 25 | — / — / 43% / 44% |

Tre Lune tra Sciamani (bot del Volo), a 5 teste (30–40 incontri; i numeri «a Luna» sono medie):

| 5 teste | Albero | Mosse a turno | Chi inizia vince la Luna | Voli aquila | Voli gufo | Uccelli allineati (fermi) | Lune patte |
|---|---|---|---|---|---|---|---|
| Oggi | 10^84,3 ±3,3 | 11,5 | 46% | 1,12 | 1,17 | 17% | 0 |
| Gufo al posto del puma | 10^84,4 ±3,1 | 11,5 | 51% | 1,18 | 0,79 | 6% | 0 |
| Uccelli in fila | 10^82,9 ±3,9 | 11,5 | 40% | 0,56 | 2,07 | 22% | 0 |
| In fila e gufo giù | 10^87,0 ±3,7 | 11,5 | 47% | 0,66 | 1,76 | 17% | 0 |

A 6 teste (30 incontri): oggi 10^108,2 ±4,5, gufo al posto del puma 10^111,0 ±4,0; voli del gufo 1,22 contro 0,86, uccelli allineati 16% contro 5%.

- **Gufo al posto del puma**: il gioco resta lo stesso. L'albero è uguale (dentro il margine), chi inizia vince ancora col gioco perfetto, con
  4 prime mosse vincenti su 20 invece di 3. Il gufo vola un terzo di meno (0,8 contro 1,2 voli a Luna) e gli uccelli si bloccano a vicenda
  molto meno (dal 17% al 6% dei turni). Le posizioni a 4 teste calano di un terzo perché il gufo parte più in basso.
- **Uccelli in fila**: col gioco perfetto **nessuno può forzare la vittoria**, con o senza Magie. Chi sta perdendo fa salire e scendere il
  gufo e la Luna gira in tondo; l'aquila può fermarlo solo scendendo subito sopra di lui allineata, e l'avversario intanto muove. I bot non
  pareggiano perché giocano per vincere; un giocatore che sta perdendo invece cercherebbe la patta. L'aquila vola la metà (0,6 voli a Luna),
  il gufo il doppio (2,1).
- **Gufo chiuso in fondo = niente patte** (`scripts/lab/owlDraw.ts`, 4 teste senza Magie): con l'aquila seconda e il gufo primo (il gufo
  non vola più) le posizioni patte sono 0 su 1 295. Ma nelle posizioni patte la discesa dell'aquila non vince mai: è possibile nel 52% di
  esse (4 teste; 56% a 5) e lascia la patta o fa perdere chi la gioca (a 4 teste 552 e 763 posizioni, a 5 teste 10 561 e 7 066), mai una
  vittoria. Gli uccelli li muovono tutti e due: chiudere il gufo decide la Luna, ma non sempre a favore di chi lo fa.
- La regola in fila andrebbe chiusa contro la patta (per esempio: il gufo sale una volta sola per Luna, o non sale se è appena salito) e poi
  rimisurata.

## Un volo diverso per il gufo (08/12/2026)

Per distinguere i due uccelli senza dare loro più peso: l'aquila resta come nel Volo di oggi, cambia solo il gufo (`owlFly`, solo nel
laboratorio). **Corto**: il gufo vola di un posto solo. **Incastro**: il gufo si posa solo dove si allinea (con la testa sotto, con quella
sopra o, in fondo, con il Fuoco). **Sale**: il gufo parte al posto del puma e vola solo in su; l'aquila solo in giù. Nuova misura del peso
dei voli col gioco perfetto (`FLY=1`): quante mosse vincenti sono voli e in quante posizioni vinte si vince solo volando.

| Calcolo esatto | Posizioni | Mosse a turno | Chi vince | Partita perfetta | Prime vincenti | Mosse vincenti che sono voli | Si vince solo volando |
|---|---|---|---|---|---|---|---|
| **4 teste, 3 Magie** — oggi | 2 323 958 | 9,7 | chi inizia | 109 | 3/20 | 13,7% | 2,5% |
| gufo al posto del puma | 1 479 084 | 9,4 | chi inizia | 103 | 4/20 | 10,0% | 1,8% |
| corto | 2 323 939 | 9,5 | chi inizia | 117 | 3/20 | 11,3% | 2,0% |
| incastro | 2 084 140 | 9,2 | chi inizia | 97 | 2/20 | 8,5% | 1,5% |
| sale | 1 267 894 | 9,5 | **chi risponde** | 108 | 0/20 | 11,4% | 2,0% |
| **5 teste, senza Magie** — oggi | 152 376 | 12,1 | chi inizia | 109 | 2/25 | 17,3% | 5,1% |
| gufo al posto del puma | 113 501 | 11,6 | chi inizia | 109 | 1/25 | 14,2% | 4,0% |
| corto | 152 376 | 11,5 | **chi risponde** | 126 | 0/25 | 13,1% | 3,6% |
| incastro | 81 245 | 10,6 | chi inizia | 95 | 1/25 | 10,8% | 2,4% |
| sale | 66 851 | 11,5 | chi inizia | 107 | 1/25 | 12,9% | 3,5% |

Nessuna patta in nessuna delle tre. Tre Lune tra Sciamani (40 incontri a 5 teste, 30 a 6):

| | Albero 5 t. | Albero 6 t. | Chi inizia vince la Luna (5 / 6 t.) | Voli aquila a Luna (5 t.) | Voli gufo a Luna (5 / 6 t.) | Uccelli allineati (5 / 6 t.) |
|---|---|---|---|---|---|---|
| Oggi | 10^84,3 ±3,3 | 10^108,2 ±4,5 | 46% / 56% | 1,12 | 1,17 / 1,22 | 17% / 16% |
| Gufo al posto del puma | 10^84,4 ±3,1 | 10^111,0 ±4,0 | 51% / 53% | 1,18 | 0,79 / 0,86 | 6% / 5% |
| Corto | 10^87,7 ±2,6 | 10^108,4 ±5,5 | 50% / 47% | 1,33 | 0,91 / 0,90 | 15% / 13% |
| Incastro | 10^82,8 ±2,8 | 10^100,3 ±4,0 | 55% / 51% | 1,23 | 0,29 / 0,36 | 18% / 19% |
| Sale | 10^85,5 ±3,9 | 10^109,6 ±4,2 | 52% / 56% | 1,32 | 0,49 / 0,41 | 9% / 6% |

- **Tutte e tre tolgono peso agli uccelli**: le mosse vincenti che sono voli scendono dal 13,7% all'8,5–11,4% (4 teste, 3 Magie), il gufo
  vola meno (da 1,2 a 0,3–0,9 voli a Luna) e l'aquila un po' di più (1,2–1,3).
- **Corto**: cambia poco; il gufo vola un quarto di meno e l'albero resta quello di oggi.
- **Incastro**: il gufo diventa raro (0,3 voli a Luna) e costruttivo; è la differenza più forte, ma a 6 teste l'albero scende a 10^100 contro
  10^108 (fuori dal margine) e aquila e gufo restano allineati spesso come oggi (il gufo parte ancora sotto l'aquila).
- **Sale**: l'albero resta quello di oggi, il gufo vola 0,4–0,5 volte a Luna e gli uccelli si bloccano molto meno (9% e 6%); a 4 teste con
  3 Magie e col gioco perfetto vince chi risponde (con nessuna prima mossa vincente su 20), a 5 teste senza Magie chi inizia. Tra Sciamani chi
  inizia vince la Luna come oggi.

## I bot sprecano le Magie (08/12/2026)

Segnalazione: Falco Notturno (Difficile) spende le Magie quasi subito e poi è poco competitivo. Misura con le regole dell'app (Volo, Tre
Lune, 3 Magie per l'incontro, +1 allo spareggio), 5 teste, 30 incontri per coppia (`scripts/lab/magicSpend.ts`).

| Bot (contro) | Magie a incontro | Nella 1ª / 2ª / 3ª Luna | Entro le prime 12 mezze mosse della Luna | Scelte dal giudizio | Gettoni a inizio 2ª Luna |
|---|---|---|---|---|---|
| Falco (Fiume) | 3,1 | 70 / 11 / 12 | 71% | 74% | 0,67 |
| Falco (Luna Grigia) | 3,0 | 61 / 19 / 11 | 43% | 46% | 0,97 |
| Luna Grigia (Falco) | 3,0 | 74 / 8 / 9 | 68% | 76% | 0,53 |
| Luna Grigia (Luna Grigia) | 2,9 | 61–72 / 10–16 / 4–8 | 45–64% | 56–72% | 0,6–1,0 |

**Causa**: quando la ricerca non trova né vittorie né sconfitte decide il giudizio (`judge` in `voloBot.ts`): meno risposte sicure lasciate
all'avversario è meglio, con un costo di 3 per una Magia. Una Magia toglie quasi sempre più di 3 risposte sicure: in posizioni prese a caso
la miglior Magia batte la miglior rotazione nel 65% dei casi (di 2 punti in mediana, costo già tolto). In più, tra più mosse vincenti il bot
ne sceglie una a caso, anche una Magia che non serve, e d'istinto gioca una mossa a caso tra quelle che non perdono, spesso una Magia.

**Correzioni provate** (in tutte: tra le mosse vincenti si preferiscono quelle senza Magia; d'istinto una Magia solo se vince subito).
Duelli a Tre Lune, Falco corretto contro Falco di oggi, 40 incontri a posti alternati (`scripts/lab/magicDuel.ts`):

| Variante | Vince il corretto | Magie a incontro (corretto / oggi) | Nella 1ª Luna (corretto / oggi) |
|---|---|---|---|
| Costo 3 (solo le due correzioni) | 29 su 40 (72%) | 2,5 / 3,1 | 1,7 / 2,6 |
| Costo 8 | **38 su 40 (95%)** | 2,1 / 3,4 | 1,2 / 2,8 |
| Magia solo se lascia al più una risposta sicura | 37 su 40 (93%) | 2,2 / 3,3 | 1,2 / 2,8 |

Tenere le Magie per dopo rende il bot molto più forte. **Adottata nell'app** (costo 8, vincere senza Magia, d'istinto niente Magie), su
tutti i livelli, con più tempo per pensare: il bot usa il tempo del suo livello ma, con l'orologio, al più un quindicesimo di quello che gli
resta. Scala rimisurata (`scripts/lab/voloLadder.ts`, 5 teste, Tre Lune, posti alternati):

| Livelli (ragiona / tempo) | Risultato |
|---|---|
| Fiume (65%, 0,3 s) contro Lepre (30%, 0,15 s) | 31 su 40 (78%) |
| Falco (93%, 0,6 s) contro Fiume, Luna Grigia (97%, 1,2 s) contro Falco | 35 su 40 (88%), 23 su 40 (57%) |
| Falco (93%, 3 s) contro Fiume (65%, 0,6 s), Luna Grigia (97%, 6 s) contro Falco | 16 su 20, 12 su 20 (60%) |
| **Falco (88%, 2,5 s) contro Fiume (65%, 0,6 s)** | **16 su 20 (80%)** |
| **Luna Grigia (99%, 6 s) contro Falco (88%, 2,5 s)** | **15 su 20 (75%)** |

Segnalazione successiva (08/12): «Falco Notturno sembra più facile». Contro un avversario fisso (ricerca pura di 1,5 s, sempre ragionata,
16 incontri a Tre Lune, `scripts/lab/falcoCheck.ts`):

| Falco | Incontri vinti | Lune vinte |
|---|---|---|
| Fino al 07/12 (93%, 0,6 s, Magia costo 3) | 1 su 16 | 4 su 35 |
| 08/12 (88%, 2,5 s, costo 8) | 4 su 16 | 11 su 36 |
| **Adottato** (96%, 2,5 s, costo 8, d'istinto tre mezze mosse) | 5 su 16 | 12 su 34 |

Il Falco dell'08/12 non era più debole di prima; probabilmente pesano il telefono (stessi secondi, ricerca meno profonda), le Magie tenute
(meno aggressivo nella prima Luna) e i progressi del giocatore. Scala con il Falco adottato: Falco batte Fiume 14 su 16, Luna Grigia batte
Falco 13 su 20.

Più tempo da solo serve poco; tra Falco e Luna Grigia conta quanto spesso il bot ragiona. I bot forti spendono ancora circa 2 Magie
nella prima Luna, ma ora quasi sempre per una vittoria trovata dalla ricerca.

## Quanto sono lontani i bot dal gioco perfetto? (08/12/2026)

Richiesta: Difficile molto difficile da battere, Maestro quasi imbattibile. Metro: la tavola esatta del Volo a 4 teste con 3 Magie (una
Luna, 2 323 958 posizioni). Due misure: Lune intere in cui il bot inizia (e quindi vince col gioco perfetto) contro il gioco perfetto; e, in
posizioni vinte prese da partite tra bot, quante volte la mossa del bot tiene la vittoria (`scripts/lab/botVsPerfect.ts`,
`scripts/lab/evalVsPerfect.ts`).

| Bot | Lune vinte iniziando, contro il perfetto | Tiene la vittoria | … nelle posizioni difficili (≤ ¼ delle mosse vince) |
|---|---|---|---|
| Fiume (0,6 s) | 0 su 20 | 78% | 68% |
| Falco (2,5 s) | 0 su 20 | 85% | 74% |
| Luna Grigia (6 s) | 0 su 20 | 84% | 74% |
| Ricerca di oggi, sempre ragionata, 1 s | 0 su 20 | 85% | — |
| Ricerca alfa-beta con giudizio imparato, 1 s | 0 su 20 | 77% | — |
| Ricerca di oggi con spareggio imparato, 1 s | 0 su 20 | 81% | — |
| Monte Carlo (UCT, partite di prova a caso), 1 s | 0 su 20 | 57% | — |

- Il bot sbaglia solo dove la ricerca non vede la fine: lì sceglie col giudizio. Con 10–15 mosse a Luna, tenere la vittoria l'85% delle
  volte vuol dire sbagliare quasi sempre almeno una volta: contro il gioco perfetto non vince mai.
- Più tempo non aiuta (Luna Grigia a 6 s come Falco a 2,5 s).
- Giudizio imparato (`src/lab/evalBot.ts`): regressione logistica su 24 caratteristiche, 186 527 posizioni; indovina chi vince nell'86% dei
  casi (79% dicendo sempre «chi muove»). Da solo, a una mossa, sceglie meglio del giudizio di oggi (tiene la vittoria nel 72% contro 53%),
  ma dentro la ricerca non aiuta: costa tempo e la ricerca vede meno lontano.
- Le partite di prova a caso del Monte Carlo ingannano: il gioco si decide con mosse precise.

## Il giudizio del gioco base (08/12/2026)

Idea del giocatore: risolvere il gioco senza Volo e senza Magie e usarlo come conoscenza dei bot. Il gioco base si risolve in un attimo (4
teste 1 966 posizioni, 5 → 12 426, 6 → 77 685 in meno di un secondo, 7 → 481 740 in 6,5 s). Una posizione del Volo con le Magie si
giudica con il valore esatto della stessa posizione nel gioco base («chi vincerebbe se da qui nessuno usasse più Magie né voli»); a
parità, il giudizio di prima (`baseJudge` in `voloBot.ts`). Misure a 4 teste sulla tavola esatta con 3 Magie, 400 posizioni vinte
(`scripts/lab/abstractEval.ts`):

| Giudizio | Coincide col valore vero | Tiene la vittoria, a una mossa | … dentro la ricerca di 1 s |
|---|---|---|---|
| Di prima (risposte sicure, costo delle Magie) | — | 36% | 84% |
| **Gioco base** | 73% | 82% | **90%** |
| Gioco senza Magie (con il Volo, 14 916 posizioni a 4 teste) | 73% | 82% | 90,5% |
| Gioco con una Magia a testa (Magie in mano contate al più 1) | 99% dove lo conosce (28% delle posizioni) | 50% | 89,5% |
| Alfa-beta con il valore senza Magie alle foglie | — | — | 70–80% |

Adottato nell'app (giudizio della ricerca per tutti i livelli). Duello a 5 teste, Tre Lune, stesso livello (Falco) e stesso tempo (1 s),
posti alternati (`scripts/lab/baseDuel.ts`): **il bot col gioco base vince 32 incontri su 40** (67 Lune su 91). Scala rimisurata coi
tempi dell'app: Fiume batte Lepre 17 su 20, Falco batte Fiume 15 su 16, Luna Grigia batte Falco 14 su 20.

Contro il gioco perfetto (4 teste, 3 Magie; posizioni di prova generate da Fiume, che ora usa anch'esso il nuovo giudizio, quindi non sono
le stesse della misura di prima): Falco tiene la vittoria nell'85% delle posizioni vinte, Luna Grigia nell'83%; iniziando, nessuno dei due
vince una Luna su 20 contro il perfetto. Il guadagno si vede nei duelli tra bot e nel confronto sulle stesse posizioni, non ancora nel
gioco quasi perfetto.

## I bot con i dati della valutazione indipendente (08/12/2026)

Dati e strumenti: `game-analysis/valutazione-2026-12-08/` (rapporto «Valutazione indipendente del gioco – rapporto scientifico e
comparativo (MAKOKA)», motore C++ indipendente, oracolo esatto a 4 teste). Il rapporto diceva: Luna Grigia sbaglia 9,5 mosse decisive ogni
100 e il **75% dei suoi errori è in apertura**; chi chiude l'apertura lascia all'avversario un totem vinto nell'87% dei casi; nessun bot
vince una Luna contro il gioco perfetto.

**1. Apertura esatta** (`src/domain/interlock/voloOpening.ts`). Con il motore della valutazione (`scripts/solver/closingTable.cpp`,
`closingMatch.cpp`) si calcola l'esito esatto di ogni totem che chiude l'apertura (ogni testa su 1..5), per ogni coppia di Magie: per la
Luna a 4, 5 e 6 teste e per la Tre Lune (prima e seconda Luna). Le tabelle sono nell'app (`voloOpeningTables.ts`, 159 KB; a 6 teste il calcolo richiede
circa un'ora e mezza e 6 GB);
il valore di ogni posizione dell'apertura si calcola a ritroso in pochi millisecondi. Verifiche: i 625 totem a 4 teste coincidono con il
solutore esatto dell'app; la tabella delle Lune (chi inizia vince se ha almeno le Magie dell'altro) e l'unica prima mossa vincente della
Tre Lune a 4 teste (1+4) sono quelle del rapporto.
Nella Tre Lune le Magie spese in una Luna pesano sulle altre: a 4 teste nella prima Luna 78 totem su 625 cambiano esito. Il bot guarda
prima l'incontro e poi la Luna: Maestro contro Maestro, chi guarda prima l'incontro vince 28 incontri su 40 a 4 teste e 20 su 30 a 5
(`scripts/lab/openingDuel.ts`).

**2. Gioco esatto dopo l'apertura** (`voloExact.ts`). Ricerca completa con memoria che si ferma alla prima mossa vincente (come il
solutore della valutazione, modo rapido), con le tabelle V2 e V3 della Tre Lune, su un motore compatto (`voloFast.ts`, stesse mosse e
stessi esiti di `labMoves` / `labApply`, verificato in `src/domain/test/voloFast.test.ts`). Ha il tempo della mossa: se non finisce il bot
ragiona come prima; la memoria (36 MB) resta tra le mosse, quindi più la Luna va avanti più il bot gioca esatto. A 4 teste un totem appena
chiuso si risolve in circa 2 s; a 5 e 6 teste il calcolo finisce più avanti nella Luna.

Livelli: apertura esatta con probabilità 0 / 25% / 90% / 100% (Lepre, Fiume, Falco, Luna Grigia); gioco esatto 0 / 0 / 85% / 100%.

Misure a 4 teste (Tre Lune, mosse giudicate dall'oracolo della valutazione, `technical/validation/repobots.ts` + `engine/judge.cpp`; contro
il gioco perfetto `scripts/lab/botVsPerfect.ts`):

| | Errori decisivi ogni 100 mosse (rapporto → ora) | di cui in apertura | Lune vinte iniziando contro il perfetto | Tiene la vittoria |
|---|---|---|---|---|
| Falco Notturno | 11,5 → 1,5 | 6 su 13 | 2 su 20 | 96,5% (difficili 93,5%) |
| Luna Grigia | 9,5 → 0,6–1,0 | 0 | 20 su 20 (prima 0) | 100% (prima 83%) |

Luna Grigia batte Falco 14 incontri su 20. A 5 teste (`scripts/lab/voloLadder.ts`, tempi dell'app): Luna Grigia batte Falco 14 su 20,
Falco batte Fiume 14 su 16. Le Magie ora si spendono soprattutto nella prima Luna (circa 2,5 a testa a 5 teste) quando il calcolo esatto,
che conosce la Tre Lune, dice che conviene. A 4 teste Luna Grigia gioca in pratica perfetto: chi inizia una Luna con almeno le sue Magie
può batterla solo senza sbagliare mai.


**A 5 e 6 teste** (09/12/2026). Bot di adesso contro quello di prima (stesso codice senza apertura e gioco esatti), Luna Grigia contro Luna
Grigia, tempi dell'app, Tre Lune, posti e chi inizia alternati (`scripts/lab/newVsOld.ts`, che registra anche quando il calcolo esatto
finisce nel tempo della mossa); scala a 6 teste con `scripts/lab/voloLadder.ts`.

| | 5 teste | 6 teste |
|---|---|---|
| Nuovo contro quello di prima | **14 su 16** | 31 su 54 (57%; 14 su 24 dopo le correzioni sotto) |
| Calcolo esatto finito nelle prime 10 mosse dopo l'apertura | 93% | 80–85% (mai nella prima: un totem appena chiuso a 6 teste chiede ben più di 15 s) |
| … dalla decima mossa in poi | 100% | 100% |
| Scala | Luna Grigia–Falco 14 su 20, Falco–Fiume 14 su 16 | Luna Grigia–Falco 6 su 10, Falco–Fiume 7 su 10 |

A 6 teste la partita si decide nelle prime 2–4 mosse dopo l'apertura, proprio dove il calcolo esatto non arriva: chi esce dall'apertura con
la Luna vinta di solito la tiene anche con il bot di prima. Correzioni adottate dopo queste misure: se il calcolo non finisce, la ricerca ha
tutto il tempo del livello (prima la metà); la memoria non si svuota più tutta quando è piena (perdeva l'albero della Luna in corso: due
incontri persi dopo una vittoria trovata). Provata e tolta: risolvere in anticipo, durante l'apertura, i totem con cui si può chiuderla (a 6
teste il calcolo non finisce lo stesso; 5 su 12).

**Posizioni quiete** (09/12/2026). Il rapporto mostra che in quasi tutte le posizioni vinte c'è una rotazione vincente (96–98%). Una
posizione è «quieta» se non ci sono figure fissate, nessuno ha dormito o rianimato e gli uccelli sono ancora in cima: dipende solo dalle
rotazioni dei totem e dai gettoni, quindi si può risolvere tutta in anticipo (6^n configurazioni per ogni coppia di gettoni e contesto: Luna,
prima Luna delle Tre, seconda con o senza vantaggio). `scripts/solver/quietTable.cpp` le calcola con il motore della valutazione,
`scripts/solver/makeQuietTables.ts` le scrive in `src/domain/interlock/voloQuietTables.ts` (456 KB di sorgente; il pezzo del bot pesa 61 KB
compresso e si carica solo quando serve). Controllo a 4 teste: 80 posizioni su 80 uguali al calcolo esatto. In partita il Maestro guarda
prima la tabella, poi il calcolo esatto, poi la ricerca.

A 6 teste, nuovo contro quello di prima: **9 su 12** (75%, prima 57%). Restano tre incontri persi dopo una vittoria trovata: la posizione
successiva non è più quieta, il calcolo non finisce e la ricerca sbaglia. Campione piccolo: la differenza va confermata con più incontri.

**Dopo le posizioni quiete** (09/12/2026), in ordine:

- *Contesto della prima Luna*: dopo una Magia il bot guardava i gettoni rimasti invece di quelli di inizio Luna, credeva di giocare una
  Luna sola e spendeva tutte le Magie. Ora guarda i gettoni di inizio Luna (`openingCtx`).
- *Figure fissate* (`voloQuietFxTables.ts`, 52 KB compresso): per la prima Luna delle Tre, una figura fissata con gettoni 3–2 e 2–3, due con
  3–1, 2–2 e 1–3.
- *Uccelli già volati* (`voloQuietBirdTables.ts`, 72 KB compresso): prima Luna, due uccelli non in cima, nessuna o una figura fissata,
  gettoni 3–3, 3–2 e 2–3 (45, 99 e 182 blocchi a 4, 5 e 6 teste). Controllo: 400 su 400 a 4 teste, 60 su 60 a 5.
- *Mossa vincente* (`voloQuietMoves.ts`, 138 KB compresso): per le posizioni quiete vinte senza rotazione vincente, il volo o la Magia che
  vince; senza, la prima mossa dopo l'apertura spesso non si trovava in tempo.
- Il calcolo esatto usa le tabelle come foglie; prova le mosse a turno con tempo che raddoppia (una mossa lenta non blocca le altre); se la
  tabella dice «vinta» ma non c'è rotazione vincente ha fino a 5 volte il tempo (con l'orologio al più un quarto di quello che resta).

A 6 teste, nuovo contro quello di prima: **11 su 12** sugli stessi incontri di prima (700–711) e **10 su 12** su incontri nuovi (720–731),
in tutto 21 su 24 (88%). Le due sconfitte partivano da posizioni vinte che richiedono 45–60 s di calcolo: una prima Luna con uccelli volati
e figura fissata (la tabella sa che è vinta ma non dà la mossa) e una terza Luna giocata da sola, che le tabelle non coprivano.

**Ultime tabelle** (`scripts/solver/quietExtra.cpp`, `makeQuietExtra.ts` → `voloQuietExtra.ts`, 09/12/2026): valori della Luna sola (o terza
Luna) con uccelli volati o una figura fissata (Magie 0–3 a testa) e mosse vincenti della prima Luna con figure fissate o uccelli volati.
Formato compatto: per i blocchi quasi tutti vinti o persi solo le eccezioni, per le mosse le differenze tra posizioni successive. Le mosse
della Luna sola non servono (oltre 6 MB): con i valori il calcolo esatto le trova in millisecondi. A 6 teste sono esclusi i blocchi con
uccelli volati, figura fissata e Magie in numero pari (665 KB compressi da soli). Peso: 1,5 MB di sorgente, 518 KB compresso; il worker del
bot arriva a 4,5 MB (854 KB compresso, sotto il limite di 5 MB della cache della PWA) e la sua copia per i browser senza worker non va più
nella cache dell'installazione. Controlli: a 4 teste valori e mosse uguali al gioco esatto (test), e tutte le tabelle confrontate con le
uscite del calcolo.

Con queste, a 6 teste, sugli stessi 24 incontri: **24 su 24**. In ogni incontro il nuovo perde la prima Luna e vince le altre due, come
dice il valore esatto dell'apertura (incontro vinto, prima Luna persa per chi inizia).

## Difficile e Maestro con le tabelle (09/12/2026)

Richiesta: Difficile molto difficile da battere, Maestro quasi imbattibile. Il Difficile (Falco Notturno) usa le stesse tabelle del Maestro
ma gioca esatto l'85% delle mosse (`EXACT_PLAY`), segue l'apertura esatta il 90% delle volte (`OPENING_BOOK`) e pensa 2,5 s invece di 6;
le altre mosse sono della ricerca. Parametri invariati: le tabelle lo hanno già reso molto più forte.

| | Difficile | Maestro |
|---|---|---|
| Tiene la vittoria nelle posizioni vinte (4 teste, gioco perfetto, 150 posizioni) | 96% (prima 85%) | 100% (prima 84%) |
| … nelle posizioni difficili (≤ ¼ delle mosse vince) | 94% (prima 74%) | 100% (prima 74%) |
| Lune vinte iniziando contro il gioco perfetto (4 teste) | 0 su 20 | **20 su 20** (prima 0) |

Scala Tre Lune, posti alternati, 16 incontri per altezza (`scripts/lab/voloLadder.ts`): il Maestro batte il Difficile **12 su 16** a 4
teste, **15 su 16** a 5 e **13 su 16** a 6 (prima 13–14 su 20 a 5 teste). Il Difficile sbaglia circa una mossa vinta su 25: contro chi
gioca molto bene perde, ma un giocatore forte che non sbaglia lo batte; il Maestro, da una posizione vinta, non sbaglia.

## Modalità «Orme» nell'app (11/12/2026)
Le Orme si provano nell'app, in **Allenamento → Regole → Orme (in prova)**, contro gli spiriti o in due sullo stesso telefono, a Tre Lune o
Scintilla, con le regole ufficiali (Volo compreso) più una terza Magia. Le Orme seguono le regole di Sonno e Rabbia: costano una delle
Magie, si usano dopo l'apertura al posto della mossa, mai mentre agisce un'altra Magia. Un gruppo ruota come in una rotazione normale
(fino al primo allineamento); poi un'altra testa qualsiasi, anche un uccello o una testa lontana, si stacca e si gira da sola dalla
stessa parte, saltando gli allineamenti in mezzo. Riceve la Magia solo la testa che segue, che non deve averne già ricevuta una in questa
Luna. Se il totem si completa vince chi ha giocato le Orme. Nella mossa subito dopo l'avversario non può usare Magie. Non dà punti, e
nell'app dei tester queste partite non vanno nell'archivio del playtest.
- Misure (calcolo esatto a 4, 5 e 6 teste, partite tra programmi): `game-analysis/valutazione-2026-12-08`, variante «orme».
- Motore: `ormeMoves`, `ormeFollowers`, mossa con `steps` −5, `to` = scatti del gruppo, `by` = la testa che segue
  (`src/domain/interlock/sleep.ts`); `chased` vieta le Magie nella mossa dopo. Anche il solutore compatto (che il bot usa per giudicare
  l'apertura) conosce le Orme.
- Bot: gli stessi livelli del gioco ufficiale; dopo l'apertura cercano con il motore del laboratorio (`orme` in `LabRules`,
  `ORME_RULES` in `voloBot.ts`), con le Orme tra le mosse e lo stesso costo delle altre Magie quando non cambiano l'esito. Le Orme
  aumentano le mosse possibili, quindi nello stesso tempo i bot vedono un po' meno lontano.
- Test (`src/domain/test/orme.test.ts`): regole; ogni mossa del laboratorio porta alla stessa posizione dell'app (partite a caso a 4, 5
  e 6 teste); il solutore compatto dà gli stessi esiti delle regole dell'app (3 teste); incontri interi dei bot con le Orme.
