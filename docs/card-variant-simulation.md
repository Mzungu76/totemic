# TOTEM — Simulazione della variante «carte e dado»

> Generato da `npm run sim:cards` (scripts/cardSim.ts) il 2026-11-23. Simulazione di design, senza interfaccia: nessun numero è inventato. 300 partite per misura (più per i confronti speculari), seed diversi, posti alternati. Durata totale: 503 s su Node v22.23.5.

## Regole simulate

Il Totem è quello dell’app (blocchi appoggiati, solidali, stop all’allineamento, collegamenti permanenti, vince chi crea l’ultimo collegamento). Cambia il modo di pagare le mosse:

- **Mazzo:** 6 carte per ognuna delle 6 teste (36 carte). **Mano:** 5 carte.
- **Turno:** si **pesca** fino a 5 carte **oppure** si **gioca**, mai entrambe.
- **Muovere un blocco:** la prima carta giocata è la testa del blocco; ogni altra carta è **uno scatto** (di qualsiasi testa, anche la stessa). Ruotano i blocchi sopra e ci si ferma all’allineamento, come nell’app. Si possono fare più mosse nello stesso turno.
- **Spostamento verticale:** un **tris** di teste uguali scambia quel blocco con il vicino sopra o sotto; solo tra blocchi non ancora collegati (così i collegamenti non si rompono mai). I blocchi tengono il proprio orientamento; se lo scambio crea un allineamento, questo si blocca.
- **Dado:** esce una testa; **muovere quel blocco costa una carta in più** (anche per lo scambio). Vale per tutti i giocatori finché non si ritira. Il dado si tira a ogni turno oppure a ogni giro completo (le due letture sono confrontate).

### Assunzioni mie (da confermare)

1. **Si pesca solo con meno di 5 carte.** Altrimenti si potrebbe passare all’infinito.
2. **Mulligan:** se la mano è piena e non esiste alcuna mossa, si scarta la mano e se ne pescano 5 (il turno finisce). Frequenza misurata sotto.
3. **Quale testa per un gruppo:** basta la testa di un blocco qualsiasi del gruppo che ruota (si «tocca» quel blocco).
4. **Tassa del dado:** una carta qualsiasi in più (variante «stessa testa» in tabella G).
5. **Scelta delle carte-scatto:** nei bot, le carte da spendere come scatti si scelgono tenendo teste utili e coppie; il livello 1 le sceglie a caso. Nell’app le sceglierà il giocatore.
6. **Primo giocatore:** posto 0, alternato nelle misure (la regola «sceglie il secondo giocatore» si valuterà dopo).
7. **Limite di sicurezza:** 400 turni; oltre, patta (non è mai scattato nelle misure principali: vedi «patte»).

### Bot (informazione nascosta)

Nessun bot vede le mani altrui né l’ordine del mazzo (verificato da un test: la decisione non cambia se si ridistribuiscono le carte nascoste).

| Livello | Come gioca |
|---|---|
| L1 Cucciolo | azione casuale tra quelle legali, carte-scatto casuali |
| L2 Esploratore | euristica: preferisce mosse che creano collegamenti, risparmia carte, evita di lasciare un Totem quasi chiuso |
| L3 Stratega | Monte Carlo: 6 «mondi» campionati (mani avversarie e mazzo compatibili con ciò che vede), partite giocate fino in fondo |
| L4 Sciamano | come L3 con 20 mondi e più candidate |
| L5 Maestro | come L3 con 60 mondi e 8 candidate: il tetto di abilità misurabile |

## 1. Cosa fa ciascuna regola (2 giocatori)

Colonna «L1 vs L5»: quante partite vince il bot **casuale** contro il **Maestro**. È la misura della «frustrazione da matematica»: nel gioco senza carte (Nim) valeva 0,2%.

| | Regola | Durata (turni) | Patte | Vince chi muove per primo | L1 vs L5 | L2 vs L5 | L4 vs L2 |
|---|---|---|---|---|---|---|---|
| A | Solo carte (niente dado, niente scambi) | 10.0 | 0.0% | 47.4% | 12.0% | 7.0% | 86.7% |
| B | Carte + scambio con tris | 10.1 | 0.0% | 50.8% | 14.3% | 8.3% | 86.7% |
| C | Carte + dado a ogni turno | 10.1 | 0.0% | 48.8% | 11.3% | 8.3% | 88.0% |
| D | Carte + dado a ogni giro | 10.2 | 0.0% | 50.2% | 9.0% | 9.0% | 91.0% |
| E | Completa: scambio + dado a ogni giro | 10.2 | 0.0% | 46.8% | 11.0% | 8.3% | 87.0% |
| F | Completa con dado a ogni turno | 10.1 | 0.0% | 49.5% | 9.7% | 8.3% | 89.7% |
| G | Completa, tassa «stessa testa» | 10.3 | 0.0% | 49.8% | 12.3% | 12.0% | 87.0% |

