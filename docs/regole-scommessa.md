# Variante «Scommessa»

Stesso totem, stesse mosse (ruotare, scambiare) della variante «identità segrete», ma **nessuno riceve una testa**: ognuno
sceglie su quale puntare, in segreto, quando vuole. Più aspetta, meno vale la puntata. Il motore è già pronto
(`rules.mode = 'bet'`, `BET_RULES`); manca l'interfaccia.

## Regole

- **2–6 giocatori**, gli stessi round della variante base (`roundsFor`: 2→8, 3→7, 4→6, 5→5, 6→4), poi il finale Nim.
- **Puntata.** Una volta sola, gratis (non consuma il turno), all'inizio del proprio turno: si sceglie una testa ancora sul totem.
  Resta segreta. Si sa solo CHI ha già puntato e in che round, non su cosa.
- **Valore della puntata** = `round totali − round in cui si punta`: con 6 round vale 6, 5, 4, 3, 2, 1. Chi non punta entro la fine della
  fase libera non può vincere. Più giocatori possono puntare sulla stessa testa.
- **Punti delle teste** come nella variante base (si segna fermandosi davanti al fuoco, valore per posizione). Con cinque teste sul totem
  i valori sono 5-4-3-2-1.
- **Accusa** (dal secondo round, `accuseFrom = 1`; usa il turno): si accusa una TESTA, non una persona.
  - Se almeno un giocatore vivo ci ha puntato: la testa esce dal totem (i suoi punti spariscono) e **tutti i votanti** sono eliminati.
  - Altrimenti viene eliminato chi ha accusato. Non si può accusare la testa su cui si è puntato.
- **Finale** (dopo l'ultimo round): come prima, le coppie allineate si bloccano subito; chi completa il totem prende +3 sulla testa
  su cui ha puntato (niente se non ha puntato).
- **Vince** chi, tra i vivi, ha puntato sulla testa con più punti; se sono in più, la puntata maggiore (a parità, chi ha puntato prima).
  Se nessun vivo ha puntato sulla prima, si scende alla seconda, e così via. Ultimo sopravvissuto: vince subito.

## Come ragionano i bot (livelli 1, 2, 3 e 5)

- L1: punta a caso in un round a caso, muove a caso.
- L2: stima la probabilità di vittoria di ogni testa (punti + guadagno atteso nel tempo che resta), punta quando la migliore supera una soglia
  che scende col tempo, poi gioca per farla segnare. Non accusa.
- L3: come L2, ma deduce chi ha puntato su cosa (dalla testa che sembra «da puntare» nel momento della puntata e dalle mosse dopo),
  evita le teste affollate e accusa quando la probabilità che una testa abbia un votante supera 0,75.
- L5 (Volpe): sceglie la testa meno prevedibile e tiene conto dei depistaggi.

## Cosa mostra la simulazione (bot contro bot, 300 partite per riga)

| Giocatori | Livello | Accuse a partita | Giuste | Eliminati a partita | Chiuse prima del finale | Azioni medie |
|---|---|---|---|---|---|---|
| 3 | L3 | 0,84 | 100% | 1,22 | 47% | 20,7 |
| 4 | L3 | 1,11 | 100% | 1,78 | 32% | 24,6 |
| 5 | L3 | 1,49 | 99% | 2,51 | 31% | 25,3 |
| 6 | L3 | 1,79 | 99% | 3,26 | 22% | 24,9 |
| 3 | L5 | 1,06 | 99% | 1,39 | 55% | 20,3 |
| 4 | L5 | 1,53 | 98% | 2,22 | 44% | 23,0 |
| 5 | L5 | 1,97 | 98% | 3,06 | 37% | 24,4 |
| 6 | L5 | 2,28 | 97% | 3,80 | 23% | 24,7 |

Da leggere con cautela:

- Le accuse dei bot sono quasi sempre giuste perché i bot ragionano tutti allo stesso modo (puntano sulla testa che sembra vincere):
  con persone vere saranno molto meno prevedibili. Il dato utile è che l'accusa è decisiva: con 3 giocatori metà delle partite finisce
  prima del finale.
- Il vantaggio di chi gioca per primo è moderato (4 giocatori: 25–30% contro il 25% teorico), molto minore di prima che i bot
  imparassero a distribuire le puntate.
- Senza deduzione (L2) accusare non conviene: con soglie basse i bot sbagliano e si eliminano da soli.

Da decidere insieme dopo le prime prove con persone: se le accuse eliminano troppo in fretta (es. `accuseFrom = 2`), se serve limitare le puntate alla
stessa testa, e se il perdente deve prendere punti negativi invece di zero.
