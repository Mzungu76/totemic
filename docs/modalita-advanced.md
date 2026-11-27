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

## L'Aquila che si sposta dove vuole (proposta dell'utente)
L'Aquila (all'inizio la testa in cima) può inserirsi in qualsiasi posizione del totem tenendo il proprio orientamento; gli altri blocchi scorrono e i legami possono
spezzarsi. Solo se l'Aquila non è allineata. Misure (altezza 6; a 4 e 5 blocchi i valori sono simili):

| Regola | Esiti cambiati | Mezzi turni (Classico 32,5) | Mosse per turno (12,3) | Patte |
|---|---|---|---|---|
| **Una volta in tutta la partita** (condivisa), ovunque, solo se non allineata | 16,5% | 40,2 (+24%) | 16,6 | 0 |
| Come sopra, ma anche se allineata | 22,1% | 46,0 (+42%) | 17,4 | 0 |
| **Sempre, finché non è allineata** | – | – | – | **64%**: la partita può non finire |
| Sempre, ma deve incastrarsi (atterra allineata) | 0% | 32,5 | 13,6 | 0 |
| Sempre, ma gli allineamenti devono aumentare | 0% | 32,5 | 13,6 | 0 |
| Al più 2 volte in tutto (condivise) | 0% | 33,9 | 16,6 | 0 |
| Al più 3 volte in tutto (condivise) | 16,5% | 41,5 | 16,6 | 0 |
| Una volta a testa (2 in tutto) | 0% | 33,9 | 16,6 | 0 |

Lettura:
- **Parità**: con un numero *pari* di usi totali l'effetto sparisce (il secondo giocatore risponde con l'ultimo uso); con un numero *dispari* resta quello di una volta sola.
  Per questo «una volta, condivisa» funziona e «una volta a testa» no. Chi usa l'Aquila toglie davvero la possibilità all'avversario.
- Gli spostamenti che *guadagnano allineamento* non cambiano nessun esito: il valore sta negli spostamenti «di tempo», quelli che non allineano nulla.
- **Sempre** non è utilizzabile così com'è: i giocatori possono spostare l'Aquila avanti e indietro all'infinito. Le versioni che restano finite perdono tutto l'effetto.
- La condizione «solo se non allineata» abbassa gli esiti cambiati (22% → 16,5%) ma crea un gioco nel gioco: allineare l'Aquila diventa una difesa, perché la blocca.

## Gerarchia di influenza tra i pezzi (proposta dell'utente)
Orso → Bisonte → Puma → Lupo → Gufo (l'Aquila ne è fuori). Quando si ruota un gruppo che contiene un animale influente, si può (a scelta) ruotare **di 1 scatto**
anche il gruppo dell'animale influenzato, se la mossa è legale (nei limiti dell'allineamento). Tutti i movimenti restano in avanti: la partita resta finita.
Altezza 6 (a 5 blocchi i valori sono simili):

| Regola | Esiti cambiati | Scelte per turno (Classico 12,3) | Mezzi turni (32,5) | Chi muove vince (86,4%) |
|---|---|---|---|---|
| Trascina di 1 (a scelta) | 19,9% | 20,0 | 25,4 | 90,9% |
| Trascina dello stesso numero di scatti (a scelta) | 21,0% | 18,1 | 25,2 | 89,5% |
| A catena, ogni anello a scelta | 18,1% | 29,2 | 20,7 | 93,9% |
| Trascina di 1 (automatico) | 23,6% | 12,4 | 20,4 | 86,3% |
| Gerarchia tra vicini nel totem (orso, bisonte, lupo, puma, gufo) | 19,9% | 19,6 | 24,0 | 90,6% |

Lettura: l'influenza rende il gioco **più largo e più corto** (più scelte, partita più breve); l'albero di gioco non cresce (20^25 ≈ 10^33 contro 12^32 ≈ 10^35).
La versione a scelta alza il vantaggio di chi muove: servirebbero totem di partenza ribilanciati. L'ordine esatto della gerarchia conta poco.

## Influenza + Aquila insieme
Regole: influenza a scelta (orso → bisonte → puma → lupo → gufo, 1 scatto) e Aquila che si sposta dove vuole, una volta in tutta la partita (condivisa), solo se non allineata,
può spezzare legami, tiene l'orientamento. La gerarchia segue gli animali, non le posizioni (se l'Aquila si sposta gli altri animali restano nel loro ordine).

| Altezza 6 | Esiti cambiati vs Classico | Scelte per turno, percorso perfetto | Durata, percorso perfetto | Chi vince: mosse vincenti / mossa unica | Chi muove vince |
|---|---|---|---|---|---|
| Classico | – | 8,4 | 35,8 | 1,24 / 81% | 86,4% |
| Solo influenza (1 scatto) | 19,9% | 10,7 | 27,3 | 1,18 / 87% | 90,9% |
| Solo Aquila (una volta) | 16,5% | 9,6 | 43,6 | 1,25 / 81% | 88,3% |
| **Influenza di 1 + Aquila** | 19,5% | 13,2 | 34,2 | 1,24 / 82% | 91,6% |
| Influenza dello stesso numero + Aquila | 20,7% | 12,3 | 33,4 | 1,27 / 80% | 90,5% |

