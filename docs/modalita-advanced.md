# Advanced: spostamenti verticali (ricerca)

Il gioco **Classico non cambia** (vedi `docs/versioni.md`). Qui si studia se lo scambio verticale di due blocchi adiacenti può aggiungere profondità.
Misure con `scripts/lab/vertLab.ts` (analisi a ritroso su tutti gli stati; «esiti cambiati» = partenze valide in cui l'esito con gioco perfetto è diverso dal Classico;
chi muove vince = senza la regola della prima mossa, quindi nel Classico è ≈86%).

## Cosa fa uno scambio
Se i blocchi a, b stanno tra u (sotto) e v (sopra), le differenze d1=a−u, d2=b−a, d3=v−b diventano d1+d2, −d2, d3+d2: è una mossa **non locale**, diversa dalla rotazione.

## Tre modi in cui l'idea ingenua fallisce
1. **Scambio libero e reversibile:** la partita può non finire mai (patta nel 61–100% dei totem a 4 blocchi, 73% a 5 anche senza poter spezzare allineamenti).
2. **Gettoni uguali a testa (1 o 2 scambi per giocatore):** **0% di esiti cambiati** a 4, 5 e 6 blocchi: chi subisce lo scambio lo annulla con lo stesso scambio.
3. **Scambio solo se crea un allineamento (anche senza spezzarne altri):** finito, ma **0% di esiti cambiati**: aggiunge una mossa e non cambia chi vince.

## Cosa funziona: una risorsa condivisa e irreversibile
Un solo spostamento verticale in tutta la partita, usabile da chiunque, nel momento che sceglie. Non è neutralizzabile e diventa una scelta di tempismo.

| Altezza 6 | Esiti cambiati | Mezzi turni (perfetta) | Mosse per turno |
|---|---|---|---|
| Classico | – | 32,5 | 12,3 |
| L'Aquila (cima) scende di 1 posto, una volta | 23,4% | 37,5 | 13,3 |
| L'Aquila scende al più di 2 posti | 21,2% | 49,2 | 13,3 |
| L'Aquila scende al più di 2 posti, senza spezzare allineamenti | 13,7% | 38,7 | 13,1 |
| Uno scambio in tutta la partita, tra due blocchi qualsiasi | 23,5% | 44,9 | 17,2 |
| Uno scambio in tutta la partita, senza spezzare | 18,7% | 38,7 | 15,6 |
| Ogni blocco può muoversi una volta (condiviso) | 21,5% | 64,7 | 17,4 (3 M stati) |
| L'Aquila scende senza limiti | 21,9% | 104,9 | 13,3 |

A 5 blocchi i valori sono simili (Aquila 1 posto: 24,5% di esiti cambiati, 27,3 mezzi turni contro 23,2).

## Lettura
- La profondità aggiunta viene dal **quando**: usare lo spostamento è una mossa di tempo, non una nuova strada fissa.
- Il costo è la lunghezza: più posti o più spostamenti allungano molto la partita (da 32 a 105 mezzi turni). Con un solo spostamento l'aumento è circa il 15%.
- La versione più semplice da spiegare e da leggere è **l'Aquila che scende di un posto, una volta per partita** (23% di esiti cambiati, +15% di durata, una mossa in più per turno).
