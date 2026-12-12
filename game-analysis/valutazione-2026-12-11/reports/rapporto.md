# VALUTAZIONE INDIPENDENTE DEL GIOCO – RAPPORTO SCIENTIFICO E COMPARATIVO

## 1. Copertina e identificazione del progetto

| | |
|---|---|
| **Gioco** | MAKOKA (nel repository: progetto «totemic», pacchetto `totem-game` 0.1.0) |
| **Autore** | D. Mansetti (© 2026) |
| **Repository** | `mzungu76/totemic`, ramo analizzato `mzu/dazzling-euler-b5v71e`, identico a `main` (commit `94ddb89`, 11/12/2026) |
| **Versione delle regole** | Regolamento ufficiale v1.1 (`public/regolamento/index.html`) + Balzo (in `docs/versioni.md` datato «12/12/2026», già nel codice); protocollo online 12 (`rules: 'balzo'`) |
| **Formato valutato** | Tre Lune (al meglio di tre) e Scintilla (una Luna), 4, 5 e 6 teste; la partita che conta per la classifica è Tre Lune a 6 teste |
| **Data del rapporto** | 11 dicembre 2026 |
| **Laboratorio** | Valutazione indipendente; nessuna modifica al codice del gioco, nessun commit, nessun push. Tutto il materiale è in `game-analysis/valutazione-2026-12-11/` |

**Come leggere il rapporto.** Ogni risultato porta tra parentesi quadre la sua classe di evidenza (§ 27 del mandato):
**[A]** dimostrato (esplorazione completa verificata), **[B]** computazionale (esplorazione automatica con limiti dichiarati),
**[C]** statistico (simulazioni), **[D]** ipotesi, **[E]** valutazione soggettiva dell'analista. I termini tecnici sono spiegati la prima volta
che compaiono; le sezioni marcate «Per l'autore» riassumono in linguaggio piano.

---

## 2. Sintesi esecutiva

**Che cosa è stato fatto.** Ho letto codice, regolamento e storia del progetto; ho scritto da zero un motore indipendente in C++ e l'ho
confrontato con quello del gioco su **81 518 stati e 1 077 460 mosse legali: zero differenze** [B]. Con quel motore ho costruito un
**solutore esatto** che, a 4 teste, calcola il valore perfetto di ogni posizione della partita intera (Tre Lune, gettoni, Volo, Balzo);
sette agenti artificiali (da casuale a perfetto); oltre **60 000 partite simulate**; l'analisi esatta degli errori dei quattro bot del
gioco; il *restricted play* di Jaffe et al. (2012) in forma esatta; il confronto con sei giochi esistenti.

**I risultati principali.**

1. **Il gioco è risolto a 4 teste (soluzione debole, *weakly solved*): con gioco perfetto vince sempre chi inizia**, in Tre Lune come in
   Scintilla, con le regole ufficiali e in tutte le 12 varianti di regola provate [A/B]. Solo **2 prime mosse su 20** vincono. 200 partite
   perfetto-contro-perfetto: 200 vittorie di chi inizia [B].
2. **Ogni Luna la decide la contabilità delle Magie.** A 4 teste, chi comincia una Luna la vince *se e solo se* ha almeno tante Magie
   quante l'avversario (verificato per tutte le 16 combinazioni di gettoni, in Scintilla e nello spareggio) [A/B]. Una Magia in più al
   secondo giocatore ribalta il risultato. Il Balzo, l'ultima regola introdotta, **non cambia questo schema** [A/B].
3. **Con giocatori imperfetti l'equilibrio è apparente.** Gli agenti euristici vincono da primi tra il 47% e il 52% delle partite, ma un
   agente perfetto che sbaglia a caso il 2% delle mosse vince da primo il **71%**; con il 5% il 58% [C]. Il 50% misurato è il rumore degli
   errori che copre un vantaggio strutturale, non equilibrio.
4. **L'apertura è il punto cieco del gioco.** In apertura **anche Luna Grigia, il bot più forte dell'app, perde la vittoria nel 43–53%
   delle mosse in cui ce l'ha in mano**, contro il 12–13% dopo l'apertura [B, oracolo esatto su 40 partite]. In apertura tutti gli agenti
   euristici giocano, di fatto, a caso: nessuna valutazione a profondità limitata distingue le mosse buone [B/C].
5. **Il nucleo regge.** La rotazione a gruppi che si fermano al primo allineamento produce una vera lotta di parità: dopo la chiusura
   dell'apertura vince chi muove nell'**87,7%** dei totem [A]. Ogni livello di ricerca in più batte il precedente (ab7 batte ab6 l'80% delle
   volte) [C]: c'è profondità tattica reale, non esaurita da un calcolo breve.
6. **Due regole non incidono sul valore** delle partenze: la vittoria al risveglio e la sconfitta per blocco da Rabbia; né la scelta di chi
   inizia le Lune successive [A/B, solo posizioni di partenza a 4 teste].
7. **Nessun dato su persone.** Il repository contiene l'infrastruttura del playtest ma nessun dato raccolto: comprensibilità, divertimento,
   tensione e curva di apprendimento **non sono stati misurati**.

**Verdetto: PROGETTO DA RIVEDERE** (§ 23). Il nucleo è originale e matematicamente vivo; lo strato sopra (Magie a conteggio, Volo, Balzo,
eccezioni) aggiunge regole più che decisioni, e l'equilibrio dichiarato non esiste con gioco esperto. Non è un progetto da abbandonare: è un
progetto in cui il lavoro da fare è togliere e misurare, non aggiungere.

---

## 3. Descrizione del gioco

MAKOKA è un gioco astratto per due giocatori, a informazione perfetta e senza caso, distribuito come app (PWA) con partite online, bot
(«spiriti del campo») ed enigma quotidiano. Il materiale è un **totem di 4, 5 o 6 teste** di animali sopra un Fuoco: dal basso Orso,
Bisonte, Lupo, Puma, Gufo, Aquila (con meno teste si tolgono le più basse; Gufo e Aquila sono sempre in cima e sono gli «uccelli»).
Ogni testa guarda in una di **6 direzioni**; la direzione 0 guarda il Fuoco. **Vince la Luna chi fa l'ultima mossa che porta tutte le teste a
guardare il Fuoco** («fa Makoka»). Si gioca al meglio di tre Lune.

L'esperienza proposta è quella di un abstract breve (pochi minuti per Luna; online 3–5 minuti a testa più 3 s a mossa), con un'estetica
curata (stile «notte al campo», teste animate) e un sistema di classifica Elo.

**Il progetto in numeri** [B]: ~33 400 righe di TypeScript in `src/` e `worker/`; 334 test unitari nel motore, nei bot e nel server, tutti
superati (`vitest`, eseguiti durante questa valutazione); 24 file di test end-to-end; 190 commit visibili, 507 righe di storia delle regole
con **34 cambi di regola o varianti in 14 giorni** (28/11–12/12/2026: Classico, Sonno, Rabbia, Paura, Fuoco per ultimo, Torneo 1 e 2,
Inseguimento, Caos e Ordine, Due giri, Mix, Speed, Tre giri, Spezza e Sigilla, Teste in lite, gettoni, Volo, Balzo…).

---

## 4. Regole effettive

### 4.1 Le regole come le implementa il motore (`src/domain/interlock/sleep.ts`)

1. **Inizio Luna.** Tutte le teste a 0, ordine di partenza. Ogni giocatore ha i suoi gettoni-Magia (3 per la partita).
2. **Apertura.** A turno si gira **una sola testa** di 1–5 scatti in senso orario; ogni testa, in tutta l'apertura, al massimo 5 scatti
   dal Fuoco (non può tornarci); si può rigirare una testa già mossa. Niente allineamenti, Magie, Volo, Balzo. Finisce quando ogni testa si
   è mossa almeno una volta.
3. **Gruppi.** Dopo l'apertura, teste vicine con la stessa direzione formano un gruppo; il gruppo che contiene la base, se la base guarda il
   Fuoco, è fermo.
4. **Rotazione.** Si gira un gruppo libero di *k* scatti, 1 ≤ *k* ≤ min(scatti per allinearsi al vicino sotto o al Fuoco, scatti per
   allinearsi al vicino sopra, 5). Si può fermare prima; non si può oltrepassare il primo allineamento.
5. **Magie** (al posto della mossa, dopo l'apertura, una per volta, mai in risposta a una Magia, ogni animale al più una per Luna):
   - **Sonno**: la testa non ruota e divide il totem in due tronconi indipendenti per la mossa dell'avversario (nessuno si allinea con lei;
     i gruppi sopra e sotto girano fino a 5 scatti). Se l'avversario completa il totem mentre lei dorme, la Luna va a chi l'ha addormentata.
   - **Rabbia**: se la testa è allineata ruota di uno scatto; per la mossa dell'avversario nessuna mossa può chiudere un legame che la
     riguarda. Vietata se uno scatto la allineerebbe (anche quando non è allineata e quindi non ruoterebbe). Se l'avversario resta senza
     mosse, perde la Luna.
