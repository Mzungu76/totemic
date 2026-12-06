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
- **Regolamenti**: le versioni già pronte (Ufficiale con Magie, Base senza Magie, Sposta in su, Sposta in giù, Sposta in giù e dorme,
  Sposta ovunque e dorme, e le due con al massimo 2 spostamenti per Luna) più quelle create da te (Duplica / Nuova versione). Le regole combinabili oggi: apertura sì/no; «Sposta» no, in
  su, in giù, ovunque; se lo spostamento può infilarsi tra due teste allineate; se la testa spostata dorme per la mossa dell'avversario (come il
  Sonno: non gira, fa da muro, non si allinea con nessuno; mentre dorme non si sposta niente; se l'avversario completa il totem la Luna è
  di chi l'ha addormentata; chi resta senza mosse salta il turno); limite di spostamenti a testa per Luna.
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

## Motore
`src/lab/engine.ts` è separato da quello ufficiale (`src/domain/interlock/sleep.ts`). Senza «Sposta» è identico al gioco base ufficiale
senza Magie: lo controlla `src/lab/lab.test.ts` (stesse mosse e stessa fine in partite casuali, 1.966 posizioni a 4 teste).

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
