# Modalità Sciamano — poteri delle teste (analisi con il solutore)

Modalità separata dalla classica: il gioco attuale non cambia. Ogni testa ha un potere, usabile **una volta per partita**
(condiviso fra i giocatori: gioco imparziale). Il laboratorio è `scripts/lab/shamanLab.ts`
(`npx tsx scripts/lab/shamanLab.ts <altezza> <originali|riveduti|nuovi|orso|potere,...>`), con solutore esatto sullo spazio
(orientamenti × poteri usati).

## Esito per potere (n = 5 e 6)
| Potere | Idea | Verdetto |
|---|---|---|
| Lupo | trascina il gruppo subito sopra | funziona |
| Gufo | passa il turno | funziona |
| Bisonte (spinta) | ruota gruppo + tutto ciò che sta sopra | funziona, accorcia le partite |
| Puma (inverso illimitato) | gira all'indietro fino a 5 scatti, ignorando il limite | funziona; la versione col limite no |
| Aquila | scambia l'orientamento col blocco sotto | funziona |
| Orso (rompi / trascina sotto) | spezza l'allineamento sotto | quasi inutile (0% di esiti cambiati) |
| Orso (sblocca dal Fuoco) | muove il gruppo ancorato | a n=6 cambia il 43% degli esiti, a n=5 nulla |

## Problemi aperti
- Con tutti i poteri attivi il secondo giocatore è avvantaggiato (≈ 38–43% di vittorie per chi inizia).
- A n<6 mancano alcuni animali: l'insieme dei poteri dipende dall'altezza.
- Evitare poteri che allungano troppo le partite.
- All'Orso serve un'idea nuova.

## Seconda tornata: poteri proposti dall'utente (solutore esatto, n = 6)
Lupo «minimo 2 scatti» (passivo), Aquila «vola» di una posizione, Orso trascina il gruppo sopra/sotto, Gufo ruota di 1 all'indietro,
Puma salta il primo allineamento, Bisonte eliminabile se non allineato. Gli altri poteri si usano una volta per testa.

| Potere | Chi inizia vince | Esiti cambiati | Mosse medie | Mosse per turno |
|---|---|---|---|---|
| classico | 53,2% | – | 18,8 | 11,8 |
| Lupo ≥2 | 47,5% | 49% | 16,0 | 10,8 |
| Aquila | 52,1% | 26% | 20,7 | 12,6 |
| Orso trascina | 50,2% | 47% | 18,3 | 13,6 |
| Gufo indietro | 53,2% | 0% | 19,8 | 12,8 |
| Puma salta | 50,8% | 36% | 24,2 | 13,4 |
| Bisonte eliminato | 53,2% | 0% | 18,8 | 12,5 |
| tutti | 40,6% | 50% | 24,3 | 16,7 (posizioni raggiunte 799 mila) |

## Regole di accesso ai poteri (n = 6, senza Lupo; Aquila, Orso, Gufo, Puma, Bisonte)
| Regola | Chi inizia vince | Esiti cambiati | Mosse medie | Mosse per turno | Posizioni |
|---|---|---|---|---|---|
| libera (una volta per testa) | 47,1% | 48,9% | 26,6 | 17,7 | 799 mila |
| una testa allineata perde il potere | 47,8% | 44,9% | 26,2 | 16,7 | 798 mila |
| un solo potere per gruppo allineato (condiviso) | 46,1% | 49,8% | 27,5 | 17,7 | 798 mila |
| solo teste allineate, uno per gruppo | 51,8% | 43,3% | 24,4 | 12,9 | 87 mila |

## Terza tornata: Lupo, Aquila e Bisonte ridefiniti (n = 6, regola «allineata = niente potere»)
Lupo: si ruota di almeno 2 finché è solo (allineato torna normale). Aquila: una volta si sposta dove vuole nel totem tenendo il proprio
orientamento (può spezzare gli allineamenti). Bisonte: quando si allinea l'avversario salta il turno.

| Potere | Chi inizia vince | Esiti cambiati | Mosse medie | Mosse per turno | Posizioni |
|---|---|---|---|---|---|
| classico | 53,2% | – | 18,8 | 11,8 | 46 mila |
| Lupo ≥2 (solo se solo) | 49,6% | 29% | 17,5 | 11,1 | 46 mila |
| Aquila (dove vuole) | 47,7% | 36% | 24,1 | 16,0 | 280 mila |
| Orso trascina | 51,1% | 36% | 18,5 | 13,3 | 86 mila |
| Gufo indietro | 53,2% | 0% | 19,4 | 12,5 | 93 mila |
| Puma salta | 52,3% | 26% | 22,6 | 12,9 | 93 mila |
| Bisonte: turno saltato | 57,0% | 40% | 12,8 | 11,8 | 46 mila |
| tutti e sei | 48,0% | 49% | 18,6 | 18,6 | 2,08 milioni |

