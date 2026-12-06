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
  testa appena spostata (non la risposta subito l'avversario, oppure chi l'ha spostata al suo turno dopo, oppure nessuno per un giro).
- **Gioca**: la versione scelta sul totem vero, contro un bot del laboratorio (Casuale, Facile, Medio, Perfetto) o in due. «Analisi»
  colora ogni mossa: verde vince, rosso perde, viola si può girare in tondo per sempre (e in quante mosse). «Annulla» torna indietro.
- **Misura**: analisi esatta (tutte le posizioni) e partite tra bot. **Confronta**: tabella con tutte le versioni misurate a quell'altezza.

## Le misure
- *Analisi esatta* (`src/lab/solver.ts`): il gioco è imparziale e piccolo, quindi si analizzano tutte le posizioni raggiungibili all'indietro
  dalla fine. Dà: posizioni possibili, mosse possibili a turno, chi vince col gioco perfetto, durata col gioco perfetto, prime mosse
  vincenti, posizioni «senza fine» (chi perde può spostare all'infinito), quante mosse mantengono la vittoria quando si è avanti, quote di
  posizioni con una sola mossa vincente. Oltre 600.000 posizioni si rinuncia (es. 6 teste con 3 spostamenti): restano le partite tra bot.
- *Partite tra bot* (`src/lab/stats.ts`): Medio contro Medio (durata, vantaggio di chi inizia, Lune senza fine dopo 200 mosse, quante mosse
  sono spostamenti) e tre **gradini di bravura** (Facile–Casuale, Medio–Facile, Perfetto–Medio): più sono alti, più conta giocare bene.
- Il regolamento **ufficiale** si misura solo con le partite tra bot (una Luna con 3 Magie; bot dell'app fino a Difficile).
- **Per confrontare con altri giochi** (le misure classiche di Allis 1994 e van den Herik 2002): posizioni possibili in potenze di 10,
  complessità dell'albero (log10 di mosse-a-turno^durata, dalle partite Medio–Medio), fattore di ramificazione *b*, durata *d*, esito
  col gioco perfetto. Sotto la tabella c'è un riferimento (Tris, Forza 4, Dama, Othello, Scacchi, Go) con le versioni misurate accanto.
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