Come si sommano: l'Aquila cambia ancora il 12,6% degli esiti rispetto alla sola influenza, e l'influenza il 17,9% rispetto alla sola Aquila; non sono additivi (molti totem
sono già cambiati da una delle due). L'influenza accorcia, l'Aquila allunga: insieme la durata resta quella del Classico. Albero di gioco (scelte^durata sul percorso perfetto):
≈10^33 Classico, ≈10^28 solo influenza, ≈10^43 solo Aquila, ≈10^38 insieme. Il vantaggio di chi muove sale a ≈92%: servono partenze ribilanciate.

## Un'azione unica per animale (una volta, condivisa, solo se la testa non è allineata)
`scripts/lab/animalLab.ts`. Azioni: Orso «Abbraccio» (trascina il gruppo sopra o sotto), Bisonte «Carica» (spinge sé e tutto ciò che sta sopra), Lupo «Branco» (dopo la propria rotazione
ruota di 1 un altro gruppo), Puma «Balzo» (salta il primo allineamento), Gufo «Veglia» (passa il turno), Aquila «Volo» (come definito). Altezza 6:

| Azione | Esiti cambiati | Chi muove vince (86,4%) | Mezzi turni (32,5) | Scelte alla partenza (12,3) |
|---|---|---|---|---|
| Orso · Abbraccio | 17,6% | 87,2% | 31,4 | 14,2 |
| Bisonte · Carica | 14,0% | 87,6% | 31,2 | 14,5 |
| Lupo · Branco | 9,6% | 95,9% | 21,8 | 45,0 |
| Puma · Balzo | 13,1% | 86,8% | 38,6 | 13,5 |
| Gufo · Veglia | 18,6% | 86,8% | 33,6 | 13,1 |
| Aquila · Volo | 16,5% | 88,3% | 40,2 | 16,6 |
| Tutte e sei insieme | 15,7% | 96,9% | 32,3 | 55,1 |