Durata e primo giocatore da 1200 partite L2 contro L2; le altre colonne da 300 partite ciascuna. Intervallo di confidenza al 95% su 300 partite: circa ±5.7 punti.

### Cosa succede in una partita (L2 contro L2)

| | Mosse | Scatti | Pesche | Mulligan | Scambi | Mosse con tassa | Collegamenti creati |
|---|---|---|---|---|---|---|---|
| A | 6.42 | 14.93 | 4.03 | 0.19 | 0.00 | 0.00 | 5.01 |
| B | 6.35 | 14.87 | 4.07 | 0.19 | 0.04 | 0.00 | 5.00 |
| C | 6.39 | 14.96 | 4.08 | 0.18 | 0.00 | 0.43 | 4.98 |
| D | 6.44 | 15.00 | 4.12 | 0.19 | 0.00 | 0.43 | 5.01 |
| E | 6.35 | 14.63 | 4.12 | 0.20 | 0.05 | 0.45 | 4.99 |
| F | 6.38 | 14.63 | 4.12 | 0.18 | 0.05 | 0.46 | 5.02 |
| G | 6.32 | 14.74 | 4.14 | 0.34 | 0.05 | 0.20 | 4.98 |

## 2. Scala di abilità (regola completa E)

Percentuale di vittorie del livello in riga contro quello in colonna (300 partite per coppia).

| | L2 Esploratore | L3 Stratega | L4 Sciamano | L5 Maestro |
|---|---|---|---|---|
| **L1 Cucciolo** | 31.7% | 18.7% | 14.7% | 11.7% |
| **L2 Esploratore** | — | 21.7% | 12.3% | 7.7% |
| **L3 Stratega** | — | — | 35.3% | 36.3% |
| **L4 Sciamano** | — | — | — | 48.3% |

Lettura: i valori sono vittorie del livello in riga. Un valore sotto il 50% significa che il livello in colonna è più forte.

## 3. Quanto contano mano e mazzo (regola completa)

| Configurazione | Durata (turni) | Patte | Pesche per partita | Mulligan per partita | Scambi per partita | L1 vs L5 |
|---|---|---|---|---|---|---|
| mano 5, 6 copie (di base) | 10.2 | 0.0% | 4.12 | 0.20 | 0.05 | 11.0% |
| mano 4, 6 copie | 13.1 | 0.0% | 5.60 | 0.34 | 0.04 | 12.7% |
| mano 5, 6 copie | 10.3 | 0.0% | 4.20 | 0.20 | 0.03 | 10.0% |
| mano 6, 6 copie | 8.7 | 0.0% | 3.50 | 0.08 | 0.07 | 11.0% |
| mano 7, 6 copie | 8.3 | 0.0% | 3.23 | 0.04 | 0.06 | 14.7% |
| mano 5, 4 copie | 10.2 | 0.0% | 4.10 | 0.18 | 0.04 | 7.3% |
| mano 5, 5 copie | 10.1 | 0.0% | 4.10 | 0.17 | 0.04 | 9.3% |
| mano 5, 8 copie | 10.3 | 0.0% | 4.16 | 0.21 | 0.05 | 11.7% |
| mano 5, 10 copie | 10.2 | 0.0% | 4.12 | 0.22 | 0.05 | 11.3% |

## 4. Più giocatori (regola completa)

Percentuale di vittorie per concorrente; la quota «equa» è 1/N.

| Giocatori | Un L5 contro L2 | Tutti L2: vince il 1° di turno | Un L2 contro L1 | Patte |
|---|---|---|---|---|
| 3 (equa 33%) | L5: 69.3% | 28.0% | L2: 55.0% | 0.0% |
| 4 (equa 25%) | L5: 48.7% | 16.0% | L2: 41.3% | 0.0% |
| 6 (equa 17%) | L5: 29.0% | 8.3% | L2: 22.7% | 0.0% |

## 5. Durata e blocchi

Regola completa, L2 contro L2, 1200 partite: durata media 10.2 turni (mediana 10, 90° percentile 14, massimo 19). Patte (limite di 400 turni): 0. Mulligan per partita: 0.20.

## Come leggere questi numeri

- **L1 vs L5** è il numero chiave per la tua domanda. Se è nettamente sopra lo 0,2% del gioco senza carte, un giocatore debole ha una possibilità reale.
- **Vince chi muove per primo** vicino al 50% indica che l’ordine di turno conta poco.
- **L4/L5 contro L2** misura l’abilità: se resta alta, la fortuna non ha sostituito la strategia, l’ha resa meno calcolabile.
- I bot Monte Carlo giocano con la propria euristica per il seguito della partita: sono un limite inferiore dell’abilità raggiungibile, non l’ottimo.

## Riproducibilità

- `npm run sim:cards` rigenera questo file (`CARD_GAMES` per cambiare il numero di partite, default 400).
- Motore: `src/domain/cards/` (puro, senza DOM). Test: `src/domain/test/cards.test.ts`.