## Quarta tornata: Bisonte «doppio movimento» e Gufo «rifiuta l'allineamento» (regola «allineata = niente potere»)
Bisonte: una volta, muove il suo gruppo e poi gioca ancora (anche se si è allineato). Gufo: quando una mossa allinea il suo blocco, chi muove
sceglie se legarlo o lasciarlo libero (una sola volta per partita: con rifiuti ripetuti si creerebbero partite infinite).

| Potere (n = 6) | Chi inizia vince | Esiti cambiati | Mosse medie | Mosse per turno | Posizioni |
|---|---|---|---|---|---|
| Gufo rifiuta | 50,3% | 24% | 21,0 | 13,6 | 110 mila |
| Bisonte doppio | 22,6% | 31% | 15,1 | 13,3 | 92 mila |
| Bisonte doppio solo se allinea | 22,6% | 31% | 15,4 | 12,5 | 61 mila |
| tutti e sei | 17,8% | 50% | 22,0 | 21,5 | 4,5 milioni |

Il bis del Bisonte sposta quasi sempre la vittoria al secondo giocatore: è un controllo di tempo, come il passo del Gufo.

## Quinta tornata: teste «con personalità» (pezzi che si muovono in modo diverso, `scripts/lab/pieceLab.ts`)
Analisi a ritroso su tutti gli stati (orientamenti × ordine degli animali), perché con mosse reversibili la partita può non finire.
Percentuali sulle partenze valide, SENZA la regola della prima mossa di un solo scatto (per questo chi muove vince ~85% anche nel classico).

| Cambiamento (altezza 5) | Vince chi muove | Patta | Mosse medie | Mosse per turno |
|---|---|---|---|---|
| classico | 85,3% | 0% | 11,6 | 10,0 |
| Orso solo 1 | 85,3% | 0% | 11,6 | 10,0 |
| Lupo solo 3 | 84,6% | 0% | 10,5 | 8,7 |
| Lupo fino a 3 | 85,3% | 0% | 11,6 | 9,8 |
| Bisonte muove anche i vicini di 1 | 85,9% | 0% | 11,0 | 10,8 |
| Puma anche indietro di 1 | 5,8% | 94% | – | 10,9 |
| Aquila ±2 | 0% | 100% | – | 11,0 |
| Aquila solo verso il basso di 2 | 85,9% | 0% | 23,3 | 11,0 |
| Gufo ±1 | 0% | 100% | – | 12,0 |
| Gufo solo verso il basso di 1 | 85,9% | 0% | 29,0 | 11,0 |

Conclusione: ogni mossa reversibile (Puma indietro, spostamenti verticali in su e in giù) rende la partita pattabile all'infinito.
Il passo fisso (Orso 1, Lupo 3) quasi non cambia gli esiti.

## Sesta tornata (`scripts/lab/lastLab.ts`): Aquila giù 2, Gufo su 1 senza spezzare, Lupo/Bisonte a innesco, Orso trascina, Puma scavalca
Aquila: sempre, si sposta di 2 verso il basso (può spezzare). Gufo: sempre, di 1 verso l'alto, solo se non spezza allineamenti.
Lupo: chi lo allinea ruotandolo gioca ancora. Bisonte: chi lo allinea ruotandolo elimina il blocco di base. Orso: trascina il gruppo
adiacente (sempre). Puma: una volta, salta il primo allineamento. Altezza 6:

| Configurazione | Chi inizia vince | Esiti cambiati | Mosse medie | Mosse per turno | Stati |
|---|---|---|---|---|---|
| classico | 53,2% | – | 18,8 | 11,8 | 47 mila |
| solo Aquila | 51,7% | 47,5% | 33,7 | 12,8 | 140 mila |
| solo Gufo | 52,1% | 25,9% | 20,6 | 12,5 | 93 mila |
| solo Lupo | 44,5% | 36,7% | 14,6 | 11,8 | 47 mila |
| solo Bisonte | 53,6% | 19,0% | 18,7 | 11,8 | 56 mila |
| solo Orso | 49,4% | 46,2% | 18,1 | 13,6 | 47 mila |
| solo Puma | 52,3% | 25,8% | 22,6 | 12,9 | 93 mila |
| tutti | 42,2% | 49,9% | 29,4 | 16,4 | 656 mila |
| tutti senza Aquila | 42,7% | 48,8% | 16,9 | 15,4 | 223 mila |

## Modello esatto del gioco base («legami aperti»)
Per ogni legame (blocco/blocco sotto, il primo col Fuoco) si conta quanti scatti mancano ad allinearlo (1–5, 0 = già allineato). Gli
zeri spariscono: lo stato è la sequenza dei numeri positivi, dal basso. Una mossa toglie s scatti da un legame e li dà al legame aperto
successivo verso l'alto (se arriva a 6 si chiude), oppure, per il più alto, li toglie e basta. Verificato su tutte le posizioni a 4, 5, 6
blocchi: 0 incoerenze con il solutore. Con un solo legame aperto vince chi muove (li toglie tutti). Con due (basso a, alto b) perde chi
muove solo se b = 1 e a ≤ 4, oppure a = 5 e b = 2. Con tre i casi perdenti sono 20 e non hanno una regola semplice.