Saturazione (altezza 5, tutte le combinazioni): 1 azione in gioco → esiti cambiati 15,6% in media; 2 → 17,5%; 3 → 18,0%; tutte → 16,5%. Chi muove vince: 88% → 91% → 93% → 96%.
Le azioni a scatto condiviso agiscono quasi tutte da **tempo** (cambiano chi ha l'iniziativa) e sono in parte intercambiabili: più azioni = molte più scelte (fino a 55 alla partenza)
ma lo stesso ordine di effetto. Il «Branco» del Lupo è il caso peggiore: 45 scelte, 9,6% di esiti cambiati.

## Blocco a scelta (`scripts/lab/lockLab.ts`)
Dopo la rotazione, se la testa si allinea, chi ha mosso decide **a fine turno** se bloccare il legame. Solutore retrogrado esatto (pareggi inclusi).
- **Variante «scelta» pura**: l'allineamento non bloccato resta libero e il gruppo può ruotare via → **100% di patte** (a ogni altezza). Chi sta perdendo non blocca mai: nessuno è obbligato a fare progressi.
- **Variante «fermo»**: l'allineamento non bloccato resta ma **congela** i due gruppi (nessuno dei due può più ruotare); chi non ha mosse perde. Le mosse restano irreversibili (niente patte).

| Altezza | Chi inizia vince (Classico → fermo) | Esiti cambiati | Mezzi turni (Classico → fermo) | Mosse per turno (Classico → fermo) |
|---|---|---|---|---|
| 3 | 45,6% → 40,0% | 50,4% | 14,2 → 12,2 | 3,0 → 4,1 (alla partenza) |
| 4 | 48,7% → 44,5% | 50,4% | 19,4 → 16,6 | 3,6 → 5,0 |
| 5 | 50,8% → 49,6% | 50,8% | 27,0 → 20,0 | 9,97 → 11,88 (media in partita) |
| 6 | 53,2% → 53,5% | 50,5% | 37,6 → 26,0 | 11,80 → 13,90 |

Circa metà degli esiti cambia (=indipendente dal Classico): è un gioco davvero diverso, ma più corto e con +18% di mosse per turno.

### Variante «rinvio» (blocco rimandabile)
Come «fermo», ma i due gruppi allineati e non bloccati restano congelati **finché qualcuno spende un turno per bloccarli** (chiunque, anche l'avversario). Si vince ancora allineando tutto (obiettivo Makoka invariato).
Esiti cambiati rispetto al Classico: 48,7% / 49,3% / 49,8% (alt. 4/5/6); chi inizia vince 48,0 / 52,8 / 55,5%; mezzi turni 21,0 / 25,9 / 33,8 (Classico 19,4 / 27,0 / 37,6); niente patte.

## Movimenti permanenti per animale (`scripts/lab/moveLab.ts`)
Regole simulate (facoltative, alternative alla mossa normale; Aquila/Gufo si muovono solo se la loro testa non è allineata): Aquila scende di quanti posti vuole; Gufo di un posto (su o giù); Puma «Balzo» (oltre il primo allineamento); Lupo antiorario di 1;
Orso fa ruotare un altro gruppo fino a far guardare l'animale scelto opposto alla faccia dell'Orso; Bisonte ruota di 1 il solo blocco sopra o sotto (lo stacca). Solutore retrogrado esatto, altezza 6, ordine standard (Orso>Bisonte>Lupo>Puma>Gufo>Aquila).

| Variante | Chi inizia vince (1ª mossa a 1 scatto) | Patte | Esiti cambiati | Mezzi turni | Mosse alla partenza |
|---|---|---|---|---|---|
| Classico | 53,2% | 0% | – | 37,6 | 12,3 |
| + Aquila | 45,2% | 0% | 37,1% | 79,5 | 16,6 |
| + Gufo (su e giù) | 22,6% | 62,8% | 62,8% | 29,4 | 13,8 |
| + Puma Balzo permanente | 22,5% | 63,0% | 63,0% | 29,2 | 13,8 |
| + Lupo antiorario permanente | 0,6% | 99,3% | 99,3% | 10,8 | 13,3 |
| + Bisonte permanente | 1,0% | 99,0% | 99,2% | 20,1 | 14,3 |
| + Orso (come definito) | 53,2% | 0% | **0%** | 37,6 | 14,0 |

Lezioni: le azioni **reversibili e permanenti** (Gufo ±1, Puma, Lupo antiorario, Bisonte) creano cicli → patte. L'Orso come definito è **ridondante** (muove un altro gruppo di quanto già permesso dalla mossa normale).

Versioni «riparate»: Gufo solo verso l'alto; Puma solo fino al secondo allineamento; Lupo, Bisonte e Orso (libero di scavalcare gli arresti) una volta per partita, condivisi.

| Variante | Chi inizia vince | Esiti cambiati | Mezzi turni | Mosse alla partenza |
|---|---|---|---|---|
| + Gufo su | 52,1% | 25,9% | 41,1 | 13,1 |
| + Puma esatto | 53,2% | 0% | 37,6 | 12,9 |
| + Lupo 1 volta | 53,2% | 0% | 39,5 | 13,3 |
| + Bisonte 1 volta | 50,5% | 44,8% | 50,0 | 14,3 |
| + Orso libero 1 volta | 50,7% | 24,4% | 41,5 | 15,9 |
| **Tutte riparate** | 40,2% | 48,3% | 104,5 | 24,4 |
| Tutte riparate senza Aquila | 44,6% | 46,7% | 59,5 | 20,2 |

Scansione di tutte le 720 disposizioni iniziali (Aquila e Gufo ovunque, terra in qualunque ordine): chi inizia vince tra 38,5% e 47,8% (mai ≥ 50% con 1ª mossa a 1 scatto), mezzi turni da 57 a 179. Le più equilibrate hanno l'Aquila alla base (di fatto inattiva).

## Azioni monouso per animale, versione 2 (`scripts/lab/onceLab.ts`)
Ogni azione una volta per partita (condivisa), solo se la testa dell'animale non è allineata, alternativa alla mossa normale. Aquila: scende quanto vuole. Gufo: ±1 posto. Puma: Balzo (oltre il primo allineamento).
Orso: **elimina** un animale a scelta (anche allineato). Bisonte: muove da solo un altro blocco a scelta (lo stacca), fino al primo allineamento. Lupo: muove di 1 (±) il blocco sopra o sotto, da solo.
Grafo aciclico (niente patte). Altezza 6, ordine standard, campione di 200 partenze (±3,5 punti).

| Variante | Chi inizia vince (1ª mossa a 1 scatto) | Esiti cambiati | Mezzi turni | Mosse alla partenza |
|---|---|---|---|---|
| Classico | 56,5% | – | 39,2 | 12,5 |
| + Aquila | 53,0% | 41,5% | 50,4 | 17,1 |
| + Orso (elimina) | 54,5% | 41,0% | 37,4 | 16,7 |
| + Gufo | 49,0% | 31,5% | 44,5 | 14,0 |
| + Puma | 52,0% | 23,5% | 45,4 | 13,9 |
| + Lupo | 52,0% | 19,5% | 46,5 | 15,4 |
| + Bisonte | 44,0% | 18,5% | 42,6 | 21,4 |
| Solo uccelli | 52,5% | 35,0% | 54,0 | 18,6 |
| Solo terra | 41,0% | 49,5% | 57,3 | 30,0 |
| Tutte senza Orso | 33,5% | 49,0% | 78,1 | 31,9 |
| Tutte senza Aquila | 42,0% | 46,5% | 63,4 | 31,5 |
| **Tutte** | 41,0% | 49,5% | 72,9 | 36,1 |

50% di esiti cambiati = esito indipendente dal Classico (saturazione). Stati raggiunti con tutte le azioni: 10,7 milioni su 200 partenze.

### Misura di profondità (onceLab con SKILL=1, altezza 6, 100 partenze)
Il giocatore perfetto contro uno che vede k mezzi turni e per il resto gioca a caso (media sui due lati): Classico 100% fino a k=8, 99% a k=12, 93% a k=20; tutte le azioni 100% fino a k=8, 99% a k=12 e k=20.
Mosse vincenti per turno vinto: Classico 1,36 su 6,7; tutte le azioni 1,60 su 10,3 (20% → 16% di mosse buone). Entrambi i giochi richiedono calcolo profondo e nessuna scorciatoia euristica semplice.

## Decisione (2026-11-27)
Nessuna modalità Advanced per ora. Criterio fissato dal proprietario: **si cambia il gioco solo se si aumentano esponenzialmente le variabili mantenendo la stessa semplicità del Classico**.
Tutte le varianti provate (azioni monouso, blocco a scelta, movimenti permanenti, influenza, spostamenti verticali) aumentano le scelte ma anche le regole da imparare, e la profondità reale cresce poco (vedi misure sopra).
Il Classico resta invariato. I laboratori in `scripts/lab/` restano come archivio di ricerca; qualunque nuova idea va confrontata con questo criterio e con le stesse metriche (esiti cambiati, patte, scelte, mosse buone, profondità).

## Totem smontato (`scripts/lab/mountLab.ts`)
Si parte senza blocchi; a ogni turno si ruota (regole classiche) oppure si monta un pezzo con la rotazione voluta, non già allineato (col blocco sotto o, il primo, col Fuoco). Vince chi allinea l'ultimo legame a totem completo.
Esito esatto (altezze 3–6): **dal totem vuoto chi inizia PERDE sempre**, con gioco perfetto in soli 2N mezzi turni (12 a 6 blocchi, Classico 38); 5 mosse alla partenza, nessuna vincente.
Ramificazione media: 12,3 (montaggio in cima) / 15,6 (ovunque) contro 11,7 del Classico; stati totali 55.986 (stesso spazio di orientamenti del Classico); mosse vincenti per turno vinto 1,83 su 9,2.
Con j pezzi già montati (senza allineamenti) chi inizia vince: j=1 100%, j=2 80%, j=3 84%, j=4 84,6%, j=5 86,1%, quindi molto sbilanciato (serve pie rule).
Conclusione: il montaggio è una risorsa di tempo (parità) condivisa e irreversibile; non amplia lo spazio degli stati né la lunghezza: non soddisfa il criterio.

## Altre dinamiche provate (`tiltLab.ts`, `ownLab.ts`; altezza 6 salvo dove indicato)
| Idea | Chi inizia vince | Esiti cambiati | Mezzi turni (Classico 39) | Ramificazione (Classico 11,8) |
|---|---|---|---|---|
| Blocco sdraiato + rialzabile, una volta (alt. 5) | 48% | **0%** | 37 (Classico 27) | 10,2 (10,0) |
| Blocco sdraiato permanente (alt. 5) | 36% | 56% | 27 | 8,3 |
| Trascinamento (il gruppo sopra segue di 1) | 51% | 47% | **20** | 11,7 |
| Trascinamento di metà scatti | 52% | 52% | 20 | 11,7 |
| Massimo 4 / 3 / 2 / 1 scatti | 57 / 64 / 63 / 75% | 51 / 47 / 51 / 44% | 38 / 33 / 30 / 38 | 11,4 / 10,4 / 8,3 / 5,0 |
| Blocchi propri (asimmetrico), 10 schemi | 5–99% | 46–59% | 7–19 | 5,9–6,8 |

Lezioni: lo sdraiare/rialzare è una coppia di tempi che l'avversario annulla (esiti identici al Classico); trascinamento, limiti di scatti e blocchi propri cambiano il gioco ma lo accorciano e riducono le scelte; lo spazio degli stati resta 6^N.

## Sonno (`scripts/lab/sleepLab.ts`)
Una volta per partita e per giocatore si addormenta un animale (a scelta, anche allineato): congelato (non ruota), non partecipa agli allineamenti (i vicini lo scavalcano); si risveglia a inizio turno dell'attivatore (dorme solo durante la mossa dell'avversario) o a fine turno (dorme anche durante la sua mossa successiva).
«alt»: addormentare sostituisce la rotazione; «comb»: si addormenta e si ruota nello stesso turno. Altezza 6, 150 partenze (±4 punti), 1ª mossa a 1 scatto.

| Variante | Chi inizia vince | Esiti cambiati | Mezzi turni | Mosse alla partenza | Ramificazione | Mosse vincenti per turno vinto |
|---|---|---|---|---|---|---|
| Classico | 55,3% | – | 38,6 | 12,3 | 11,8 | 1,23 su 8,3 |
| alt / inizio | 52,7% | 46,7% | 41,6 | 18,3 | 11,2 | 1,64 su 13,4 |
| alt / fine | 56,0% | 47,3% | 40,9 | 18,3 | 10,6 | 1,70 su 13,6 |
| comb / inizio | 50,0% | 46,7% | 37,9 | 74,7 | 17,8 | 2,40 su 52,0 |
| comb / fine | 52,0% | 44,7% | 33,3 | 74,7 | 14,5 | 2,10 su 53,0 |

Albero (ramificazione^lunghezza): Classico ≈ 10^41; alt/inizio ≈ 10^44; comb/inizio ≈ 10^47; comb/fine ≈ 10^39. Stati 16–29 volte quelli del Classico.
Nota di modello, verificata con un esempio concreto (N=4, o=[0,1,1,3]: i blocchi 1 e 2 sono incollati, stesso orientamento 1): se il blocco2 dorme, il blocco1 diventa un gruppo a sé (il blocco2 è invisibile come confine) e può ruotare da solo; ruotandolo di 2 scatti si ottiene o=[0,3,1,3] col blocco2 ancora fermo a 1. Al risveglio il legame 1↔2 risulta **rotto** (3≠1), pur essendo nato prima del sonno.
Il Sonno è quindi l'unica regola fra tutte quelle provate che permette di **sciogliere un legame già incollato**, cosa che il Classico considera permanente per definizione («due blocchi allineati diventano solidali per sempre»). È una scelta di design aperta: tenerla (dà al Sonno un uso tattico in più, annullare un errore o disturbare una struttura dell'avversario) oppure evitarla congelando l'INTERO gruppo incollato dell'animale, non il solo animale.

