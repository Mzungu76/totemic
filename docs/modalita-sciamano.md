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
