# Sintesi: profondità e divertimento (27/11/2026)

Obiettivo: un gioco che non si esaurisce dopo 20 partite, senza voler arrivare agli scacchi. Misure in `docs/laboratorio-dinamiche.md`, strumenti in `scripts/lab/dynLab.ts` e `scripts/lab/fireOutLab.ts`.
Sono **misure di laboratorio** (solutore esatto, giocatori simulati): dicono equilibrio, scelte, durata e struttura del finale, non il divertimento. Quello si verifica giocando.

## Cosa abbiamo imparato
1. **Il problema vero è il finale.** Nel Classico il finale con due collegamenti aperti è una tabella di 25 posizioni (125 con tre aperti): chi la impara, ha imparato il gioco. Il Sonno lo allarga a circa 350 posizioni, poco.
2. **Più blocchi, da soli, allungano soltanto** (ogni blocco aggiunge 20–30 mezzi turni di previsione necessaria, ma il finale resta una tabellina). Hanno senso solo dopo aver reso il finale non memorizzabile.
3. **Le regole che tolgono scelte o accorciano la partita non servono**: Luna, punti, percorso sulla base, Fuoco che si spegne (troppa fortuna), limiti di scatti molto bassi, Fuoco ovunque, Zona vietata, chiralità (patte), budget di scatti, stacco illimitato (patte).
4. **Quello che allarga davvero il finale sono le azioni sugli animali con più usi.** La profondità viene dal **numero di usi** (due a testa), non dal numero di tipi: con un solo uso a testa resta quella del Sonno (70% a k = 30 contro 69%), con due sale a 82–93%, con tre a 92–100%.
5. **«Ogni animale riceve un solo effetto» è utile solo insieme a un limite per giocatore.** Da solo, con una riserva condivisa, vince chi può usarla per primo (0–36% o 84–99% a chi inizia): non è un errore di calcolo, è la corsa alla prima occasione.
6. **Scegliere l'effetto dopo aver visto il totem non funziona se un effetto domina.** Con Sonno, Rabbia e Paura che toglie, la Paura batte le altre (chi inizia vince il 100% con F contro S, 99% contro A) e tutti scelgono la Paura: equilibrio puro in tutti i totem, scelta mai reale. Servirebbero effetti bilanciati a sasso-carta-forbici.

## Le candidate (5 blocchi, modello semplificato; ogni effetto monouso per giocatore, ogni animale un solo effetto)
| gioco | chi inizia vince | scelte per turno | profondità (chi vede 30 mezzi turni perde) | turni con ≤2 aperti | forme del finale con due aperti | mezzi turni giocati | stati |
|---|---|---|---|---|---|---|---|
| Sonno (oggi) | 56% | 9,2 | 69% | 49% | 350 | 9,3 | 109 mila |
| Rabbia due volte a testa (al posto del Sonno) | 49% | 11,6 | 82% | 34% | 1.900 | 13,1 | 0,5 mln |
| Sonno + Paura che toglie | 47% | 11,1 | 82% | 30% | 13.765 | 11,5 | 1,6 mln |
| **Sonno + Rabbia** | 55% | 10,3 | **93%** | 40% | **11.900** | 12,9 | 3,4 mln |
| Sonno + Rabbia + Paura che toglie | 46% | 11,5 | 92% | **23%** | **79.887** | 13,2 | 10,0 mln |
| Sonno + Rabbia + Paura che ruota di 3 | 54% | 11,2 | **100%** | 33% | 43.050 | 17,6 | 12,3 mln |

A 6 blocchi (modello senza il vincolo «un animale una volta»): Sonno 83% (k = 30) → Sonno + Rabbia 97%, scelte +22%, finale 40% → 32%; Sonno + Paura che toglie 84%, finale 23%.

## Modificatori leggeri, indipendenti dalle azioni (6 blocchi, Sonno)
| regola | effetto | costo |
|---|---|---|
| **Il Fuoco per ultimo** | sposta gli errori decisivi verso l'inizio (74% con ≥4 aperti contro 63%), annulla le conoscenze di oggi | −6% scelte, −17% stati |
| **Pedana** (la faccia davanti al Fuoco indica la testa che si allinea; la base si gira una volta) | +9% scelte, profondità invariata, 50% | ×6 stati, grafica |
| Limite di 3 scatti (Classico) | errori decisivi presto (78%), −4% scelte | 57% a chi inizia (partenze da riequilibrare) |
| Stacco di una testa, una volta a testa | +24% scelte, 49% | partita +14%, ×4 stati |

## Divertimento: cosa possiamo dire e cosa no
Proxy misurati: equilibrio, scelte per turno, finale non memorizzabile, partita lunga abbastanza (12–17 mezzi turni), tensione (la Rabbia permette di parare una minaccia, la Paura è un colpo che si prepara un turno prima).
Non misurabili in laboratorio: se le azioni si capiscono al volo, se il gioco «racconta» qualcosa (un animale che dorme, si arrabbia, scappa è un'immagine forte), la curva di apprendimento. Il rischio principale è la **confusione**: sei usi per partita sono troppi; **quattro (due a testa) sono il limite ragionevole**.

## Proposta
1. **Aggiungere la Rabbia al Sonno, monouso per giocatore, ogni animale un solo effetto per partita** (4 usi totali, 2 concetti): profondità 93%, finale 34 volte più grande (11.900 contro 350), equilibrio 55% (riequilibrabile con le partenze).
2. **Provare la Paura che toglie come terzo effetto solo dopo i primi test con persone**: è la più potente contro il finale meccanico (23% dei turni con ≤2 aperti) ma domina le altre e porta chi muove per secondo a un leggero vantaggio (46%); va ridimensionata prima (per esempio non vale sulle teste già allineate al Fuoco).
3. **Dopo, e solo dopo, Il Fuoco per ultimo e/o la pedana** come varianti opzionali; **più blocchi (7–8)** quando il finale non sarà più una tabellina.
4. **Il Maestro non sarà più perfetto**: con 3–30 milioni di stati non sta nel browser. Serve una ricerca limitata (alpha-beta con valutazione) e livelli di forza regolabili; è un vantaggio per la durata del gioco (non si «risolve»), ma è lavoro nuovo.

## Rischi e cose da fare prima di scrivere codice in app
- Le misure usano un modello semplificato (5 blocchi per le combinazioni più pesanti). Controllare a 6 blocchi con ricerca limitata, partendo dalle partite tra bot.
- Partenze equilibrate da rigenerare per ogni set di azioni.
- Interfaccia (cerchio degli spiriti), protocollo online, tutorial, immagini (animale arrabbiato).
- Test con persone: 10 partite a testa, confronto con il gioco attuale, domande su cosa si è capito e cosa è sembrato ripetitivo.