## Quanto serve per un gioco «decisamente profondo» e cosa romperebbe
Il numero che conta non è l'albero delle mosse (che per il Classico è già enorme, circa 10^41) ma le **posizioni distinte**: il Classico ne ha circa 6^6 ≈ 4,7×10^4 (risolvibile in un istante). Riferimenti noti: Forza 4 ≈ 10^13 (risolto), Dama ≈ 10^20 (risolta nel 2007 dopo anni di calcolo), Scacchi ≈ 10^44 (non risolti), Othello ≈ 10^28 (non risolto in pratica).

### `scripts/lab/treeLab.ts`: generalizzazione da colonna a ALBERO
Stessa regola del Classico (incollato = stesso orientamento del genitore; una mossa ruota un sottoalbero connesso di 1..max scatti, max = minimo tra gli scatti per il genitore e quelli per OGNI ramo ancora aperto). Degenera esattamente nel Classico se l'albero è una catena: verificato bit per bit (N=6: 53,2% / 37,6 mezzi turni / ramificazione 11,80 / 46.655 stati, identici ai valori del Classico). Nessun collasso con la ramificazione:

| Forma (N blocchi) | Chi inizia vince | Mezzi turni | Ramificazione media | Stati |
|---|---|---|---|---|
| Catena, N=6 (Classico) | 53,2% | 37,6 | 11,80 | 46.655 |
| Catena, N=7 | 55,4% | 50,7 | 13,63 | 279.935 |
| Catena, N=8 | 57,5% | 66,5 | 15,47 | 1.679.615 |
| Y (tronco 3 + 2 rami di 2), N=7 | 53,1% | 45,5 | 14,26 | 279.935 |
| 3 rami di 2 dal tronco, N=7 | 52,8% | 32,6 | 14,66 | 279.935 |