6. **Volo**: un uccello non allineato e sveglio scende in una posizione più bassa (non quella dell'altro uccello); le teste in mezzo salgono.
7. **Balzo**: un animale di terra non allineato, sveglio, che non ha ancora balzato in questa Luna, si scambia con la prima testa sopra o
   sotto che non sia un animale di terra già balzato; gli orientamenti viaggiano con le teste.
8. **Turno saltato**: chi non ha mosse salta il turno (salvo il caso della Rabbia, punto 5).
9. **Tre Lune**: la Luna successiva la inizia chi ha perso; sull'1-1 ognuno riceve +1 Magia (massimo 3).

### 4.2 Regolamento e codice: dove coincidono e dove no

Il confronto riga per riga tra regolamento v1.1 e codice ha dato questo quadro [B, lettura e prove sul motore]:

| # | Tema | Regolamento | Codice | Giudizio |
|---|---|---|---|---|
| 1 | Sonno: chi gira libero | «la testa sopra… può ruotare libera» | anche il **gruppo sotto** perde il limite superiore (il Sonno divide il totem in due) | Implicito in «nessuna testa può allinearsi con lei», ma l'esempio cita solo la testa sopra. **Ambiguità**. |
| 2 | Blocco al Fuoco | il gruppo alla base «può cambiare posto solo con un Volo o sbloccarsi con una Magia» | anche un **Balzo** può entrare nel gruppo alla base e romperlo (es. 5 teste `0,0,3,1,2`: il Lupo balza in 1 e il totem diventa `0,3,0,1,2`) | **Contraddizione documentale** (il codice è coerente con la regola generale del Balzo). |
| 3 | Elenco delle azioni (cap. 5) | «ruoti, fai volare, usi una Magia» | anche il Balzo | Omissione. |
| 4 | Rabbia su testa non allineata | «Non si può far arrabbiare una testa che, ruotando di uno scatto, si allineerebbe» | vale anche se la testa, non allineata, non ruoterebbe affatto | Coerente ma **controintuitivo**: vieta un effetto che non c'è. |
| 5 | Balzo sulla testa che dorme | non detto | permesso (chi è scambiato può dormire) | Comportamento non documentato. |
| 6 | Data del Balzo | `docs/versioni.md`: «12/12/2026» | nel codice dall'11/12 | Errore di data. |
| 7 | Bot e Balzo | — | `voloBot.ts`: con il Balzo il libro d'apertura e le tabelle esatte sono spenti («Da ricalcolare») | I bot dell'app giocano la versione ufficiale **senza** il loro calcolo esatto. |

**Bug del software.** Il motore indipendente non ha trovato differenze di comportamento con quello dell'app (§ 7.1), e il motore del
laboratorio usato dai bot genera le stesse mosse dell'app su 58 362 stati controllati [B]. Il difetto più grave segnalato dalla valutazione
dell'08/12 (il server accettava la mossa «passo», `steps = −9`) è **corretto**: `src/online/match.ts` rifiuta ora quella mossa (riga 254).
Non ho trovato altri bug che alterino le regole. Le discrepanze della tabella sono difetti di **documentazione**, non del motore.

---

## 5. Formalizzazione matematica

**Classificazione** [A]: due giocatori; **informazione perfetta**; **nessun caso** (la moneta iniziale a parte); mosse **alternate**;
**a somma zero** (una vittoria per uno è una sconfitta per l'altro); **senza patte**.

**Stato.** *s* = (*o*, π, *F*, *J*, *z*, *a*, *t*₀, *t*₁, *p*₀, *p*₁, *c*, ω) dove
*o* ∈ {0..5}ⁿ orientamenti per posizione; π permutazione posizioni→animali (cambia con Volo e Balzo); *F* ⊆ animali che hanno ricevuto una
Magia in questa Luna; *J* ⊆ animali di terra che hanno balzato; *z*, *a* ∈ {−1, 0..n−1} testa che dorme / arrabbiata (al più una delle due);
*t*ᵢ ∈ {0..3} Magie; *p*ᵢ ∈ {0,1} Lune vinte; *c* chi muove; ω indicatore di apertura (in apertura *o* coincide con i giri compiuti).

**Azioni A(s)**: Rot(*g*, *k*), Sonno(*i*), Rabbia(*i*), Volo(*i*→*j*), Balzo(*i*↔*j*), con i vincoli del § 4.1.
**Transizione T(s, a)**: deterministica (implementata in `technical/engine/engine.hpp`, funzione `apply`).
**Terminal(s)**: *p*ᵢ = 2 (Tre Lune) o 1 (Scintilla). **U(s)** = +1 per chi ha vinto, −1 per l'altro.

**Il gioco è finito** [A, dimostrazione]. Per ogni legame aperto ℓ (ℓ = 0 è il legame tra base e Fuoco) sia *d*ₗ = (*o*ₗ − *o*ₗ₋₁) mod 6 ∈ {1..5}
(con *o*₋₁ = 0). Una rotazione di *k* scatti del gruppo [lo, hi] porta *d*_lo a *d*_lo + *k* (verso 6, cioè la chiusura) e *d*_hi+1 a
*d*_hi+1 − *k* (verso 0), senza superare il primo allineamento; non apre alcun legame, perché il gruppo si muove intero. Quindi il numero *C*
di legami chiusi non diminuisce; se *C* resta uguale, la quantità Ψ = Σₗ (n − ℓ)·*d*ₗ (somma sui legami aperti) cresce esattamente di
*k*·(hi + 1 − lo) > 0 (o di *k*·(n − lo) se il gruppo è in cima), ed è limitata da 5·n². La coppia (*C*, Ψ) cresce allora in ordine
lessicografico ed è limitata: le rotazioni da sole terminano sempre. Le sole azioni che riaprono legami (Sonno, Rabbia, Volo, Balzo) sono in
numero finito per Luna (al più 8 Magie per partita, e ogni mossa dopo una Magia è comunque una rotazione, un Volo o un Balzo; gli uccelli scendono soltanto; ogni animale di terra balza una volta). Dunque ogni Luna
termina e la partita ha al più 3 Lune. Senza patte e senza caso, per il teorema di Zermelo uno dei due giocatori ha una strategia vincente
da ogni posizione.

**Metodi applicabili.** Il gioco è a due, a somma zero, deterministico e finito: **minimax/alfa-beta** e **ricerca esatta con memoria**
(induzione all'indietro) sono i metodi corretti; **Expectimax** non serve (niente caso); **Max-N** non serve (due giocatori); **MCTS** è
utilizzabile ma, come mostrato al § 8, è debole in un gioco di parità dove i *rollout* casuali non distinguono le posizioni.

---

## 6. Complessità

| Grandezza | 4 teste | 5 teste | 6 teste | Tipo |
|---|---|---|---|---|
| Configurazioni teoriche di una Luna (limite superiore: 6ⁿ·n!·2ⁿ·2ⁿ⁻²·(2n+1)·16·2 + apertura) | 5,7·10⁸ | 8,4·10¹⁰ | 1,4·10¹³ | stima [A, conteggio] |
| … della partita Tre Lune (× 4 punteggi) | 2,3·10⁹ | 3,4·10¹¹ | 5,7·10¹³ | stima [A] |
| Stati esplorati dal solutore (partita Tre Lune, regole ufficiali) | **1,67·10⁸** | non risolto | non risolto | esatto [B] |
| Stati del solo nucleo (niente Magie, Volo, Balzo), una Luna | 2 592 teorici | 15 552 | 93 312 | esatto [A] |
| Mosse legali per decisione: media (min–max) | 10,9 (1–27) | 12,8 (1–37) | 14,8 (1–45) | [C], 1000 partite ab4 |
| … in apertura | 14,1 (5–20) | 17,0 (5–25) | 19,8 (5–30) | [C] |
| … dopo l'apertura | 10,4 (1–27) | 12,0 (1–37) | 13,7 (1–45) | [C] |
| Decisioni con ≤ 3 mosse legali | 7,5% | 6,1% | 5,2% | [C] |
| Mezze mosse per Luna (ab4) | 35,8 | 41,2 | 46,1 | [C] |
| Mezze mosse per partita Tre Lune (perfetto / ab6) | 88 / 94 | — / 103 | ~108,6 | [B]/[C] |
| Complessità dell'albero (≈ b^d, partita Tre Lune) | ~10⁹² | ~10¹¹³ | ~10¹²⁷ | stima [C] |

![Distribuzione delle mosse legali per decisione](figures/scelte.png)

**Lettura.** Lo spazio degli stati di MAKOKA a 6 teste è dell'ordine di 10¹³ — più di Forza 4 (≈ 4,5·10¹²) ma molto sotto la dama
(≈ 5·10²⁰): un gioco piccolo per gli standard della ricerca, grande per una persona [D, confronto con valori pubblicati in Allis 1994].
Il grosso dello spazio viene dalle **Magie** (×2ⁿ·(2n+1)·16) e dalle **permutazioni** di Volo e Balzo (×n!), non dal nucleo, che a 6 teste
ha meno di 10⁵ stati. Dopo l'apertura, **circa il 40–50% delle mosse legali sono Magie** (a 4 teste in media 2,2 Sonni e 1,7 Rabbie su
10,4 mosse; Volo 0,57, Balzo 0,39) [C]: la ricchezza apparente delle scelte è in buona parte offerta di Magie.

**Mosse legali e mosse efficaci.** Nelle posizioni vinte dopo l'apertura le mosse che conservano la vittoria sono in media ~3 su ~10
[B, oracolo, `errori_n4.csv`]; in apertura ~4 su 14. Le posizioni con «una sola mossa vincente» sono frequenti (§ 9.2).

## 7. Metodologie applicate

### 7.1 Isolamento e motore indipendente

Il codice del gioco non è stato modificato né eseguito fuori dal laboratorio: è stato letto, e usato soltanto come **riferimento** in due
adattatori isolati (`technical/validation/dumpGames.ts`, `repoBots.ts`) eseguiti con `tsx`, senza rete, senza accesso a file fuori dalla
cartella di lavoro e senza script di installazione (`npm ci --ignore-scripts`). Tutte le misure di questo rapporto usano un **motore scritto
da zero** in C++ (`technical/engine/engine.hpp`, ~600 righe) a partire dal regolamento e dalla lettura del codice.

**Validazione** [B]: l'adattatore fa giocare 1800 partite casuali al motore dell'app (600 per altezza, con una spinta del 35% verso le mosse
speciali perché ogni regola venga esercitata) e scrive ogni stato e l'elenco delle mosse legali; il motore indipendente rigioca le partite e
confronta tutto. Risultato (`technical/results/validazione_motore.txt`):

| Controllo | Quantità | Differenze |
|---|---|---|
| Stati confrontati | 81 518 | **0** |
| Mosse legali confrontate | 1 077 460 | **0** |
| Mosse speciali giocate | Balzo 4 301 · Volo 7 655 · Sonno 6 167 · Rabbia 6 388 | 0 |
| Lune chiuse in modo particolare | risveglio 32 · blocco da Rabbia 8 · turni saltati 8 | 0 |
| Motore «lab» dei bot dell'app contro l'app | 58 362 stati | **0** |

Il resto del rapporto usa quindi un motore la cui equivalenza con il gioco è verificata su tutte le regole, anche le più rare.

### 7.2 Solutore esatto

`technical/engine/solver.hpp`: ricerca in profondità con tabella di trasposizione (chiave dello stato a 60 bit, tabella ad indirizzamento
aperto fino a 2²⁹ voci). Per ogni posizione calcola se chi muove vince con gioco perfetto. È la **soluzione debole** (valore della posizione
iniziale e di tutte quelle raggiunte) nel senso di Allis (1994). Praticabile a 4 teste con tutte le regole (1,67·10⁸ stati, ~10 minuti) e a
5 teste senza Magie; non a 5 e 6 teste con le Magie (limite superiore 10¹¹–10¹³ stati). I risultati del solutore sono [A] quando
l'esplorazione è completa; la correttezza dipende dal motore, validato al § 7.1.

### 7.3 Agenti

| Agente | Algoritmo | Valutazione | Profondità / budget | Tempo medio per mossa (4 teste) | Nodi per partita | Limiti |
|---|---|---|---|---|---|---|
| **Casuale** (`rand`) | mossa uniforme tra le legali | — | — | < 1 µs | — | riferimento minimo |
| **Avido** (`greedy`) | vince la Luna se può, altrimenti a caso | vittoria immediata | 1 | < 1 µs | ~230 | ignora l'avversario |
| **Tattico** (`tact`) | vince se può; scarta le mosse che danno all'avversario una vittoria immediata; non spende Magie se ha un'alternativa sicura | regole fisse | 2 | 20 µs | ~3 700 | nessun calcolo oltre la risposta |
| **Alfa-beta** (`abN`) | minimax con potatura alfa-beta, mosse a pari valore scelte a caso | 1000 × Lune vinte + 10 × Magie in mano; fine partita ±100 000; la fine di una Luna è una foglia | N = 1…8 mezze mosse | ab4 0,4 ms · ab6 5 ms · ab7 18 ms | ab4 1,2·10⁴ · ab6 2·10⁵ · ab7 1,1·10⁶ | la valutazione è piatta finché non si chiude una Luna |
| **MCTS** (`mcts1000`) | UCT, 1000 simulazioni per mossa, simulazioni «avide» fino a fine partita | esito delle simulazioni | 1000 iterazioni | 40 ms | 6·10⁵ | i rollout quasi casuali non vedono la parità |
| **Perfetto** (`perf`) | mossa a caso tra le vincenti del solutore; da posizione persa, alfa-beta a 4 | valore esatto | intera partita | 0,1 ms (tabella pronta) | — | solo 4 teste |
| **Perfetto con errori** (`epsX`) | come il perfetto, ma con probabilità X sceglie una mossa a caso | modello di giocatore forte ma fallibile | — | — | — | l'errore umano non è uniforme |
| **Bot dell'app** (Lepre L0, Fiume L1, Falco L2, Luna Grigia L3) | `voloBotMove` del repository, eseguito nell'adattatore | quella del gioco | quella del gioco | 0,2–5 s per partita (L3: ~100 s) | — | con il Balzo, libro d'apertura e tabelle esatte spenti dal codice |

Il codice degli agenti è in `technical/engine/agents.hpp`. Il perfetto era stato scritto in una prima versione che, in posizione persa,
giocava a caso: gli agenti `epsX` risultavano troppo deboli; l'ho corretto e **ho rifatto tutte le serie** (le vecchie sono conservate in
`simulations/raw/perfetto_v1/` per trasparenza, non usate).

### 7.4 Tornei e statistica

- **Partite a coppie**: ogni coppia di partite usa lo stesso seme con i posti invertiti, così l'effetto del primo giocatore si annulla nel
  confronto tra agenti.
- **Intervalli di confidenza** al 95% di Wilson; **test binomiale esatto** (scipy) contro il 50% per il vantaggio del primo.
- **Scala di forza**: modello di **Bradley–Terry** stimato con l'algoritmo MM di Hunter (2004), espresso in punti Elo relativi
  all'agente tattico, con intervallo bootstrap (200 ricampionamenti). Elo incrementale e Glicko-2 sono pensati per giocatori che cambiano
  nel tempo; per agenti fissi Bradley–Terry è il modello statico equivalente e più corretto (Glickman & Jones 2025).
- **Analisi degli errori con oracolo**: per ogni mossa delle partite archiviate a 4 teste, il solutore dice se la posizione era vinta e se
  la mossa scelta conservava la vittoria (`technical/engine/errors.cpp`).
- **Restricted play** (Jaffe et al. 2012) in forma **esatta**: invece di confrontare agenti limitati in simulazione, il solutore ricalcola il
  valore di 3000 posizioni campionate quando a un giocatore è vietata una meccanica (`technical/engine/restricted.cpp`).
- **Entropia di Shannon** delle prime mosse e delle prime coppie di mosse, per la varietà.
- **Seme fisso** per ogni esperimento: tutto è riproducibile (`technical/engine/run_tornei*.sh`, Appendice).

**Dimensione del campione.** Con 2000 partite l'intervallo al 95% sulla quota del primo è ±2,2 punti; per distinguere 52% da 50% con
potenza 80% servirebbero ~4 900 partite. Le serie con ricerca più profonda sono più corte (ab7 – ab6: 200 partite; ab8 – ab7: 100) e lo dichiaro dove compaiono.

---

## 8. Risultati delle simulazioni

In totale: **~66 000 partite** tra agenti del laboratorio (CSV in `simulations/raw/`, archivio mossa per mossa in `simulations/games/`),
**70 partite** tra i bot dell'app (`simulations/games/repobots/`), **1800 partite** di validazione. Nessun risultato è stimato a mano.

### 8.1 Statistiche descrittive (auto-gioco, Tre Lune)

| Teste | Agente | Partite | Mezze mosse per partita | Lune | Magie | Voli | Balzi |
|---|---|---|---|---|---|---|---|
| 4 | casuale | 2000 | 50,6 | 2,50 | 6,6 | 3,5 | 2,4 |
| 4 | tattico | 2000 | 83,5 | 2,46 | 5,8 | 5,4 | 3,9 |
| 4 | ab4 | 2000 | 88,8 | 2,49 | 6,3 | 5,3 | 3,9 |
| 4 | ab6 | 1000 | 94,0 | 2,52 | 6,4 | 6,0 | 4,2 |
| 4 | perfetto | 200 | 87,9 | 2,98 | 7,7 | 6,1 | 4,2 |
| 5 | ab6 | 600 | 102,5 | 2,42 | 6,4 | 6,2 | 5,2 |
| 6 | ab4 | 2000 | 103,0 | 2,26 | 6,0 | 5,9 | 5,5 |
| 6 | ab6 | 600 | 108,6 | 2,28 | 6,1 | 6,5 | 5,8 |

Dati completi in `simulations/vantaggio_primo.csv`. **Osservazioni** [C]:

- Le partite fra agenti perfetti durano quasi sempre **tre Lune** (2,98) e usano quasi tutte le Magie disponibili (7,7 su 8 possibili):
  con gioco perfetto la partita si decide all'ultima Luna e dopo l'ultimo gettone.
- **La Luna si chiude quasi sempre «normalmente».** La vittoria al risveglio e la sconfitta per blocco da Rabbia sono rare tra agenti forti
  (ab4 a 4 teste: 64 risvegli e 130 blocchi in ~5000 Lune, meno del 4%; il tattico non le produce mai); il turno saltato è rarissimo.

### 8.2 Scala di forza

![Vittorie di ogni livello di ricerca contro il precedente](figures/profondita.png)

| Confronto (4 teste, 400 partite salvo indicazione) | Vittorie del primo agente | IC 95% |
|---|---|---|
| avido – casuale | 90,3% | 87–93 |
| tattico – avido | 99,8% | 98,6–100 |
| ab2 – tattico | **44,0%** | 39–49 |
| ab4 – ab2 | 99,3% | 97,8–99,7 |
| ab6 – ab4 | 96,5% | 94–98 |
| ab7 – ab6 (200) | **80,5%** | 74–85 |
| MCTS 1000 – tattico (100) | 60% | 50–69 |
| MCTS 1000 – ab4 (100) | **15%** | 9–23 |
| perfetto – ab6 (200) | 99,0% | 96–99,7 |
| perfetto con 2% d'errori – ab6 | 75,0% | 71–79 |
| perfetto con 5% d'errori – ab6 | 45,8% | 41–51 |
| perfetto con 10% d'errori – ab6 | 22,3% | 18–27 |

**Scala Bradley–Terry** (Elo relativo al tattico, 4 teste; `simulations/bradley_terry.csv`) [C]:

| perfetto | ab7 | perf 2% | ab6 | perf 5% | ab5 | perf 10% | ab4 | perf 20% | ab3 | MCTS | tattico | ab2 | avido | ab1 | casuale |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| +1174 | +1082 | +1026 | +835 | +704 | +697 | +618 | +433 | +232 | +163 | +90 | 0 | −151 | −977 | −1313 | −1363 |

A 5 e 6 teste la scala ha la stessa forma, con distanze ancora maggiori tra i livelli di ricerca (ab6 – ab5: 88% a 5 teste) [C].

**Lettura.**

1. **La scala è lunga e ripida**: 2500 punti Elo tra casuale e perfetto, e ogni mezza mossa di ricerca vale centinaia di punti. Un gioco
   in cui il calcolo paga così a lungo **non è banale**.
2. **MCTS è debole** (sotto ab4, appena sopra il tattico; a 6 teste perde anche col tattico, 41%): le simulazioni casuali non distinguono le posizioni in un gioco di parità, dove
   l'esito dipende da *chi* farà l'ultima mossa. È un'indicazione indiretta che il gioco è **combinatorio**, non posizionale (§ 10).
3. **ab2 non batte il tattico**: guardare due mezze mosse avanti non aggiunge nulla alle regole «non regalare la vittoria, non sprecare
   Magie». Il salto arriva a 4 mezze mosse.

### 8.3 I bot dell'app giudicati dall'oracolo esatto

Partite Tre Lune a 4 teste fra i bot del repository, con il Balzo (la versione ufficiale), analizzate mossa per mossa con il solutore
[B, campione piccolo]:

| Incontro | Partite | Esito | Errori in apertura* | Errori dopo l'apertura* |
|---|---|---|---|---|
| Lepre (L0) – Fiume (L1) | 20 | Fiume 15–5 | L0 58% · L1 51% | L0 21% · L1 16% |
| Fiume (L1) – Falco (L2) | 20 | Falco 16–4 | L1 48% · L2 54% | L1 16% · L2 10% |
| Falco (L2) – Luna Grigia (L3) | 10 | Luna Grigia 6–4 | L2 47% · L3 53% | L2 16% · L3 13% |
| Luna Grigia – Luna Grigia | 20 | chi inizia 12–8 | 43% | 12% |
| *agenti del laboratorio (auto-gioco)* | 2000/1000 | — | tattico 54% · ab4 53% · ab6 54% | tattico 30% · ab4 26% · ab6 27% |

\* Quota delle mosse giocate **in posizione vinta** che consegnano la vittoria all'avversario.

**I bot dell'app sono ordinati correttamente** (ognuno batte il precedente) e **dopo l'apertura giocano bene** (Luna Grigia sbaglia una mossa
su otto in posizione vinta, meglio di ab6). Ma **in apertura giocano tutti quasi alla pari con un giocatore casuale**: il libro d'apertura
esatto c'era, e il codice lo spegne quando il Balzo è attivo («Da ricalcolare», `voloBot.ts`). Nella fase in cui il gioco si decide, i bot
dell'app giocano oggi senza il calcolo che l'autore aveva già costruito.

---

## 9. Equilibrio competitivo

### 9.1 Vantaggio della prima mossa: la risposta esatta

| Teste | Regole | Formato | Chi vince con gioco perfetto | Prime mosse vincenti | Evidenza |
|---|---|---|---|---|---|
| 4 | **ufficiali** (Magie, Volo, Balzo) | Tre Lune | **chi inizia** | **2 su 20** (R0+5, R3+4) | [A] |
| 4 | ufficiali | Scintilla | chi inizia | 2 su 20 (R0+5, R3+5) | [A] |
| 4 | senza Balzo | Tre Lune / Scintilla | chi inizia | 1 / 3 su 20 | [A] |
| 4 | senza Magie (nucleo + Volo + Balzo) | Tre Lune / Scintilla | chi inizia | 4 / 4 su 20 | [A] |
| 4 | 1 Magia a testa | Tre Lune / Scintilla | chi inizia | 2 / 2 su 20 | [A] |
| 4 | 2 Magie a testa | Tre Lune / Scintilla | chi inizia | 2 / 4 su 20 | [A] |
| 4 | solo Sonno | Tre Lune / Scintilla | chi inizia | 3 / 3 su 20 | [A] |
| 4 | solo Rabbia | Tre Lune / Scintilla | chi inizia | 4 / 4 su 20 | [A] |
| 4 | senza vittoria al risveglio | Tre Lune / Scintilla | chi inizia | 2 / 2 su 20 | [A] |
| 4 | senza sconfitta per blocco da Rabbia | Tre Lune / Scintilla | chi inizia | 2 / 2 su 20 | [A] |
| 4 | il vincitore inizia la Luna successiva | Tre Lune / Scintilla | chi inizia | 2 / 2 su 20 | [A] |
| 4 | Magia in risposta a una Magia permessa | Tre Lune / Scintilla | chi inizia | 4 / 4 su 20 | [A] |
| 4 | senza Volo né Balzo (con Magie) | Tre Lune / Scintilla | chi inizia | 1 / 1 su 20 | [A] |
| 4 | solo nucleo (niente Magie, Volo, Balzo) | Tre Lune / Scintilla | chi inizia | 2 / 2 su 20 | [A] |
| 5 | nucleo + Volo + Balzo, senza Magie | Tre Lune | chi inizia | 2 su 25 | [A] |
| 5 | solo nucleo | Scintilla | chi inizia | 5 su 25 | [A] |
| 5–6 | ufficiali | — | **non determinato** (spazio troppo grande) | — | — |

**Il primo giocatore vince sempre con gioco perfetto a 4 teste**, con qualunque combinazione di regole provata. A 5 teste lo stesso vale per
il gioco senza Magie. Un dato collaterale: **senza Volo né Balzo** il solutore visita 1,1·10⁶ posizioni invece di 1,3·10⁸ (Tre Lune) — le due
regole che spostano le teste moltiplicano per ~120 lo spazio esplorato [A]. Per 5–6 teste con le Magie non ho una dimostrazione: è un'**ipotesi** [D] sostenuta dalla regolarità del risultato.

### 9.2 Perché: la regola delle Magie

Il solutore ha calcolato il valore della posizione iniziale di una Luna per **tutte le 16 combinazioni di Magie in mano** (0–3 ciascuno) [A,
4 teste, file `technical/results/exact/ex4_ufficiale.csv`, righe `CTX`]:

> **Sull'1-1 (o in Scintilla, o nella prima Luna) chi inizia la Luna la vince se e solo se ha almeno tante Magie quante l'avversario.**

| Magie di chi inizia → / dell'altro ↓ | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| **0** | inizia | inizia | inizia | inizia |
| **1** | secondo | inizia | inizia | inizia |
| **2** | secondo | secondo | inizia | inizia |
| **3** | secondo | secondo | secondo | inizia |

Nelle Lune di una partita già avviata la tabella si sposta: chi inizia sotto 0-1 vince solo con 1-0, 2-0, 3-0 o 3-1 di Magie; chi inizia
avanti 1-0 vince salvo con 0-2, 0-3 e 1-3. La conseguenza per il gioco reale è diretta: **la gestione delle Magie tra una Luna e l'altra
decide la partita**, e dentro la Luna l'esito è già scritto dal conteggio. Il Balzo, che l'autore ha introdotto per arricchire il gioco, non
cambia nessuna casella della tabella [A].

**Dopo la chiusura dell'apertura** chi muove vince nell'**87,7%** dei 625 totem possibili (4 teste; 84,8% a 5 teste senza Magie) [A]:
l'apertura è una lotta per decidere chi chiude, cioè **una lotta di parità**.

### 9.3 Vantaggio della prima mossa: quello che si vede giocando

![Quota di vittorie di chi inizia](figures/vantaggio_primo.png)

| Giocatori | 4 teste | 5 teste | 6 teste |
|---|---|---|---|
| casuale | 51,9% (2000) | 48,2% | 51,1% |
| tattico | 50,4% | 49,5% | 49,4% |
| ab4 | 51,1% | 52,2% | 50,6% |
| ab6 | 47,0% (1000) | 46,7% (600) | 52,3% (600) |
| Scintilla, ab4 | 48,2% | 51,8% | 51,3% (2000) |
| **perfetto con 20% d'errori** | 46,8% | — | — |
| **perfetto con 10% d'errori** | 52,8% | — | — |
| **perfetto con 5% d'errori** | **57,6%** | — | — |
| **perfetto con 2% d'errori** | **71,4%** | — | — |
| **perfetto** | **100%** (200) | — | — |

Nessuna serie euristica si discosta significativamente dal 50% (test binomiale, p > 0,05 per tutte) [C]. **Il risultato è però fuorviante.**
L'equilibrio misurato tra agenti euristici è l'effetto del loro errore in apertura (§ 8.3), che è praticamente casuale: un giocatore che
in apertura gioca a caso trasforma una posizione vinta in una lotteria. **Appena l'errore scende** (perfetto con il 2–5% di mosse sbagliate,
cioè un giocatore che sbaglia una mossa ogni 20–50) **il vantaggio del primo riemerge** (57,6% e 71,4%, p < 10⁻⁶) [C].

