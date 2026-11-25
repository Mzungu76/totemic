# TOTEM — regole «identità segrete» (bozza di design)

Stato: **in definizione**. Il motore è in `src/domain/secret` e si prova con `npm run sim:secret`
(risultati in `identita-segrete-simulazione.md`). Questa versione sostituisce, nell'interfaccia, il Nim puro
e la variante «carte e dado».

## Materiale
- Il totem: 6 blocchi, uno per animale, impilati in ordine casuale. Ogni blocco ha un orientamento (6 scatti da 60°);
  l'orientamento 0 è quello **rivolto al Fuoco Sacro**.
- 2–6 giocatori. All'inizio ognuno riceve **in segreto** una testa (tutte diverse). Con meno di 6 giocatori le teste non
  assegnate restano senza proprietario (e fanno da depistaggio); con 6 tutte le teste sono di qualcuno.
- I punti appartengono alle **teste**, non ai giocatori, e sono visibili a tutti.

## Fase libera
Nel proprio turno, **una** azione tra ruotare, scambiare e accusare:
1. **Ruotare.** Scegli un blocco e ruotalo di 1–5 scatti in senso orario: ruotano con lui tutti i blocchi sopra
   (appoggiati). Non ci sono collegamenti e non si può fare un giro completo. Ogni testa che **si ferma** davanti
   al Fuoco Sacro (orientamento 0) dopo la mossa segna i punti della sua posizione: **6 la base … 1 la cima**
   (valori da tarare). Una testa già al fuoco che non si muove non segna di nuovo.
2. **Scambiare.** Se due blocchi **adiacenti** sono **allineati** (stesso orientamento), puoi scambiarli di posto
   (le teste con i loro punti). Visivamente i blocchi restano uguali: cambiano le teste.
3. **Accusare.** Dici «il giocatore X è la testa Y». Se hai ragione, X è eliminato; se hai torto, **sei eliminato tu**.
   L'accusa è l'unica azione del turno.

Un giocatore eliminato rivela la sua testa; il blocco resta nel totem ma quella testa non può più vincere e i
suoi punti spariscono. Se resta un solo giocatore, vince subito.
**Round.** La fase libera dura un numero di round che dipende dai giocatori: **8 round con 2 giocatori, 7 con 3, 6 con 4, 5 con 5, 4 con 6**. Un round è un giro completo in cui ogni giocatore ancora in gioco agisce una volta. **Nessuno può chiudere in anticipo**: la fase libera dura tutti i round, salvo che restino meno giocatori. Finiti i round il finale scatta da solo (nessuno perde il turno). Il numero di round va mostrato a tutti (es. «Round 3/7») e l'ultimo round segnalato.

## Finale (dopo l'ultimo round)
- Le coppie di blocchi già allineati si **bloccano subito** e restano solidali.
- Si gioca il Nim di sempre: si ruota un blocco (con quelli sopra) fino all'allineamento; la rotazione si ferma
  quando un blocco si allinea e crea un collegamento permanente. Chi crea l'ultimo collegamento completa il totem.
- **Niente più punti per il Fuoco Sacro, niente accuse, niente scambi.**
- Chi completa il totem prende **3 punti** sulla propria testa e la partita finisce.

## Vittoria
Vince il giocatore **vivo** la cui testa ha più punti. Pareggio: vince chi ha completato il totem se è tra i pari,
altrimenti il pari con il numero di posto più basso (da rivedere).

## Parametri aperti (vedi simulazione)
- Valori per posizione: con 6-5-4-3-2-1 la testa in cima non vince quasi mai (3–4 giocatori); 6-3-2-2-1-1 favorisce la base.
- L'accusa decide la maggior parte delle partite simulate **se i bot non bluffano**; con bot che fingono (L5) la partita dura circa tre volte di più e meno della metà finisce per eliminazione (vedi il rapporto). Quindi i freni all'accusa possono non servire.
- Punteggio in attraversamento invece che a fermata, soglia di punti per poter essere accusati, limite di accuse.