La ramificazione cresce **con il numero di blocchi** (≈ 2·N), quasi indipendentemente dalla forma; a parità di N, più rami = partite **più corte** (i fronti si chiudono prima), una catena unica = partite più lunghe. Le posizioni raggiunte sono sempre ≈ 6^N − 1: la forma (catena o albero) non cambia la grandezza dello spazio, la cambia solo il numero di blocchi N.

### La soglia, in numero di blocchi
Per restare con blocchi a 6 orientamenti (quelli di oggi): 6^N ≥ 10^20 richiede **N ≥ 26**. Cambiando anche la forma del blocco (24 orientamenti, come le rotazioni di un dado, invece di 6 facce rivolte al Fuoco) bastano **N ≥ 15**. Per un traguardo meno estremo ma già "serio" (livello Forza 4, 10^13): bastano N ≥ 17 con i blocchi attuali.

| Obiettivo | Alfabeto per blocco | Blocchi necessari | Posizioni |
|---|---|---|---|
| 10^13 (Forza 4) | 6 (attuale) | 17 | 1,7×10^13 |
| 10^20 (Dama) | 6 (attuale) | 26 | 1,7×10^20 |
| 10^20 (Dama) | 10 | 20 | 1,0×10^20 |
| 10^20 (Dama) | 24 (dado) | 15 | 5,0×10^20 |