**Per l'autore.** Il 50% che il progetto ha misurato con i suoi bot non dimostra un gioco equilibrato: dimostra bot che non sanno aprire.
Con giocatori che imparano, la moneta iniziale peserà sempre di più. È un problema che riguarda i giocatori *forti*, cioè proprio quelli
della classifica competitiva.

### 9.4 Rimedi possibili (verificabili con il solutore)

La partita al meglio di tre Lune con il perdente che inizia la successiva **non** compensa (il valore resta «vince chi inizia la partita»)
[A]. Neanche far iniziare il vincitore cambia il valore della partenza [A]. Rimedi da verificare (§ 20): regola della torta/*pie rule*
(il secondo sceglie se scambiare i posti dopo la prima mossa), una Magia in più al secondo giocatore (che a 4 teste **ribalta** il valore,
quindi va calibrata: forse solo nella prima Luna), apertura simultanea o a scelta del secondo.

---

## 10. Profondità strategica

### 10.1 Quanto paga calcolare

| Confronto | 4 teste | 5 teste | 6 teste |
|---|---|---|---|
| ab2 – ab1 | 100% | 100% | 100% |
| ab3 – ab2 | 98,0% | 99,3% | 99,0% |
| ab4 – ab3 | 94,5% | 96,3% | 97,5% |
| ab5 – ab4 | 97,0% | 96,8% | 98,0% |
| ab6 – ab5 | 83,8% | 88,3% | 91,0% (400, IC 88%–93%) |
| ab7 – ab6 | 80,5% (200) | — | — |
| ab8 – ab7 | 74,0% (100) | — | — |

[C], 400 partite a coppie salvo indicazione. **Ogni mezza mossa di ricerca in più vince con margini netti fino ad almeno 8 mezze mosse** (ab8 – ab7: 74%), e
il margine si riduce lentamente: il gioco non si «esaurisce» con un calcolo breve. A 6 teste i margini sono maggiori che a 4: più teste,
più profondità [C].

### 10.2 Che tipo di profondità

Profondità di ricerca e qualità strategica **non sono la stessa cosa**. Le evidenze dicono:

1. **Il gioco è prevalentemente combinatorio** (calcolo di parità). L'esito di una Luna dipende da chi farà l'ultima mossa; la valutazione
   statica è piatta fino alla chiusura (il segnale arriva solo quando una Luna si chiude), MCTS con simulazioni casuali è debole, e l'87,7%
   delle posizioni dopo l'apertura è vinto da chi muove [A/B/C]. È il profilo di Nim e dei giochi di parità, non degli scacchi.
2. **La tattica è lunga**: le combinazioni utili durano 4–8 mezze mosse (Sonno che spezza il totem, Rabbia che impedisce la chiusura,
   Volo che riapre un legame): il guadagno da ab4 ad ab7 lo dimostra [C].
3. **La strategia è contabile**: la sola decisione a lungo termine che conta è *quando* spendere le Magie e quante portarne alla Luna
   successiva (§ 9.2) [A]. È una decisione importante ma **unica e calcolabile**: non esistono «stili» o piani alternativi.
4. **Le decisioni rilevanti sono poche e concentrate**: in apertura ~4 mosse su 14 conservano la vittoria e nessun agente euristico le
   riconosce; dopo l'apertura ~3 su 10 [B]. Le «decisioni critiche» (posizioni in cui alcune mosse vincono e altre perdono) sono il 43%
   delle mosse in apertura e il 44% dopo (auto-gioco ab4) [B].

**Classificazione** [B/E]: **combinatorio con tattica lunga**; la componente strategica di lungo periodo esiste ma è ridotta alla
contabilità delle Magie. Non è un gioco di pianificazione di lungo termine.

## 11. Valutazione scientifica della difficoltà

**Premessa.** Non esistono dati di playtest umani nel repository (il portale del playtest esiste, ma le risposte vivono sul server e non sono
nel codice; `docs/analisi-indipendente/05-giocatori-umani.md` usa bot che *imitano* persone, non persone). **La difficoltà percepita e la
curva di apprendimento non sono state misurate.** Quello che segue è una stima teorica a partire da regole, struttura delle decisioni e
comportamento degli agenti; per ogni dimensione indico il test che servirebbe.

| Dimensione | Classe | Evidenze | Metodo / campione | Affidabilità e limiti |
|---|---|---|---|---|
| **Apprendimento** | **Impegnativa** | Il nucleo si spiega in 4 frasi (gira, ti fermi al primo allineamento, i gruppi girano insieme, la base sul Fuoco è ferma). Il gioco completo ne richiede ~25: apertura (3 vincoli), Sonno (4 regole, tra cui il muro sopra *e* sotto e la vittoria al risveglio), Rabbia (4, tra cui il divieto sulla testa che non ruoterebbe), Volo (5), Balzo (6, tra cui lo scavalcamento dei già balzati), Magie (5 vincoli generali), Tre Lune (ricarica allo spareggio, chi inizia). L'app stessa insegna in **4 livelli** di «Come si gioca». | Conteggio delle regole del regolamento v1.1 e del codice [B]. | Media. Il conteggio delle regole non è la difficoltà: va misurato il tempo per giocare senza errori di regola. **Test**: 20 neofiti, tempo alla prima partita senza mosse illegali tentate e quiz di 10 situazioni. |
| **Decisione** | **Impegnativa** | 11–15 mosse legali in media, fino a 45; dopo l'apertura il 40–50% sono Magie. Nelle posizioni vinte ~3 mosse su 10 conservano la vittoria. Le conseguenze di una Magia (muro sopra e sotto, vincoli sulla mossa avversaria) cambiano il totem in modo non locale. | Distribuzioni delle mosse (1000 partite per altezza) e oracolo esatto a 4 teste [B/C]. | Buona per la struttura, nulla per la percezione. |
| **Tattica** | **Impegnativa** | Ogni mezza mossa di ricerca in più vince il 74–100% contro il livello precedente fino a 8 mezze mosse; dopo l'apertura l'errore di Luna Grigia scende al 12%: la tattica è calcolabile ma lunga. | Scala ab1…ab8, oracolo [B/C]. | La forza degli agenti non misura la difficoltà umana; indica solo che il calcolo «paga» a lungo. |
| **Strategia** | **Molto impegnativa** (ma vedi § 14) | La decisione strategica dominante è la gestione delle Magie tra le Lune (chi comincia una Luna con almeno tante Magie la vince). L'apertura richiede di prevedere chi dovrà chiuderla: è un calcolo di parità che nessun agente euristico risolve. | Solutore esatto a 4 teste [A/B]. | La strategia «contabile» è difficile da *scoprire* ma, una volta nota, semplice da applicare: rischio che la padronanza si appiattisca (ipotesi [D]). |
| **Padronanza** | **Non determinabile** | Gli agenti mostrano un ampio margine tra livelli (scala Bradley–Terry di ~2500 punti Elo tra casuale e perfetto a 4 teste) e un'apertura dove anche il bot migliore gioca quasi a caso. | [C] | Senza persone non si sa se il margine sia raggiungibile o percepibile. **Test**: 30 partite ripetute per giocatore (8–10 persone), curva delle vittorie contro Fiume Calmo e analisi degli errori con l'oracolo. |

Nessun indice sintetico: le dimensioni non sono omogenee.

### 11.1 Esperienza dei giocatori: non validata

Comprensibilità delle regole, divertimento, tensione, frustrazione, senso di controllo, soddisfazione, rigiocabilità, curva di apprendimento
e percezione dell'equilibrio **non sono stati misurati**: non esistono dati raccolti da persone. Gli unici indizi indiretti sono
strutturali [E]: Lune brevi (tensione concentrata), esito spesso deciso all'ultima Luna (2,98 Lune nelle partite perfette, 2,3–2,5 tra
agenti euristici: le partite restano aperte), nessuna situazione di stallo, e una fase d'apertura in cui le scelte decisive non sono
leggibili (rischio di frustrazione: si perde senza capire perché). Il questionario GUESS (Phan et al. 2016) è uno strumento validato
adatto al playtest proposto al § 20 (A4).

## 12. Confronto della difficoltà con i giochi comparabili

I giochi comparabili sono scelti al § 17; qui solo il confronto per dimensione. **Fonti**: regolamenti e letteratura (§ 24); i giudizi sono
**qualitativi non validati** [E] salvo dove indicato.

| Dimensione | MAKOKA | Nim | Pentago | Quarto | Onitama | Santorini (Dei) | Tiki Topple |
|---|---|---|---|---|---|---|---|
| Facilità di apprendimento | bassa (~25 regole; 4 livelli di tutorial) | altissima (1 regola) | alta (2 regole) | altissima (2 regole) | alta (movimento da carta) | media (base semplice + 1 potere per partita) | alta (3 carte azione) |
| Difficoltà decisionale | alta (11–15 opzioni, metà Magie) | bassa in pratica, se si conosce la somma nim | media (36 caselle × 8 rotazioni) | media | media (≤ 10 mosse) | media-alta | bassa |
| Carico tattico/calcolo | alto (vincoli non locali delle Magie) | basso (formula) | alto | medio | medio-alto | alto | basso |
| Profondità strategica | dimostrata a 4 teste, ma dominata dal conteggio delle Magie | nulla una volta nota la formula | alta (risolto, ma oltre la portata umana) | media | alta | alta | bassa |
| Pianificazione | tra le Lune (Magie) | nessuna | media | bassa | media | alta | bassa |
| Divario principiante-esperto | grande per gli agenti; non misurato su persone | totale (chi conosce la formula vince sempre) | grande | medio | grande | grande | piccolo (fortuna) |
| Tempo per una buona padronanza | non misurato | minuti (la formula) | non misurato | non misurato | non misurato | non misurato | breve |
| Accessibilità per il pubblico di un'app gratuita | media: la grafica aiuta, le eccezioni no | n.a. | alta | alta | alta | media | alta |

**Conclusione per dimensione** [E]: MAKOKA è **più impegnativo da imparare** di tutti i comparabili; **simile o più impegnativo** di Pentago
e Onitama nel calcolo tattico; **più impegnativo** di Quarto e Tiki Topple nelle decisioni; per la padronanza il confronto **non è
determinabile** senza dati umani. Il dato più rilevante è che i comparabili più riusciti (Quarto, Pentago, Onitama) ottengono una
difficoltà tattica simile con **un decimo delle regole**.

## 13. Varietà strategica

**Mosse disponibili e strategie competitive sono due cose diverse.** Il gioco offre in media 11–15 mosse; quante di queste sono
*competitive*?

| Misura (4 teste) | Valore | Evidenza |
|---|---|---|
| Prime mosse legali | 20 | [A] |
| Prime mosse che vincono con gioco perfetto (Tre Lune) | **2** (R0+5, R3+4) | [A] |
| Entropia della prima mossa, agenti euristici (massimo log₂20 = 4,32 bit) | 4,30 bit | [C] |
| Entropia della prima mossa, agente perfetto | **0,98 bit** (R0+5 58%, R3+4 42%) | [C] |
| Prime coppie di mosse distinte (perfetto, 100 partite indipendenti) | 31 (4,75 bit) | [C] |
| Partite perfette tutte diverse dopo 8 mezze mosse | 99 su 100 | [C] |
| Mosse che conservano la vittoria in posizione vinta | ~4 su 14 in apertura, ~3 su 10 dopo | [B] |

**Lettura** [C/E].

- Gli agenti euristici aprono in modo **uniforme** (entropia quasi massima), ma non per varietà strategica: per **indifferenza**. La loro
  valutazione non distingue le aperture, e scelgono a caso tra mosse che giudicano uguali. Le archiviazioni degli agenti casuale, avido,
  tattico, ab2 e ab4 hanno addirittura le stesse aperture, partita per partita (stessi semi): prova che la valutazione non interviene.
- Il giocatore perfetto **concentra tutto in due aperture** (1 bit). Dopo le prime mosse le partite si diversificano rapidamente (99 partite
  perfette su 100 diverse dopo 8 mezze mosse): la varietà c'è **nel mezzo della partita**, non nelle scelte di apertura.
- Nelle partite perfette le mosse sono per l'84% rotazioni; tra le speciali il Volo è la più usata (6,1 a partita), poi Sonno (4,4), Balzo
  (4,2), Rabbia (3,3) [C]. Le Magie sono usate quasi tutte (7,7 su 8). **Non esistono strategie alternative** «aggressive» o «difensive»: la
  strategia vincente è una, quella della tabella del § 9.2, e la varietà è tattica.

Non ho usato il *clustering* comportamentale: con una sola strategia vincente e agenti euristici che aprono a caso, non avrebbe avuto
oggetto.

---

## 14. Strategie dominanti

### 14.1 Strategie dimostrate [A, 4 teste]

| # | Strategia | Descrizione | Posizioni | Frequenza / effetto | Gravità | Rimedio |
|---|---|---|---|---|---|---|
| 1 | **Contabilità delle Magie** | All'inizio di ogni Luna decisiva, chi inizia vince se ha ≥ Magie dell'avversario | tutte le partenze di Luna, 16 combinazioni | determina il vincitore di ogni Luna con gioco perfetto | **alta**: riduce la strategia a un conteggio | Magie non simmetriche o non conservabili; vedi § 20 |
| 2 | **Due aperture vincenti** | R0+5 o R3+4 (Tre Lune), R0+5 o R3+5 (Scintilla) | posizione iniziale | 2 su 20 | alta per i giocatori esperti, nulla per i principianti | apertura variabile o pie rule |
| 3 | **Chi chiude l'apertura** | dopo la chiusura dell'apertura, chi muove vince nell'87,7% dei totem | 625 totem a 4 teste | l'apertura è una lotta di parità | media: è il cuore del gioco, ma è sbilanciata | nessuno necessario; documentarla nel tutorial |

*Sequenza dimostrativa* (partita perfetta, archivio `simulations/games/perf_n4_perf_vs_perf.txt`, prima riga): si apre con `R0+5` e la
partita arriva sempre alla terza Luna, decisa dalla Magia di vantaggio di chi la inizia.

### 14.2 Strategie empiricamente superiori [C]

- **Non sprecare Magie**: il tattico, che non spende Magie se ha un'alternativa sicura, batte l'avido 99,8% e pareggia con ab2.
- **Volo come mossa più usata tra le speciali** nelle partite perfette: riapre un legame senza spendere gettoni.

### 14.3 Restricted play: quanto pesa ogni meccanica

Metodo (Jaffe et al. 2012, in forma esatta) [B]: 3000 posizioni campionate da partite reali (Scintilla, 4 teste, dopo l'apertura e in
apertura); per ognuna il solutore calcola il valore con le regole ufficiali e poi **vietando una meccanica a uno dei due giocatori**. Se il
valore cambia, la meccanica era necessaria a quel giocatore in quella posizione.

Campione: **3000 posizioni**, di cui vinte da chi muove 2201 (73,4%).

- posizioni vinte dopo l'apertura: 1940
- mosse legali medie / vincenti medie: 11,05, 3,61
- posizioni vinte in cui esistono mosse perdenti: 1794, 0,9247

**Quali mosse vincono** (posizioni vinte dopo l'apertura):

| Tipo di mossa | Posizioni in cui almeno una mossa di questo tipo vince | Posizioni in cui **solo** questo tipo vince |
|---|---|---|
| Rotazione | 1736 (89,5%) | 828 (42,7%) |
| Volo | 484 (24,9%) | 22 (1,1%) |
| Sonno | 473 (24,4%) | 83 (4,3%) |
| Balzo | 396 (20,4%) | 18 (0,9%) |
| Rabbia | 330 (17,0%) | 34 (1,8%) |

Posizioni vinte con **una sola mossa vincente**: 717 (37,0%).

**Valore con una meccanica vietata** (stesse posizioni):

| Restrizione | A chi | Vinte da chi muove senza restrizione | Vinte con la restrizione | Posizioni ribaltate |
|---|---|---|---|---|
| senza Sonno | chi muove | 2201 (73,4%) | 640 (21,3%) | 1561 (52,0%) |
| senza Sonno | avversario | 2201 (73,4%) | 2852 (95,1%) | 651 (21,7%) |
| senza Rabbia | chi muove | 2201 (73,4%) | 750 (25,0%) | 1451 (48,4%) |
| senza Rabbia | avversario | 2201 (73,4%) | 2845 (94,8%) | 644 (21,5%) |
| senza Magie | chi muove | 2201 (73,4%) | 512 (17,1%) | 1689 (56,3%) |
| senza Magie | avversario | 2201 (73,4%) | 2911 (97,0%) | 710 (23,7%) |
| senza Volo | chi muove | 2201 (73,4%) | 806 (26,9%) | 1395 (46,5%) |
| senza Volo | avversario | 2201 (73,4%) | 2822 (94,1%) | 621 (20,7%) |
| senza Balzo | chi muove | 2201 (73,4%) | 1022 (34,1%) | 1179 (39,3%) |
| senza Balzo | avversario | 2201 (73,4%) | 2685 (89,5%) | 484 (16,1%) |
| senza Volo e Balzo | chi muove | 2201 (73,4%) | 745 (24,8%) | 1456 (48,5%) |
| senza Volo e Balzo | avversario | 2201 (73,4%) | 2836 (94,5%) | 635 (21,2%) |
| rotazioni solo fino all'allineamento | chi muove | 2201 (73,4%) | 343 (11,4%) | 1858 (61,9%) |
| rotazioni solo fino all'allineamento | avversario | 2201 (73,4%) | 2961 (98,7%) | 760 (25,3%) |
| apertura: niente seconda rotazione della stessa testa | chi muove | 2201 (73,4%) | 2086 (69,5%) | 115 (3,8%) |
| apertura: niente seconda rotazione della stessa testa | avversario | 2201 (73,4%) | 2226 (74,2%) | 25 (0,8%) |
| apertura: un solo scatto | chi muove | 2201 (73,4%) | 1991 (66,4%) | 210 (7,0%) |
| apertura: un solo scatto | avversario | 2201 (73,4%) | 2236 (74,5%) | 35 (1,2%) |

**Lettura** [B].

- **Ogni meccanica è determinante se ce l'ha uno solo.** Vietare a chi muove una qualsiasi meccanica ribalta tra il 39% (Balzo) e il 56%
  (tutte le Magie) delle posizioni; vietarla all'avversario ne regala il 16–24%. Non ci sono meccaniche *inutili* nel senso di Jaffe.
- **Ma se le perdono tutti e due, chi vince non cambia** (§ 9.1: con ogni variante simmetrica vince sempre chi inizia). Le meccaniche
  contano come **riserva di mosse in più** rispetto all'avversario, non come fonte di strategie diverse: è lo stesso schema della
  contabilità delle Magie.
- La regola più importante di tutte è la **rotazione parziale** (fermarsi prima dell'allineamento): toglierla a un giocatore ribalta il
  62% delle posizioni. È il nucleo, e conferma che il nucleo è il cuore del gioco.
- **Il Balzo è la meccanica meno incisiva** (unica mossa vincente solo nello 0,9% delle posizioni vinte); Sonno è la Magia più decisiva
  (unica vincente nel 4,3%).
- Le restrizioni dell'apertura toccano solo le 302 posizioni del campione che sono in apertura, e lì pesano molto: vietare a chi muove di
  rigirare una testa già mossa ribalta 115 posizioni (38% di quelle in apertura); limitarlo a un solo scatto ne ribalta 210 (70%). La
  libertà di scegliere quanti scatti dare è decisiva in apertura.
- Nelle posizioni vinte dopo l'apertura, il **92,5%** contiene mosse che perdono e il **37%** ha **una sola** mossa vincente: le decisioni
  sono strette.

### 14.4 Altre verifiche richieste

| Fenomeno | Esito | Evidenza |
|---|---|---|
| Cicli di gioco | **impossibili**: la partita è finita (§ 5) | [A] |
| Stalli | nessuno; turni saltati rarissimi (8 su 1800 partite casuali) | [A]/[C] |
| Posizioni irrecuperabili | dopo la chiusura dell'apertura l'87,7% è già deciso per chi muove; la partita si recupera quindi solo con l'errore avversario | [A] |
| Mosse troppo potenti | nessuna mossa singola; il **conteggio** delle Magie, sì | [A] |
| Meccaniche marginali | **vittoria al risveglio** e **sconfitta per blocco da Rabbia**: togliendole il valore di ogni partenza resta identico; compaiono in meno del 4% delle Lune | [A]/[C] |
| Regole irrilevanti per il valore | chi inizia la Luna successiva (vincitore o perdente): stesso valore della partenza | [A] |

---

## 15. Punti di forza

| # | Punto di forza | Evidenza | Rilevanza / valore per il giocatore | Vantaggio sui comparabili | Originalità | Classe |
|---|---|---|---|---|---|---|
| 1 | **Nucleo di rotazione a gruppi** con arresto al primo allineamento | definito e finito (§ 5); genera una lotta di parità reale (87,7%) | alta: è l'identità del gioco | diverso da tutti i comparabili trovati | probabilmente originale [D] | **A** |
| 2 | **Profondità tattica** | ogni mezza mossa di ricerca vale fino a 7–8 mezze mosse; scala di 2500 Elo | alta per giocatori che amano calcolare | simile a Pentago/Onitama | — | **A** (sugli agenti) |
| 3 | **Software affidabile** | 0 differenze su 1 077 460 mosse; 334 test; bug del «passo» corretto | alta: le regole sono quelle dichiarate | — | — | **A** |
| 4 | **Scalabilità con l'altezza** | 4/5/6 teste cambiano la complessità (10⁸ → 10¹³ stati) senza cambiare regole | media: offre una progressione naturale | raro negli abstract | originale nel modo | **A** |
| 5 | **Durata breve** | 36–46 mezze mosse per Luna | alta per il mobile | come i comparabili | — | **A** |
| 6 | **Identità visiva e tematica** | totem, Fuoco, Magie con volti | probabilmente alta | superiore agli abstract astratti | — | **B** (non misurata) |
| 7 | **Ordinamento corretto dei bot** | ogni livello batte il precedente; dopo l'apertura Luna Grigia è più forte di ab6 | media: buona progressione per il giocatore solitario | — | — | **A** |
| 8 | **Potenziale di enigmi** | posizioni con una sola mossa vincente frequenti; oracolo disponibile | media | come Nim/Quarto | — | **C** |

**Una buona idea non è una buona implementazione**: il punto 1 è un'idea forte; la sua implementazione attuale è appesantita dalle regole
che gli stanno sopra (§ 16).

---

## 16. Criticità

### CRITICHE

| # | Criticità | Evidenza | Conseguenze | Intervento |
|---|---|---|---|---|
| C1 | **Vantaggio strutturale del primo giocatore** | a 4 teste vince sempre chi inizia, con tutte le regole e varianti provate [A]; 71% con il 2% d'errori [C] | la classifica Elo misurerà anche la moneta; i giocatori forti lo scopriranno | pie rule o compensazione calibrata col solutore (§ 20 A2) |
| C2 | **Strategia ridotta al conteggio delle Magie** | tabella del § 9.2 [A] | la decisione di lungo periodo è una sola e calcolabile; rischio di appiattimento quando i giocatori la scoprono | ripensare la simmetria delle Magie (§ 20 B1) |

### IMPORTANTI

| # | Criticità | Evidenza | Conseguenze | Intervento |
|---|---|---|---|---|
| I1 | **Regole inutilmente complicate** | ~25 regole; 4 livelli di tutorial; due regole senza effetto sul valore (risveglio, blocco da Rabbia) [A]; il Balzo non cambia la struttura del valore [A] | barriera d'ingresso alta; il costo cognitivo non compra decisioni nuove | togliere le regole marginali (§ 20 B2) |
| I2 | **Bot dell'app senza apertura** | libro e tabelle spenti con il Balzo; errori in apertura 43–58% [B] | i giocatori imparano da avversari che aprono a caso; l'enigma e i suggerimenti partono dalla fase peggiore | ricalcolare le tabelle (§ 20 A1) |
| I3 | **Instabilità del regolamento** | 34 cambi di regola in 14 giorni | ogni misura (anche questa) invecchia in pochi giorni; impossibile accumulare esperienza di gioco | congelare una versione |
| I4 | **Nessun dato umano** | nessuna risposta di playtest nel repository | divertimento, comprensione e tensione ignoti | playtest strutturato (§ 20 A4) |

### SECONDARIE

| # | Criticità | Evidenza | Intervento |
|---|---|---|---|
| S1 | Discrepanze regolamento/codice (Balzo che rompe il gruppo al Fuoco, Rabbia vietata su testa che non ruoterebbe, Sonno che libera anche sotto, Balzo assente dall'elenco delle azioni, data errata) | § 4.2 [B] | correggere il regolamento (§ 20 A3) |
| S2 | Equilibrio apparente nelle misure del progetto | i bot misurano ~50% solo perché sbagliano l'apertura [C] | misurare con l'oracolo, non con i bot |
| S3 | Apertura identica in ogni partita | partenza fissa con tutte le teste a 0 | partenza variabile (§ 20 C2) |

### OPPORTUNITÀ

| # | Opportunità | Evidenza |
|---|---|---|
| O1 | Un oracolo esatto a 4 teste per enigmi, analisi post-partita, suggerimenti | solutore in 10 minuti [B] |
| O2 | Il nucleo da solo come gioco «puro» (modalità Classica) | nucleo finito, scalabile, con valore calcolabile [A] |
| O3 | Altezza del totem come livello di difficoltà | complessità che cresce di 100× per testa [A] |

**Problemi legati al numero di giocatori**: non applicabile (gioco solo a due). **Durata**: adeguata. **Stalli**: assenti.

## 17. Confronto con i giochi similari individuati

### 17.1 Ricerca e scelta dei comparabili

La ricerca (web, BoardGameGeek, regolamenti, letteratura; dettagli in `comparison/confronto.md` e `sources/fonti.md`) ha cercato giochi con
almeno una di queste affinità: obiettivo di ultima mossa/parità; rotazione come azione principale; riordino di una colonna di pezzi; poteri
che sospendono una regola; formato abstract breve a due giocatori. Non ho trovato un gioco pubblicato che combini rotazione di pezzi
orientati, gruppi che si fondono all'allineamento e obiettivo di ultima mossa (la ricerca non è esaustiva: originalità **probabile**, [D]).

| Gioco | Autore, anno | Giocatori / durata | Regole fondamentali | Meccaniche | Esperienza | Somiglianze | Differenze |
|---|---|---|---|---|---|---|---|
| **Nim** | tradizionale; teoria C. L. Bouton, 1901–02 | 2 / minuti | si tolgono oggetti da un mucchio; chi prende l'ultimo vince | sottrazione, parità | puzzle matematico | vince l'ultima mossa; il nucleo di MAKOKA nasce come «Nim a incastro» | imparziale, soluzione chiusa (somma nim); niente gruppi né poteri |
| **Pentago** | T. Flodén, 2005 | 2 / ~10 min | piazza una pedina, ruota un quadrante di 90°; 5 in fila vince | piazzamento + rotazione | abstract veloce, colpi di scena dalla rotazione | la rotazione rimescola la posizione; risolto: vince il primo (Irving 2014) | obiettivo di allineamento spaziale, non di parità |
| **Quarto** | B. Müller, 1991 | 2 / 10–20 min | scegli il pezzo che l'avversario deve piazzare; 4 con un attributo comune vince | scelta per l'avversario | elegante, minimale | breve, informazione perfetta, risolto (patta) | patta possibile; nessuna rotazione |
| **Onitama** | S. Sato, 2014 (Arcane Wonders 2016) | 2 / 15–20 min | 5 carte movimento su 16, che passano da un giocatore all'altro | movimento da carte, partenza variabile | scacchi tascabili | abstract breve con «poteri» condivisi e contati (le carte) | cattura su scacchiera; la variabilità viene dalla partenza |
| **Santorini** (Poteri degli Dei) | G. Hamilton, 2004 / Roxley 2016 | 2–4 / 20 min | muovi e costruisci; vince chi sale al terzo piano | movimento, costruzione, poteri | abstract con identità forte | poteri che rompono una regola, come Sonno e Rabbia | poteri asimmetrici e permanenti (Dei) o monouso (Eroi), non contati |
| **Tiki Topple** | K. Meyers, 2008 (Gamewright) | 2–4 / 20–30 min (le fonti divergono) | carte che spostano su/giù o eliminano teste tiki in una fila | riordino, obiettivi segreti | family con bluff, molta fortuna | riordino di una colonna di teste totem (Volo, Balzo) e stesso immaginario | carte, informazione nascosta, punteggio |

### 17.2 Confronto qualitativo

Nessun punteggio numerico: i giudizi sono qualitativi [E], con il dato misurato tra parentesi quando c'è.

| Dimensione | MAKOKA | Comparabili |
|---|---|---|
| Originalità | Nucleo probabilmente originale (rotazione a gruppi con arresto al primo allineamento); Volo/Balzo e poteri a gettone sono meccaniche note | Quarto e Onitama: una sola idea originale, spinta fino in fondo |
| Semplicità delle regole | Bassa (~25 regole, 4 livelli di tutorial) | Nim, Quarto, Pentago: 1–3 regole; Onitama: regole semplici + 16 carte |
| Profondità strategica | Esiste (scala di agenti ampia, ricerca che paga fino a 7–8 mezze mosse) ma la strategia di partita si riduce al conteggio delle Magie [A/B] | Pentago, Onitama, Santorini: profondità riconosciuta senza un singolo fattore contabile dominante [E] |
| Varietà strategica | Bassa all'inizio: partenza sempre identica, 2 prime mosse vincenti su 20 a 4 teste [A] | Onitama e Santorini cambiano la partenza a ogni partita |
| Equilibrio competitivo | Vantaggio strutturale di chi inizia, totale con gioco perfetto (4 teste) e del 71% con un errore ogni 50 mosse [A/C] | Pentago: vince il primo (risolto), ma il vantaggio è invisibile a livello umano; Quarto: patta |
| Durata | Breve (Luna di 36–46 mezze mosse; online 3–5 min a testa) | Simile (10–20 min) |
| Accessibilità | Grafica e tutorial ottimi; regole d'eccezione numerose | Superiore nei minimali |
| Rigiocabilità | Non misurata su persone; partenza fissa; 3 altezze di totem e l'enigma del giorno aiutano | Onitama e Santorini progettati per la rigiocabilità |
| Interazione | Alta: ogni mossa modifica il totem condiviso; le Magie colpiscono direttamente la mossa avversaria | Alta in tutti gli abstract a due |
| Pianificazione | Tra le Lune (Magie) e nell'apertura (parità) | Santorini e Onitama: piani di posizione |
| Complessità decisionale | 11–15 opzioni, metà Magie | Pentago: ~36×8; Onitama: ≤ 10 |

La popolarità dei comparabili non è stata usata come metro di qualità.

## 18. Vantaggi competitivi

1. **Un nucleo che non somiglia a nulla di quanto ho trovato.** La rotazione di pezzi orientati che si fondono quando si allineano, con il
   vincolo dell'arresto al primo allineamento, genera una lotta di parità *visibile* (si vede il totem «chiudersi»), cosa che Nim non offre.
2. **La forza della ricerca paga a lungo.** A 4 e 5 teste ogni mezza mossa di calcolo in più vince l'80–98% contro il livello precedente
   fino a 6–7 mezze mosse [C]: il gioco premia il calcolo e distingue i livelli, una proprietà che molti abstract «leggeri» non hanno.
3. **Durata e formato** adatti al mobile: Lune brevi, partite di 5–10 minuti, enigma quotidiano.
4. **Identità visiva forte** (totem di animali, fuoco, Magie con faccia arrabbiata o addormentata): le regole hanno un'immagine.
5. **Un oracolo perfetto a disposizione dell'autore** (questo rapporto e la valutazione precedente): pochissimi progetti possono verificare
   ogni modifica di regola con un calcolo esatto prima di provarla.

## 19. Svantaggi competitivi

1. **Bilanciamento**: Pentago ha un vantaggio teorico del primo giocatore ma è invisibile agli umani; in MAKOKA il vantaggio emerge già con
   giocatori che sbagliano una mossa su 50 (71%) [C].
2. **Semplicità**: i comparabili migliori hanno 1–3 regole; MAKOKA ne ha un ordine di grandezza in più, quasi tutte negli strati aggiunti
   (Magie, Volo, Balzo) [B].
3. **Varietà della partenza**: Onitama (carte casuali) e Santorini (Dei) risolvono la ripetitività alla radice; MAKOKA parte sempre dallo
   stesso totem e a 4 teste ha 2 prime mosse vincenti su 20 [A].
4. **Leggibilità delle Magie**: in Santorini un potere è un'identità per tutta la partita; in MAKOKA due poteri con quattro eccezioni
   ciascuno, che durano una mossa, cambiano il totem in modo non locale [E].
5. **Il gioco a livello esperto si riduce a contare le Magie** (§ 14): i comparabili non hanno un singolo fattore contabile che decida.

**Posizionamento** [E]: un abstract per giocatori pazienti che amano i rompicapi di parità e il calcolo, con un'estetica più calda della media
degli abstract. Pubblico potenziale: giocatori di abstract su mobile, appassionati di enigmi quotidiani. Elementi riconoscibili: il totem che
si chiude verso il Fuoco, l'enigma del giorno. Nessuna previsione commerciale: non ci sono dati.

## 20. Proposte di miglioramento

In ordine di priorità. Ogni proposta che tocca le regole si può **verificare prima di provarla con le persone**: il solutore a 4 teste
calcola il valore della partenza in ~10 minuti (`technical/engine/exact.cpp`, una variante = poche righe in `Rules`).

### A. Correzioni necessarie

| # | Problema | Regola / parte | Modifica | Motivazione e beneficio | Effetti collaterali | Esperimento |
|---|---|---|---|---|---|---|
| A1 | Bot senza apertura (I2) | `voloBot.ts`, tabelle esatte | **ricalcolare libro d'apertura e tabelle con il Balzo** | i bot tornano a insegnare l'apertura; enigmi e suggerimenti corretti | nessuno | errori in apertura con l'oracolo prima/dopo |
| A2 | Vantaggio del primo (C1) | inizio partita | **regola della torta** (*pie rule*): dopo la prima mossa il secondo può scambiare i posti | il primo deve scegliere un'apertura «giusta»; teoricamente elimina il vantaggio; non tocca nulla del nucleo | rende ancora più importante conoscere le aperture; da spiegare | solutore: esiste una prima mossa che il secondo non vuole scambiare? quante? |
| A3 | Regolamento non allineato (S1) | regolamento v1.1 | documentare: Balzo che entra nel gruppo al Fuoco; Rabbia vietata anche su testa ferma; Sonno come muro sopra *e* sotto; Balzo nell'elenco delle azioni; data | le regole scritte devono essere quelle giocate | nessuno | rilettura con il motore |
| A4 | Nessun dato umano (I4) | processo | **playtest strutturato**: 15–20 persone, 3 partite ciascuna con Fiume Calmo, questionario di 8 domande (comprensione, regole sbagliate, divertimento, tensione, voglia di rigiocare) e registrazione delle partite | è l'unico modo di sapere se il gioco piace | tempo | analisi delle partite registrate con l'oracolo |
| A5 | Regole che cambiano ogni giorno (I3) | processo | **congelare una versione** per almeno 4 settimane | permette di accumulare esperienza e confrontare | rallenta le idee | — |

### B. Miglioramenti consigliati

| # | Problema | Modifica | Motivazione | Effetti collaterali | Esperimento |
|---|---|---|---|---|---|
| B1 | Strategia ridotta al conteggio (C2) | provare **Magie asimmetriche o non accumulabili**: per esempio 1 gettone per Luna non conservabile, oppure Magie scelte da un piccolo mazzo pubblico | spezza la regola «chi ha più Magie vince»; crea decisioni diverse | possibile nuovo squilibrio | solutore: tabella del § 9.2 per ogni variante |
| B2 | Regole marginali (I1) | **togliere la vittoria al risveglio e la sconfitta per blocco da Rabbia** (o almeno una delle due) | non cambiano il valore di nessuna partenza [A], sono rare (< 4% delle Lune) e costano due paragrafi di regolamento | il motore ha casi limite (turno senza mosse) da rivedere | solutore su posizioni campione, non solo partenze |
| B3 | Complessità d'ingresso | modalità di apprendimento a strati: nucleo → + Volo → + Magie → + Balzo, ognuna come gioco completo | il nucleo è già un gioco [A] | — | playtest A4 per strato |
| B4 | Misure di equilibrio | misurare l'equilibrio con agenti perfetti con errori (§ 9.3), non con i bot | evita di confondere errore e equilibrio | — | — |

### C. Modifiche sperimentali

| # | Idea | Perché provarla | Come verificarla |
|---|---|---|---|
| C1 | Una Magia in più al secondo giocatore **solo nella prima Luna** | a 4 teste una Magia di differenza ribalta la Luna: va calibrata | solutore: valore di Tre Lune con la variante |
| C2 | Partenza variabile (orientamenti iniziali estratti, o scelti a turno) | rompe la ripetitività delle aperture e le due mosse vincenti | quota di partenze vinte dal primo con il solutore |
| C3 | Apertura con piazzamento alternato degli orientamenti invece delle rotazioni | trasforma l'apertura in una scelta leggibile | solutore + playtest |
| C4 | Togliere il Balzo | non cambia la struttura del valore [A]; toglie 6 regole | playtest: si sente la differenza? |

### D. Modifiche sconsigliate

| # | Modifica | Perché no |
|---|---|---|
| D1 | Aggiungere nuove Magie, animali o poteri | il gioco soffre di troppe regole, non di poche; ogni aggiunta finora non ha cambiato la struttura del valore |
| D2 | Eliminare la rotazione a gruppi o l'arresto al primo allineamento | sono l'identità e la parte che funziona meglio |
| D3 | Introdurre il caso (dadi, pesca segreta) per «equilibrare» | cambierebbe la natura del gioco; il problema si risolve con la pie rule |
| D4 | Bilanciare guardando la quota di vittorie dei bot | i bot sbagliano l'apertura: misura l'errore, non l'equilibrio |

---

## 21. Potenziale di sviluppo

| Aspetto | Valutazione | Dimostrato o teorico |
|---|---|---|
| Miglioramento delle regole | alto: i problemi principali (primo giocatore, regole marginali) hanno rimedi verificabili col solutore | teorico, ma verificabile [B] |
| Spazio per strategie sofisticate | tattica lunga sì; strategia di lungo periodo oggi ridotta | dimostrato [A/C] |
| Espansioni e varianti | molte già esplorate (34 cambi); il valore del progetto sta nel togliere | [E] |
| Adattabilità ai livelli | buona: 4/5/6 teste + 4 bot ordinati | dimostrato sugli agenti [C] |
| Potenziale competitivo | limitato finché il primo giocatore ha un vantaggio strutturale | dimostrato a 4 teste [A], ipotesi a 6 [D] |
| Adattamento digitale | già fatto e solido (app, online, Elo, enigmi) | dimostrato [B] |
| Interesse nel tempo | **non determinabile** senza dati umani | — |

**Il miglior rapporto beneficio/costo** [E]: (1) ricalcolare le tabelle dei bot (A1: lavoro già fatto una volta, alto beneficio);
(2) pie rule (A2: una regola, una riga di codice, verificabile); (3) togliere le due regole marginali (B2: si accorcia il regolamento senza
cambiare il gioco); (4) il playtest (A4).

---

## 22. Giudizio indipendente

**1. Il gioco è valido?** Il **nucleo** sì: è un gioco di parità ben definito, finito, con profondità tattica misurata. Il **gioco completo**
funziona ma non è equilibrato con gioco esperto, e una parte delle sue regole non produce decisioni.

**2. Ha una propria identità?** Sì: il totem che si chiude verso il Fuoco, con i gruppi che si fondono, non somiglia a nessun gioco trovato.

**3. È originale o derivativo?** Il nucleo è probabilmente originale [D, ricerca non esaustiva]; gli strati aggiunti (poteri a gettoni,
riordino della colonna) sono meccaniche note.

**4. Le meccaniche funzionano bene insieme?** In parte. Rotazione, gruppi e Volo si integrano. Le Magie dominano: decidono la Luna per
conteggio. Il Balzo e le due regole di fine Luna aggiungono regole senza cambiare l'esito delle partenze [A].

**5. Le decisioni sono interessanti?** Dopo l'apertura sì: ~3 mosse buone su 10, combinazioni di 4–8 mezze mosse, Magie che spezzano il
totem. In apertura le decisioni sono decisive ma **illeggibili**: nessun agente euristico, né il bot migliore dell'app, le distingue.

**6. La profondità strategica è adeguata?** La profondità **tattica** è ampia; quella **strategica** è stretta (una sola decisione di lungo
periodo, contabile).

**7. L'equilibrio è soddisfacente?** **No.** Vince sempre chi inizia con gioco perfetto (4 teste, tutte le varianti) e il vantaggio emerge
già con giocatori forti ma fallibili (71%).

**8. È competitivo rispetto ai giochi similari?** Per identità e profondità tattica regge il confronto con Pentago e Onitama; per semplicità
e leggibilità no; per equilibrio ha un problema che Quarto non ha e che Pentago nasconde meglio.

**9. Difetti che l'autore potrebbe non riconoscere.**

- Che il **50% misurato coi bot sia un artefatto** dell'errore in apertura.
- Che le **Magie decidano per conteggio** e che il Balzo, l'ultima aggiunta, non abbia cambiato nulla nella struttura del valore.
- Che i **bot ufficiali aprano quasi a caso** da quando c'è il Balzo.
- Che due regole (risveglio, blocco) siano **senza effetto** sul valore delle partenze.
- Che **cambiare regole ogni giorno** impedisca di sapere se il gioco funziona.

**10. Modifiche indispensabili.** Correggere il vantaggio del primo (pie rule o equivalente, verificata); ricalcolare le tabelle dei bot;
allineare il regolamento; raccogliere dati umani.

**11. Continuare o riprogettare?** **Continuare il nucleo, riprogettare lo strato sopra.** Le Magie vanno ripensate per non ridursi a un
conteggio; le regole marginali vanno tolte; le aggiunte vanno fermate finché non ci sono dati.

**12. Potenziale reale.** Un abstract di nicchia, digitale, con una buona identità e un nucleo che può reggere un pubblico di appassionati di
rompicapi; non un gioco di massa. Il limite al potenziale oggi non è l'idea, è l'equilibrio e la quantità di regole.

---

## 23. Verdetto finale

### **PROGETTO DA RIVEDERE**

**Motivazione** (nessuna media automatica: il verdetto segue dai problemi strutturali).

- *Perché non «molto solido» o «promettente»*: due problemi **strutturali**, dimostrati e non di dettaglio: (1) chi inizia vince con gioco
  perfetto in ogni variante provata, e il vantaggio si vede già con giocatori forti; (2) la strategia si riduce al conteggio delle Magie.
  Un progetto promettente ha elementi interessanti e interventi da fare; qui l'intervento tocca la struttura di una delle due metà del gioco.
- *Perché non «debole»*: il nucleo è originale, finito, profondo sul piano tattico; il software è affidabile; i rimedi esistono e sono
  verificabili col solutore prima di qualsiasi playtest. I punti di forza superano le criticità **se** lo strato superiore viene ripensato.
- *Perché non «non ancora valutabile»*: le evidenze matematiche e computazionali sono sufficienti per giudicare struttura ed equilibrio.
  Resta **non valutata l'esperienza umana**: il verdetto riguarda il progetto come sistema di regole, non il divertimento.

**Limiti del verdetto**: i risultati esatti valgono per 4 teste; per 5–6 teste con le Magie sono estrapolazione [D] sostenuta da simulazioni
[C]. L'assenza di dati umani può cambiare il giudizio su accessibilità e divertimento, non su equilibrio e struttura.

---

## Il verdetto dell'esperto

Caro autore,

ha costruito un'idea che non avevo mai visto: teste che girano insieme quando si allineano, che non possono oltrepassare il primo
allineamento, che si chiudono verso il Fuoco. È un vero gioco di parità, finito, profondo nel calcolo: un agente che vede una mossa più
avanti batte quello precedente fino a otto volte su dieci, anche a sette mezze mosse di profondità. Questo è il **merito più importante** del
progetto, e il software che lo realizza è corretto: oltre un milione di mosse controllate senza una differenza.

Il **difetto più grave** è che a 4 teste, con gioco perfetto, vince sempre chi inizia, con le sue regole e con ogni variante che ho
provato. Il 50% che i bot misurano non lo smentisce: nasce dal fatto che i bot, in apertura, giocano quasi a caso. Un giocatore perfetto
che sbaglia una mossa su cinquanta vince da primo sette partite su dieci. Insieme a questo, le Magie decidono le Lune per conteggio: chi
inizia una Luna con almeno tante Magie quante l'avversario la vince. La parte del gioco che ha ricevuto più lavoro (Sonno, Rabbia, Volo,
Balzo, risveglio, blocco) produce più regole che decisioni; il Balzo, l'ultima aggiunta, non ha cambiato una sola casella della tabella
del valore.

La **distanza dai giochi similari** non è nell'idea, che regge il confronto con Pentago e Onitama, ma nella forma: quei giochi ottengono
una profondità simile con un decimo delle regole, e nessuno di loro chiede al giocatore di contare gettoni per sapere chi vincerà.

Da **preservare** a ogni costo: la rotazione a gruppi con l'arresto al primo allineamento. È l'identità di MAKOKA e la parte che
funziona meglio.

La **modifica più urgente**: smetta di aggiungere regole. Congeli una versione, introduca una regola contro il vantaggio del primo (la
regola della torta è la più semplice) e la verifichi con il calcolo esatto a 4 teste, che ora ha a disposizione e richiede dieci minuti.
Subito dopo ricalcoli le tabelle d'apertura dei bot, spente dall'arrivo del Balzo, e tolga le due regole che non cambiano nulla.

Il **futuro del progetto**: merita di essere sviluppato, ma togliendo, non aggiungendo. Il nucleo può sostenere un buon abstract digitale
di nicchia; lo strato delle Magie va ripensato perché offra scelte e non un conteggio. Nessuno ha ancora misurato se il gioco piace alle
persone: è la prossima prova, e va fatta su una versione ferma.

---

## 24. Fonti bibliografiche

**Metodologia**

- J. von Neumann, O. Morgenstern, *Theory of Games and Economic Behavior*, Princeton University Press, 1944.
- E. Zermelo, «Über eine Anwendung der Mengenlehre auf die Theorie des Schachspiels», *Proc. 5th Int. Congress of Mathematicians*, 1913.
- C. E. Shannon, «Programming a Computer for Playing Chess», *Philosophical Magazine* 41(314), 1950.
- C. E. Shannon, «A Mathematical Theory of Communication», *Bell System Technical Journal* 27, 1948 (entropia).
- L. V. Allis, *Searching for Solutions in Games and Artificial Intelligence*, tesi di dottorato, Università di Maastricht, 1994.
- J. Schaeffer et al., «Checkers Is Solved», *Science* 317(5844), 2007.
- A. Jaffe, A. Miller, E. Andersen, Y.-E. Liu, A. Karlin, Z. Popović, «Evaluating Competitive Game Balance with Restricted Play», *AIIDE*
  2012.
- M. E. Glickman, A. C. Jones, «Models and Rating Systems for Head-to-Head Competition», *Annual Review of Statistics and Its
  Application* 12:259–282, 2025.
- D. R. Hunter, «MM algorithms for generalized Bradley–Terry models», *Annals of Statistics* 32(1), 2004.
- R. A. Bradley, M. E. Terry, «Rank Analysis of Incomplete Block Designs», *Biometrika* 39, 1952.
- M. E. Glickman, «Example of the Glicko-2 system», 2012 (documentazione).
- E. B. Wilson, «Probable Inference, the Law of Succession, and Statistical Inference», *JASA* 22, 1927.
- L. Kocsis, C. Szepesvári, «Bandit Based Monte-Carlo Planning», *ECML* 2006 (UCT).
- M. H. Phan, J. R. Keebler, B. S. Chaparro, «The Development and Validation of the Game User Experience Satisfaction Scale (GUESS)»,
  *Human Factors* 58(8), 2016 (proposta come questionario per il playtest A4; non applicata: nessun dato umano).
- C. L. Bouton, «Nim, a Game with a Complete Mathematical Theory», *Annals of Mathematics* 3, 1901–1902.

**Giochi comparabili** (dettaglio e URL in `sources/fonti.md` e `comparison/confronto.md`)

- Pentago: T. Flodén, 2005; G. Irving, «Pentago is a first player win», 2014 (arXiv:1404.0743).
- Quarto: B. Müller, 1991 (Gigamic); L. Goossens, analisi completa (1998).
- Onitama: S. Sato, 2014; Arcane Wonders, 2016.
- Santorini: G. Hamilton, 2004; Roxley Games, 2016.
- Tiki Topple: K. Meyers, Gamewright, 2008.

**Fonti primarie del progetto**: repository `mzungu76/totemic` (codice `src/`, `docs/versioni.md`, `docs/passaggio-di-consegne.md`,
`public/regolamento/index.html` v1.1). La valutazione precedente dell'08/12 (`game-analysis/valutazione-2026-12-08/`) è stata letta
solo nella sintesi; nessun dato è stato ripreso.

---

## Appendice — Riproduzione

Tutto in `game-analysis/valutazione-2026-12-11/`.

| Passo | Comando |
|---|---|
| Compilare | `g++ -O2 -std=c++17 -o exact technical/engine/exact.cpp` (idem `tourney`, `errors`, `restricted`, `branching`, `validate`) |
| Validare il motore | `npx tsx technical/validation/dumpGames.ts 4 600 1 2 > d4.txt` poi `validate d4.txt` |
| Solutore esatto | `ulimit -s unlimited; exact 4 ufficiale 28 > ex4_ufficiale.csv` (varianti: `senzabalzo`, `magie0`, …) |
| Tornei | `tourney <teste> <Lune> <agenteA> <agenteB> <partite> <seme> <csv> [archivio]`; serie complete in `technical/engine/run_tornei*.sh` |
| Errori con oracolo | `errors 4 2 28 simulations/games/…txt` |
| Restricted play | `restricted 4 1 28 3000 11` |
| Analisi e grafici | `python3 technical/analysis/analizza.py $PWD` |
| PDF | `pandoc reports/rapporto.md -s -o reports/rapporto.html --css reports/stile.css && weasyprint reports/rapporto.html reports/rapporto.pdf` |

Ambiente: g++ 13, Python 3 (numpy, scipy, matplotlib), Node 22 con `tsx` per i soli adattatori di validazione.