### Il limite che nessuna regola furba evita
È un conteggio, non una questione di regole: con un alfabeto per blocco di 6 valori, le posizioni distinte sono sempre ≈ 6^N. Nessuna nuova azione (sonno, salti, scambi) cambia questo numero, perché aggiunge solo stati temporanei (chi dorme, chi ha già usato l'azione), non nuove configurazioni permanenti del totem. Per salire di ordini di grandezza serve **più blocchi o più orientamenti per blocco** — è l'unica leva che sposta davvero l'esponente.

### Attenzione a non ingannarsi: totem indipendenti vs un unico totem connesso
Mettere più totem separati (es. 5 totem da 6 blocchi) darebbe 6^30 posizioni "sulla carta", ma se sono indipendenti il gioco si scompone (teoria di Sprague-Grundy): un esperto valuta ogni totem per conto suo e li combina, e il gioco "sembra" grande ma si gioca a pezzi, perdendo la profondità reale che cerchiamo. Un **unico albero connesso** non si scompone così: i rami condividono gli stessi vincoli di "minimo scatti" lungo il percorso verso il tronco, quindi la scelta su un ramo influenza gli altri. `treeLab.ts` implementa questa versione connessa, non quella scomponibile.

**Il prezzo è reale**: arrivare a 10^20 significa un totem di 15–26 blocchi, non più i 3–6 di oggi. Non è una regola che si "rompe" a parole, è l'identità fisica dell'oggetto che cambia.

## Allineamento solo a distanza 1 (`scripts/lab/distLab.ts`)
Regola: una mossa può ancora avvicinare un gruppo di 1..max scatti, ma se max>1 (l'aggancio più vicino è a più di una rotazione) non si può scegliere lo scatto che lo chiuderebbe: bisogna prima avvicinarsi, poi chiudere con una mossa separata quando la distanza è scesa a 1. Nessun nuovo stato (stesso spazio 6^N, è un sottoinsieme delle mosse del Classico, quindi resta un grafo aciclico: verificato, 0 patte e 0 stati senza mosse legali a ogni altezza).

| Altezza | Chi inizia vince (Classico → nuova) | Esiti cambiati | Mezzi turni (Classico → nuova) | Mosse alla partenza (Classico → nuova) | Ramificazione (Classico → nuova) | Mosse buone per turno vinto |
|---|---|---|---|---|---|---|
| 3 | 45,6% → 52,0% | 54,4% | 14,2 → 15,9 | 7,4 → 5,3 | 6,33 → 4,56 | 1,08 su 5,1 → 1,12 su 3,5 |
| 4 | 48,7% → 57,2% | – | 19,4 → 22,0 | 8,8 → 6,3 | 8,14 → 5,84 | 1,15 su 6,0 → 1,21 su 4,3 |
| 5 | 50,8% → 60,0% | 51,6% | 27,0 → 30,6 | 10,4 → 7,5 | 9,97 → 7,14 | 1,20 su 7,0 → 1,25 su 5,0 |
| 6 | 53,2% → 62,7% | 50,2% | 37,6 → 42,9 | 12,3 → 8,8 | 11,80 → 8,44 | 1,22 su 8,2 → 1,27 su 5,9 |

Esito: è un gioco diverso (50% di esiti cambiati) e **più lungo** (+14% di mezzi turni a 6 blocchi), ma con **meno scelte** (ramificazione −28%) e una proporzione **più alta** di mosse vincenti sul totale (21% contro 15% del Classico): è più facile trovare per caso la mossa giusta, quindi meno profondo, non più. Peggiora anche l'equilibrio (chi inizia arriva al 62,7%, richiederebbe nuove partenze bilanciate).
Lezione: imporre un "avvicinamento forzato" toglie proprio le mosse che aprivano più strade (i blocchi di scatti ampi, che oggi permettono di scegliere fra molte chiusure diverse), quindi va nella direzione opposta a quella cercata.

### Sonno: due animali addormentati insieme (`scripts/lab/sleep2Lab.ts`, altezza 6, 150 partenze)
Se si permette di rispondere subito (attivare il proprio sonno mentre l'animale dell'avversario dorme), le due azioni si annullano a coppie:

| Variante | Chi inizia vince | Esiti cambiati | Mezzi turni | Ramificazione |
|---|---|---|---|---|
| Classico | 55,3% | – | 38,6 | 11,8 |
| Un solo sonno alla volta / risveglio a inizio | 52,7% | 46,7% | 41,6 | 11,2 |
| **Due sonni insieme / risveglio a inizio** | 55,3% | **0,0%** | 40,6 | 13,0 |
| Un solo sonno alla volta / risveglio a fine | 56,0% | 47,3% | 40,9 | 10,6 |
| Due sonni insieme / risveglio a fine | 58,0% | 33,3% | 42,0 | 9,8 |

Con la risposta immediata a «inizio» gli esiti restano identici al Classico (strategia di accoppiamento: chi risponde ripristina la parità). Regola da tenere: finché un animale dorme nessuno può addormentarne un altro.
Vittoria: un animale addormentato conta con la sua orientazione reale; il totem è finito quando tutti i blocchi sono allineati, anche se uno dorme; un animale addormentato non allineato impedisce di finire (è il modo di negare la vittoria).

### Nota (app): chi non ha mosse salta il turno
Nelle misure di laboratorio (`sleepLab.ts` e successivi) chi non aveva mosse perdeva. Nell'app, per scelta, **salta il turno**: l'animale che dorme si sveglia e muove ancora chi ha appena mosso. Il caso è raro (si verifica solo se si addormenta l'ultimo animale non allineato quando tutti gli altri sono già allineati) e non cambia le conclusioni delle misure.

### Regola del Sonno nell'app: il dormiente non esiste; ogni animale una sola volta
Definizione (dal proprietario): la testa che dorme è **come se non esistesse**. Le teste si allineano con quella sotto di loro (la base con il Fuoco); se dorme la base, la testa appena sopra **non ha nulla sotto** (nemmeno il Fuoco) e si muove come al solito, da sola o con le teste allineate a lei, ma non può fare un giro intero (massimo 5 scatti: sei scatti sarebbero restare ferma, cioè un passaggio gratis). Un sonno a testa, ma **un animale si addormenta una sola volta per partita** (da chiunque): con un sonno a testa libero il secondo poteva rispondere con lo stesso metodo e riportare tutto come prima; non potendo riaddormentare lo stesso animale, l'effetto resta.

Misure (`sleepLab.ts`, altezza 6, 150 partenze, risveglio a inizio turno; `WALL=muro` = regola dell'app, `NOREPEAT=1` = ogni animale una volta, `SHARED=1` = un solo sonno per partita):

| Regola del dormiente | Sonni | Chi inizia vince | Esiti cambiati | Mezzi turni | Mosse vincenti per turno vinto |
|---|---|---|---|---|---|
| Trasparente (scavalcato, il Fuoco è sotto) | uno a testa | 52,7% | 46,7% | 41,6 | 1,64 su 13,4 |
| Trasparente | uno solo | 49,3% | 59,3% | 44,9 | 1,29 su 9,6 |
| Muro (come se non esistesse, nulla sotto) | uno a testa | 48,7% | 22,7% | 44,2 | 1,58 su 13,8 |
| **Muro, ogni animale una volta (app)** | **uno a testa** | **48,7%** | **49,3%** | 48,9 | 1,28 su 11,4 |
| Muro | uno solo, condiviso | 50,0% | 52,0% | 50,6 | 1,25 su 9,8 |
| Congela e non si allinea (PR #17, scartata) | uno a testa | 54,0% | 54,7% | 37,0 | 1,80 su 13,8 |
| Congela e non si allinea | uno solo | 49,3% | 60,7% | 40,0 | 1,43 su 9,3 |

Il divieto di riaddormentare lo stesso animale riporta l'effetto del «muro» da 22,7% a 49,3% degli esiti cambiati, quasi come con un solo sonno condiviso (52,0%), lasciando a ciascuno il suo sonno. Le partite durano un po' di più (48,9 mezzi turni contro 38,6). Il risveglio a fine turno non si usa.

### Nota (app): chi non ha mosse salta il turno
Nelle misure di laboratorio (`sleepLab.ts` e successivi) chi non aveva mosse perdeva. Nell'app, per scelta, **salta il turno**: l'animale che dorme si sveglia e muove ancora chi ha appena mosso. Il caso è raro (si verifica solo se si addormenta l'ultimo animale non allineato quando tutti gli altri sono già allineati) e non cambia le conclusioni delle misure.

### Regola del Sonno nell'app: il dormiente non esiste, un solo sonno per partita
Definizione (dal proprietario): la testa che dorme è **come se non esistesse**. Le teste si allineano con quella sotto di loro (la base con il Fuoco); se dorme la base, la testa appena sopra **non ha nulla sotto** (nemmeno il Fuoco) e si muove come al solito, da sola o con le teste allineate a lei, ma non può fare un giro intero (massimo 5 scatti: sei scatti sarebbero restare ferma, cioè un passaggio gratis). Un solo sonno **per partita** (per tutti: chi lo usa per primo lo consuma), perché con un sonno a testa il secondo può rispondere con il suo e riportare tutto come prima.

Misure (`sleepLab.ts`, altezza 6, 150 partenze, risveglio a inizio turno; `WALL=muro` = regola dell'app, `SHARED=1` = un solo sonno):

| Regola del dormiente | Sonni | Chi inizia vince | Esiti cambiati | Mezzi turni | Mosse vincenti per turno vinto |
|---|---|---|---|---|---|
| Trasparente (scavalcato, il Fuoco è sotto) | uno a testa | 52,7% | 46,7% | 41,6 | 1,64 su 13,4 |
| Trasparente | uno solo | 49,3% | 59,3% | 44,9 | 1,29 su 9,6 |
| **Muro (come se non esistesse, nulla sotto)** | uno a testa | 48,7% | 22,7% | 44,2 | 1,58 su 13,8 |
| **Muro (app)** | **uno solo** | **50,0%** | **52,0%** | 50,6 | 1,25 su 9,8 |
| Congela e non si allinea (PR #17, scartata) | uno a testa | 54,0% | 54,7% | 37,0 | 1,80 su 13,8 |
| Congela e non si allinea | uno solo | 49,3% | 60,7% | 40,0 | 1,43 su 9,3 |

Con un sonno a testa il «muro» cambia solo il 22,7% degli esiti (le due mosse libere si annullano); con un solo sonno per partita ne cambia il 52,0%, con equilibrio 50 e 50. Le partite durano un po' di più (50,6 mezzi turni contro 38,6). Il risveglio a fine turno non si usa.

### Nota (app): chi non ha mosse salta il turno
Nelle misure di laboratorio (`sleepLab.ts` e successivi) chi non aveva mosse perdeva. Nell'app, per scelta, **salta il turno**: l'animale che dorme si sveglia e muove ancora chi ha appena mosso. Il caso è raro (si verifica solo se si addormenta l'ultimo animale non allineato quando tutti gli altri sono già allineati) e non cambia le conclusioni delle misure.

### Regola del Sonno nell'app: congela il gruppo e non si allinea
Nelle prime misure (`sleepLab.ts` senza `WALL`) l'animale che dorme era trasparente: i vicini lo scavalcavano e potevano allinearsi attraverso di lui (anche al Fuoco), con effetti ingannevoli. Provato poi come «muro» (nessun limite dal basso per il gruppo sopra: 23% di esiti cambiati, ma un giro quasi completo gratis). Regola dell'app (`src/domain/interlock/sleep.ts`, `WALL=1`):
- chi dorme resta fermo **con tutto il gruppo di blocchi incollati a lui**;
- **non si allinea con nessuno**: un gruppo vicino a lui (o incollato a lui) non può raggiungere il suo orientamento e si ferma un passo prima (a un solo scatto da lui: resta bloccato);
- niente allineamento attraverso di lui (il Fuoco compreso); gli altri limiti sono quelli del Classico;
- finché dorme nessuno può chiudere il totem (l'ultimo gruppo da allineare confina sempre con chi dorme): è anche uno scudo contro una chiusura imminente.

Misure (`WALL=1 npx tsx scripts/lab/sleepLab.ts 6 150`, altezza 6, 150 partenze; ogni giocatore una volta, risveglio a inizio turno):

| Variante | Chi inizia vince | Esiti cambiati | Mezzi turni | Ramificazione | Mosse vincenti per turno vinto |
|---|---|---|---|---|---|
| Classico | 55,3% | – | 38,6 | 11,8 | 1,23 su 8,3 |
| Sonno trasparente | 52,7% | 46,7% | 41,6 | 11,2 | 1,64 su 13,4 |
| Sonno «muro» (scartato) | 48,7% | 22,7% | 44,2 | 12,4 | 1,58 su 13,8 |
| **Sonno congela e non si allinea (app)** | 54,0% | **54,7%** | 37,0 | 10,0 | 1,80 su 13,8 |

Il sonno cambia più della metà degli esiti, non allunga la partita e resta equilibrato; è più chiaro del trasparente (niente allineamenti che appaiono e poi si rompono). Il risveglio a fine turno non si usa.

### Nota (app): chi non ha mosse salta il turno
Nelle misure di laboratorio (`sleepLab.ts` e successivi) chi non aveva mosse perdeva. Nell'app, per scelta, **salta il turno**: l'animale che dorme si sveglia e muove ancora chi ha appena mosso. Il caso è raro (si verifica solo se si addormenta l'ultimo animale non allineato quando tutti gli altri sono già allineati) e non cambia le conclusioni delle misure.

### Sonno come «muro» (regola dell'app)
Nelle prime misure (`sleepLab.ts` senza `WALL`) l'animale che dorme era trasparente: i vicini lo scavalcavano e potevano allinearsi attraverso di lui (anche al Fuoco), con effetti ingannevoli. Nell'app (`src/domain/interlock/sleep.ts`) è un **muro**: divide il totem in due parti che non si toccano; sotto di lui c'è il Fuoco, sopra di lui nessun limite dal basso e nessun allineamento «attraverso». Misura con `WALL=1 npx tsx scripts/lab/sleepLab.ts 6 150` (altezza 6, 150 partenze):

| Variante | Chi inizia vince | Esiti cambiati | Mezzi turni | Ramificazione | Mosse vincenti per turno vinto |
|---|---|---|---|---|---|
| Classico | 55,3% | – | 38,6 | 11,8 | 1,23 su 8,3 |
| Sonno trasparente, risveglio a inizio | 52,7% | 46,7% | 41,6 | 11,2 | 1,64 su 13,4 |
| **Sonno muro, risveglio a inizio (app)** | 48,7% | **22,7%** | 44,2 | 12,4 | 1,58 su 13,8 |
| Sonno muro, risveglio a fine | 55,3% | 0,0% | 49,7 | 12,1 | 2,08 su 13,3 |

Con il muro il sonno è più chiaro (niente allineamenti che appaiono e poi si rompono) ma cambia meno gli esiti (circa 23% invece di 47%): resta un'azione tattica reale, meno incisiva. Il risveglio a fine turno non cambia gli esiti (0%) e non si usa.


## Divieto di "2 soli collegamenti mancanti" (misure, regole classiche, 6 blocchi)

Script: `scripts/lab/forbidLab.ts` (arg: altezza, lista di K; `SKILL=1`, `DYN=1`, `TABLE=1`). Una mossa che lascia esattamente K collegamenti aperti è vietata, salvo non ce ne siano altre.

| Variante | 1° vince | Esiti cambiati | Plies | Quota del finale con 2 aperti |
|---|---|---|---|---|
| Classico | 53,2% | 0% | 37,6 | 23% |
| vieta 2 aperti | 52,5% | 47% | 34,3 | 6% (ma 57% a 3 aperti) |
| vieta 3 aperti | 51,9% | 48% | 38,8 | 10% (80% a 4+ aperti) |

Lettura: vietare 2 sposta l'"inseguimento" a 3 aperti; vietare 3 lo ritarda molto di più. Non applicato al gioco.
