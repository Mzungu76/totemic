---
title: "VALUTAZIONE INDIPENDENTE DEL GIOCO – RAPPORTO SCIENTIFICO E COMPARATIVO"
subtitle: "MAKOKA (D. Mansetti) — regole del 07/12/2026, repository mzungu76/totemic, commit a895a75"
date: "8 dicembre 2026"
---

# 0. Copertina

**VALUTAZIONE INDIPENDENTE DEL GIOCO – RAPPORTO SCIENTIFICO E COMPARATIVO**

| | |
|---|---|
| Gioco | **MAKOKA** — duello astratto per due giocatori su un totem di 4, 5 o 6 teste |
| Autore | D. Mansetti |
| Versione analizzata | regole ufficiali del 07/12/2026 (Volo ufficiale, 3 Magie per partita, Tre Lune e Scintilla), regolamento v1.1, codice al commit `a895a75` |
| Data del rapporto | 8 dicembre 2026 |
| Laboratorio | strumenti scritti da zero per questa valutazione in `game-analysis/valutazione-2026-12-08/` (motore C++, solutore esatto, agenti, analisi statistica) |
| Dati umani | **nessuno** (database di playtest vuoto): la dimensione «esperienza dei giocatori» **non è validata** |

**Come leggere il rapporto.** Ogni risultato porta una classe di evidenza:
**A** dimostrato (prova matematica o calcolo esaustivo verificato), **B** computazionale (calcolo completo ma non verificato in modo
indipendente, o limitato a un sottoinsieme), **C** statistico (simulazioni, con intervallo di confidenza), **D** ipotesi (plausibile, non
verificata), **E** opinione (giudizio soggettivo del valutatore). Le spiegazioni in linguaggio semplice sono in riquadri «In parole
semplici».

# 1. Sintesi esecutiva

**Che cosa si è fatto.** Si è riscritto il gioco da zero in C++ partendo dal regolamento e dal codice, e lo si è confrontato mossa per
mossa con il codice dell'app su 738.403 posizioni di partite casuali: **zero differenze**. Su questo motore si sono costruiti un
solutore esatto, dieci tipi di giocatori artificiali e i tornei. Tutte le cifre sono riproducibili (semi fissi, script in `technical/`).

**I risultati principali.**

1. **Il gioco è finito e non ha patte** (classe A): ogni Luna termina sempre con un vincitore. Per il teorema di Zermelo uno dei due
   giocatori ha una strategia vincente.
2. **Con gioco perfetto vince chi inizia** (classe A a 4 teste, B a 5 e 6, calcolo esaustivo): a 4, 5 e 6 teste, sia nella Tre Lune
   sia nella Scintilla. La vittoria è però **stretta**: nella Tre Lune a 4 teste una sola prima mossa su 20 vince; nella Scintilla 3 su 20 (4 teste)
   e 3 su 25 (5 teste). Chi inizia deve trovare un percorso lungo (101–159 mezzi turni) in cui spesso esiste una sola mossa giusta.
3. **In pratica il vantaggio teorico non si vede**: tra giocatori artificiali di pari forza (dal casuale alla ricerca a 8 mezzi turni)
   chi inizia vince la partita e la prima Luna circa la metà delle volte (nessuna differenza sistematica, classe C, §8). Trovare la
   linea vincente richiede un gioco quasi perfetto: bastano pochi errori per perderla. Le **rimonte** però sono rare: chi perde una Luna
   e inizia la successiva la vince solo nel 37–46% dei casi tra gli agenti di ricerca a 4–5 teste e nel 21–32% a 6 teste, dove chi vince
   la prima Luna vince la partita nell'84–91% dei casi (C). È coerente con la teoria: per rimontare servono più Magie (§7.2).
4. **Ogni componente conta**: togliere al giocatore perfetto il Volo, le Magie, il Sonno, la Rabbia o i passi lunghi gli fa perdere la
   Luna che vinceva (classe A, restricted play esatto a 4 teste). Il Volo cambia anche il risultato teorico a 5 teste (senza Volo vince il
   secondo).
5. **Le Magie si comportano come una risorsa da gestire**: con gioco perfetto chi inizia una Luna la vince se ha **almeno tante Magie**
   quante l'avversario; la seconda Luna la vince chi la inizia solo con **più** Magie (classe A a 4 teste, B a 5 e 6: tabelle identiche).
6. **La scala di abilità è ampia**: tra agenti di forza crescente i risultati vanno da 1–10% a 90–99% (classe C). Ogni mezzo turno di
   calcolo in più rende fino alla profondità massima provata (9 mezzi turni: 65–90% di vittorie contro il livello sotto, §9). I bot dell'app
   rispettano la gerarchia dei livelli (§7.11). Le posizioni sono poche (circa un milione per Luna a 4 teste, meno di $10^{10}$ a 6), ma
   l'albero di una partita tra programmi forti è grande come quello di Othello o di Hex ($10^{68}$–$10^{97}$, §5.5).
7. **Difetti trovati**: una contraddizione tra regolamento e codice (uccello che «vede» una testa addormentata, §3.4), documentazione
   interna non aggiornata in testa a `docs/versioni.md`, nessun dato di gioco umano.

**Verdetto (§20): PROMETTENTE.** Il nucleo matematico è solido e verificato; l'equilibrio tra chi inizia e chi
risponde è buono, ma a 6 teste le rimonte nella Tre Lune sono rare; la varietà della partenza è
bassa e il regolamento ha molte eccezioni; mancano del tutto prove con persone.

# 2. Descrizione del gioco

MAKOKA è un duello astratto a informazione perfetta, senza caso (tranne il sorteggio di chi comincia la prima Luna). Il materiale è un
**totem** di 4, 5 o 6 teste animali impilate (dal basso: Orso, Bisonte, Lupo, Puma, Gufo, Aquila; con meno teste si tolgono quelle in
basso). Ogni testa guarda in una di **6 direzioni**; una sola, la direzione 0, guarda il **Fuoco**. Lo scopo è fare l'**ultima azione** che
porta tutte le teste a guardare il Fuoco (il **MAKOKA**).

- **Luna** = round. **Tre Lune**: vince chi ne vince due (modalità con classifica). **Scintilla**: una Luna sola.
- **Apertura**: ogni Luna parte con tutte le teste sul Fuoco; a turno si ruota una testa da sola di 1–5 scatti in senso orario; una testa
  non può tornare sul Fuoco (al più 5 scatti in tutta l'apertura); l'apertura finisce quando tutte le teste si sono mosse.
- **Partita**: le teste vicine che guardano nella stessa direzione sono **allineate** e ruotano insieme come gruppo; ogni rotazione si ferma
  al **primo allineamento** (con la testa sotto, con quella sopra o, per la base, con il Fuoco). La base allineata al Fuoco è ferma con il
  suo gruppo.
- **Volo**: l'Aquila o il Gufo (gli «uccelli»), se non allineati, scendono in un posto più basso; le teste in mezzo salgono di uno.
- **Magie**: 3 per tutta la partita, ognuna a scelta **Sonno** (la testa non ruota e non vale per gli allineamenti per la mossa
  dell'avversario; se l'avversario completa il totem mentre dorme, vince chi l'ha addormentata) o **Rabbia** (la testa allineata si stacca di
  uno scatto e per la mossa dell'avversario nessuna mossa può allinearla; se l'avversario resta senza mosse perde la Luna). Una Magia per
  animale per Luna; alla terza Luna sull'1-1, +1 Magia a testa fino a 3.
- **Chi comincia**: la prima Luna a sorte, le successive chi ha perso la precedente. Online: orologio di 3/4/5 minuti (4/5/6 teste) più
  3 secondi a mossa; chi lo esaurisce perde.

> **In parole semplici.** È un «gioco dell'ultima mossa»: tutti e due lavorano sullo stesso totem e vince chi mette l'ultimo pezzo al
> posto giusto. Il cuore strategico è non lasciare all'avversario la mossa che chiude.

# 3. Regole effettive

## 3.1 Fonti confrontate
Regolamento v1.1 (`public/regolamento/index.html`), note di versione (`docs/versioni.md`, sezione del 07/12/2026), codice delle regole
(`src/domain/interlock/model.ts`, `sleep.ts`), bot (`voloBot.ts`), server online (`src/online/match.ts`). Il codice è stato letto e
**eseguito in sola lettura** (importato da script esterni); nessun file del gioco è stato modificato.

## 3.2 Regole documentate e implementate
Tutte le regole elencate al §2 sono implementate come scritte. Il confronto automatico tra il motore indipendente e il codice dell'app
(classe A per i casi coperti) non ha trovato differenze:

| Altezza | Modalità | Partite casuali | Posizioni confrontate | Differenze | Lune | Vinte al risveglio | Turni saltati | Blocchi da Rabbia | Voli | Magie |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | Scintilla | 3000 | 64.854 | 0 | 3000 | 47 | 10 | 24 | 7.285 | 11.403 |
| 4 | Tre Lune | 3000 | 143.821 | 0 | 7521 | 87 | 19 | 41 | 16.057 | 20.568 |
| 5 | Scintilla | 3000 | 80.639 | 0 | 3000 | 43 | 5 | 21 | 8.446 | 14.243 |
| 5 | Tre Lune | 3000 | 165.005 | 0 | 7501 | 50 | 10 | 27 | 17.070 | 20.842 |
| 6 | Scintilla | 3000 | 96.736 | 0 | 3000 | 53 | 4 | 18 | 9.407 | 17.077 |
| 6 | Tre Lune | 3000 | 187.348 | 0 | 7517 | 54 | 6 | 7 | 17.714 | 20.988 |

Per ogni posizione si confrontano l'insieme delle mosse legali, lo stato successivo a ogni mossa, la fine della Luna, il vincitore e la
Luna successiva (`technical/engine/validate.cpp`, `technical/validation/dump.ts`). Inoltre il solutore esatto indipendente coincide con il
solutore dell'app (`sleepSolve`) su 3000 posizioni a 4 teste: **0 esiti diversi, 0 durate diverse**.

Il test automatico del repository passa: 32 file, 392 test (vitest).

## 3.3 Comportamenti implementati ma non scritti (o scritti solo implicitamente)

1. **Sonno sulla base allineata al Fuoco**: i gruppi sopra si liberano (a 4 teste, con Lupo, Puma e Gufo sul Fuoco e il Lupo, alla base,
   addormentato, diventano possibili le rotazioni del gruppo Puma–Gufo da 1 a 4 scatti). È coerente con «i legami con lei si sciolgono», ma il regolamento dice anche che la base sul
   Fuoco «non si muove più, e con lei tutte le teste del suo gruppo»: il caso merita una riga esplicita.
2. **Il gruppo sotto una testa addormentata non ha limite verso l'alto** (ruota fino a 5 scatti o fino al primo allineamento sotto; a 4 teste,
   con il Gufo addormentato, il Puma può ruotare da 1 a 4 scatti). È
   la conseguenza simmetrica della frase sul gruppo sopra, ma il regolamento la scrive solo per la testa sopra.
3. **Il volo verso il basso finisce sempre**: gli uccelli scendono soltanto, quindi i voli sono finiti. Non è scritto come garanzia nel
   regolamento, ma è vero (§4.3).
4. **Turno saltato e blocco da Rabbia** sono rari (0,1–0,3% delle Lune casuali per il salto; 0,1–0,8% per il blocco) ma esistono e sono
   gestiti come scritto.

## 3.4 Contraddizioni tra regolamento e codice
**C1 — L'uccello e la testa addormentata (incongruenza vera).** Il regolamento: la testa che dorme «non vale per gli allineamenti: i
legami con lei si sciolgono». Il codice dell'app (e, per fedeltà, il motore indipendente) **non** applica questa eccezione al controllo
«l'uccello può volare solo se non è allineato». Caso riprodotto (`technical/results/discrepanze.txt`): Aquila addormentata, Gufo che
guarda come lei → il Gufo può **ruotare** liberamente da 1 a 5 scatti (per la rotazione non è allineato) ma ha **0 voli** (per il volo è
allineato). Stessa testa, stesso istante, due risposte diverse. *Tipo*: difetto di specifica (il regolamento non dice quale delle due
regole prevale) più incoerenza di implementazione. *Gravità*: secondaria (situazione rara, nessun effetto sul bilanciamento misurato).
*Correzione*: decidere e scrivere una delle due; la più coerente è «la testa che dorme non conta neanche per il Volo».

**C2 — Documentazione interna non aggiornata.** La prima sezione di `docs/versioni.md` («Il gioco base: Classico più Sonno») descrive
ancora regole superate (Sonno «una volta a testa», «un solo effetto per animale per partita», partenze casuali e «regola della torta»).
Le regole in vigore sono nelle sezioni del 03/12 e 07/12 e nel regolamento v1.1. *Tipo*: documentazione. *Gravità*: secondaria, ma
fuorviante per chi riprende il progetto.

**C3 — Bug critico del server segnalato in precedenza: risolto.** L'analisi del 05/12 aveva trovato che il server accettava un
«passo» (scatti = −9) come mossa. Nel codice attuale la mossa è rifiutata (`src/online/match.ts`, riga 253). Classe A (lettura del codice).

## 3.5 Bug o difetti di regola?

- Non si sono trovati **bug** di implementazione nel motore delle regole (0 differenze su 738.403 posizioni). Classe A per le posizioni
  coperte, classe C come affermazione generale.
- C1 è un **difetto di regola** (ambiguità) che il codice risolve in un modo non dichiarato.
- Le osservazioni di bilanciamento (§8–11) sono **proprietà del gioco**, non bug.

# 4. Formalizzazione matematica

## 4.1 Stato
Uno stato $s \in S$ è la tupla
$$s = (n,\; \mathbf{o},\; \pi,\; \phi,\; z,\; r,\; t_1, t_2,\; p,\; \sigma,\; m)$$

- $n \in \{4,5,6\}$ teste; $\mathbf{o} \in \mathbb{Z}_6^n$ orientamenti (posizione 1 = base). In apertura $o_i$ coincide con gli scatti già
  fatti dalla testa $i$ (non può tornare a 0), quindi l'apertura è finita quando $o_i \neq 0$ per ogni $i$: lo stato dell'apertura è già
  contenuto in $\mathbf{o}$.
- $\pi$: le due posizioni occupate dagli uccelli (le altre teste mantengono il loro ordine).
- $\phi \subseteq \{1..n\}$: animali che hanno già ricevuto una Magia in questa Luna.
- $z, r \in \{\varnothing, 1..n\}$: testa addormentata, testa arrabbiata (al più una delle due attiva).
- $t_1, t_2 \in \{0..3\}$: Magie rimaste; $p$: punteggio in Lune; $\sigma$: chi ha iniziato la Luna; $m$: giocatore di turno.

## 4.2 Azioni, transizioni, esiti

- **Apertura**: $A(s) = \{(i,k) : 1 \le k,\; o_i + k \le 5\}$.
- **Partita**: rotazioni $(g,k)$ di ogni gruppo mobile $g$ con $1 \le k \le \min(\text{distanza dall'allineamento sotto}, \text{sopra}, 5)$;
  voli $(b \to j)$ con $j$ sotto $b$, $j$ non occupato dall'altro uccello, $b$ non allineato e non addormentato; Magie $\text{Sonno}(i)$,
  $\text{Rabbia}(i)$ se $t_m > 0$, nessuna Magia attiva, $i \notin \phi$ e (per la Rabbia) lo scatto non crea un allineamento. Se
  $A(s) = \varnothing$ si salta il turno.
- $T(s,a)$ è **deterministica**. Il caso entra solo nel sorteggio della prima Luna.
- **Fine della Luna**: MAKOKA (vince chi muove, o chi ha addormentato una testa se l'avversario completa durante il Sonno), oppure
  avversario senza mosse per la Rabbia (vince chi ha usato la Rabbia).
- **Utilità**: $U = +1$ al vincitore della partita (primo a 2 Lune nella Tre Lune, a 1 nella Scintilla), $-1$ all'altro. Gioco a somma
  zero, **senza patte**.

## 4.3 Il gioco è finito (classe A)
*Proposizione.* Ogni Luna termina in un numero finito di mosse.

*Dimostrazione (schema).* Definiamo per ogni coppia di vicini la distanza oraria $d_i = (o_{i+1} - o_i) \bmod 6$, e $d_0 = o_1$ per la base
rispetto al Fuoco; $d_i = 0$ significa «allineati». Sia $P = \sum_{i=0}^{n-1} i \cdot d_i$. Una rotazione di $k$ scatti del gruppo che va
dalla posizione $a$ alla posizione $b$ aumenta $d_{a-1}$ di $k$ (senza superare 6, cioè fermandosi all'allineamento) e diminuisce $d_b$
di $k$ (fermandosi a 0): $P$ cambia di $k\,(a-1) - k\,b \le -k < 0$. Dunque **ogni rotazione diminuisce strettamente $P$**, che è un
intero tra 0 e $5\,n(n-1)/2$. Gli unici eventi che possono far risalire $P$ sono i voli (finiti: gli uccelli scendono soltanto), le Magie
(al più 3 + 1 per giocatore) e il Sonno (dura una mossa). Tra due di questi eventi ci sono al più $5\,n(n-1)/2$ rotazioni; l'apertura
dura al più $5n$ mosse; un turno saltato richiede una Magia attiva. Quindi la Luna è finita, e la partita (al più 3 Lune) anche. $\square$

*Corollario (Zermelo / von Neumann–Morgenstern).* MAKOKA è un gioco finito, a due giocatori, a informazione perfetta, deterministico e
senza patte: **esattamente uno dei due giocatori ha una strategia vincente** da ogni posizione. Il calcolo dei §5–6 dice quale.

> **In parole semplici.** Le teste girano solo in un verso e ogni rotazione «consuma» un po' di distanza dal traguardo, quindi una Luna
> non può durare per sempre e non può finire in parità.

# 5. Analisi della complessità

## 5.1 Spazio degli stati
| Teste | Limite superiore della codifica (fase di gioco, una Luna, tutte le Magie) | Posizioni raggiungibili, Scintilla (3 Magie a testa) | Posizioni raggiungibili, tutte le 16 combinazioni di Magie | Stato del calcolo |
|---|---|---|---|---|
| 4 | $6^4 \cdot \binom42 \cdot 2^4 \cdot 9 \cdot 16 \approx 1{,}79 \cdot 10^7$ | 1.267.894 | 4.848.027 (27% del limite) | esatto, completo (A) |
| 5 | $\approx 4{,}38 \cdot 10^8$ | 32.061.440 (7% del limite) | — | esatto, completo per la Scintilla (A/B) |
| 6 | $\approx 9{,}3 \cdot 10^9$ | — (il calcolo rapido ne visita una parte) | — | esito esatto della Scintilla (B) |

Il limite è il prodotto dei campi della codifica (orientamenti, posizioni degli uccelli, animali già colpiti, testa addormentata o
arrabbiata, Magie rimaste); le posizioni raggiungibili sono contate dal solutore, che nella modalità completa le visita tutte (classe A).

**Effetto del Volo sulla dimensione.** 4 teste, Scintilla: 1.267.894 posizioni con il Volo contro 211.811 senza (×6,0); tutte le
combinazioni di Magie: 4.848.027 contro 816.755 (×5,9). 5 teste, Scintilla: 32.061.440 contro 3.210.178 (×10,0). Il Volo è la regola che
fa crescere di più lo spazio del gioco.

## 5.2 Fattore di ramificazione
| | 4 teste | 5 teste |
|---|---|---|
| Mosse medie in apertura (Scintilla) | 11,86 | 14,18 |
| Mosse medie in partita (media su tutte le posizioni raggiungibili, Scintilla) | 9,84 | 12,38 |
| Posizioni di partita con almeno un volo possibile | 64,6% | 71,3% |
| Posizioni di partita con una Magia possibile | 23,9% | 19,6% |

## 5.3 Complessità dell'albero di gioco
Stimata come in Allis (1994): $\log_{10}$ del prodotto del numero di mosse legali lungo le partite effettivamente giocate. Il programma
`technical/engine/tree` rigioca le 23.400 partite archiviate tra copie dello stesso agente, controlla che ogni mossa sia legale e che il
vincitore di ogni Luna sia quello registrato (nessuna partita scartata) e somma il logaritmo delle mosse legali a ogni mezzo turno, per
Luna e per partita intera. Le partite gemelle del disegno appaiato sono contate una volta. Classe C (misura su partite di agenti).

| Modalità | Teste | Partite di | Partite | Mezzi turni per partita | Mosse legali medie | log10 per Luna (media) | log10 partita (media) | mediana | 90° percentile |
|---|---|---|---|---|---|---|---|---|---|
| Tre Lune | 4 | Casuale | 400 | 49 | 10,7 | 18 | 47 | 46 | 62 |
| Tre Lune | 4 | Greedy | 400 | 73 | 10,0 | 27 | 68 | 68 | 90 |
| Tre Lune | 4 | Tattico (AB3) | 400 | 51 | 10,3 | 19 | 47 | 46 | 65 |
| Tre Lune | 4 | MCTS 1000 | 200 | 52 | 9,7 | 19 | 47 | 46 | 66 |
| Tre Lune | 4 | MCTS 5000 | 100 | 58 | 9,4 | 21 | 52 | 51 | 69 |
| Tre Lune | 4 | AB4 | 400 | 82 | 10,1 | 31 | 76 | 74 | 103 |
| Tre Lune | 4 | AB6 | 200 | 80 | 10,3 | 30 | 75 | 76 | 101 |
| Tre Lune | 4 | AB8 | 100 | 78 | 10,0 | 29 | 73 | 73 | 93 |
| Tre Lune | 4 | Perfetto ε=20% | 200 | 75 | 11,4 | 30 | 75 | 75 | 101 |
| Tre Lune | 4 | Perfetto ε=5% | 200 | 116 | 12,2 | 49 | 119 | 116 | 165 |
| Tre Lune | 4 | Perfetto | 200 | 181 | 13,0 | 83 | 190 | 173 | 274 |
| Tre Lune | 5 | Casuale | 400 | 56 | 12,7 | 23 | 57 | 56 | 75 |
| Tre Lune | 5 | Greedy | 400 | 79 | 11,8 | 33 | 78 | 76 | 106 |
| Tre Lune | 5 | Tattico (AB3) | 400 | 56 | 12,6 | 24 | 57 | 54 | 78 |
| Tre Lune | 5 | MCTS 1000 | 200 | 59 | 11,6 | 24 | 57 | 57 | 76 |
| Tre Lune | 5 | MCTS 5000 | 100 | 65 | 11,4 | 25 | 62 | 62 | 87 |
| Tre Lune | 5 | AB4 | 400 | 88 | 11,9 | 37 | 88 | 83 | 121 |
| Tre Lune | 5 | AB6 | 200 | 84 | 12,1 | 35 | 84 | 82 | 114 |
| Tre Lune | 5 | AB8 | 100 | 74 | 11,5 | 31 | 73 | 69 | 100 |
| Tre Lune | 6 | Casuale | 400 | 63 | 14,7 | 27 | 68 | 67 | 87 |
| Tre Lune | 6 | Greedy | 400 | 84 | 13,9 | 39 | 88 | 84 | 119 |
| Tre Lune | 6 | Tattico (AB3) | 400 | 60 | 14,7 | 28 | 65 | 63 | 87 |
| Tre Lune | 6 | MCTS 1000 | 200 | 70 | 13,5 | 29 | 71 | 70 | 93 |
| Tre Lune | 6 | MCTS 5000 | 100 | 75 | 12,8 | 30 | 75 | 74 | 99 |
| Tre Lune | 6 | AB4 | 400 | 92 | 13,7 | 43 | 97 | 92 | 133 |
| Tre Lune | 6 | AB6 | 200 | 88 | 13,9 | 43 | 93 | 90 | 123 |
| Tre Lune | 6 | AB8 | 100 | 82 | 13,2 | 37 | 84 | 81 | 109 |
| Scintilla | 4 | Casuale | 400 | 22 | 10,8 | 21 | 21 | 21 | 26 |
| Scintilla | 4 | Greedy | 400 | 38 | 9,6 | 35 | 35 | 35 | 45 |
| Scintilla | 4 | AB4 | 400 | 43 | 9,8 | 40 | 40 | 39 | 52 |
| Scintilla | 4 | AB6 | 200 | 41 | 9,8 | 38 | 38 | 37 | 49 |
| Scintilla | 4 | Perfetto ε=5% | 200 | 67 | 12,4 | 70 | 70 | 73 | 100 |
| Scintilla | 4 | Perfetto | 100 | 114 | 12,7 | 120 | 120 | 120 | 126 |
| Scintilla | 5 | Casuale | 400 | 26 | 12,9 | 27 | 27 | 27 | 34 |
| Scintilla | 5 | Greedy | 400 | 45 | 11,4 | 45 | 45 | 44 | 56 |
| Scintilla | 5 | AB4 | 400 | 51 | 11,6 | 51 | 51 | 51 | 66 |
| Scintilla | 5 | AB6 | 200 | 52 | 11,6 | 52 | 52 | 52 | 64 |
| Scintilla | 6 | Casuale | 400 | 32 | 14,9 | 35 | 35 | 34 | 44 |
| Scintilla | 6 | Greedy | 400 | 51 | 13,3 | 54 | 54 | 54 | 69 |
| Scintilla | 6 | AB4 | 400 | 59 | 13,4 | 62 | 62 | 61 | 78 |
| Scintilla | 6 | AB6 | 200 | 56 | 13,5 | 60 | 60 | 60 | 73 |


**Lettura.**

- Tra programmi forti (Greedy, AB4–AB8) una **partita Tre Lune** vale circa $10^{68}$–$10^{76}$ a 4 teste, $10^{73}$–$10^{88}$ a 5 e
  $10^{84}$–$10^{97}$ a 6: ogni testa in più aggiunge circa 9 ordini di grandezza, perché le mosse legali salgono da circa 10 a circa 14
  per mezzo turno.
- Il valore **dipende da chi gioca**: più i giocatori sono forti, più le Lune si allungano. Con gioco perfetto, misurabile solo a 4 teste,
  la partita vale in media $10^{190}$ (mediana $10^{173}$; 181 mezzi turni). AB8 a 5–6 teste chiude prima di AB6, quindi il suo albero è
  più piccolo.
- A 4 teste il valore per Luna coincide con la misura indipendente del §7.10 (AB6: 30,0 contro 30,2).
- La lunghezza di una Luna perfetta è di 73–109 mezzi turni a 4 teste e 159 a 5 teste (Scintilla).

## 5.4 Classificazione rispetto alla risoluzione (Allis 1994)
| Modalità | 4 teste | 5 teste | 6 teste |
|---|---|---|---|
| Scintilla | **fortemente risolta**: valore di ogni posizione raggiungibile (A) | **fortemente risolta** (A/B) | **debolmente risolta**: valore e strategia dalla posizione iniziale (B) |
| Tre Lune | **fortemente risolta** per ogni combinazione di Magie e punteggio (A) | **debolmente risolta** (B) | **debolmente risolta** (B) |

Le soluzioni sono state ottenute con un motore indipendente e controllate contro il solutore dell'app (3000 posizioni, 0 differenze);
per questo i risultati a 4 teste sono classe A. A 5 e 6 teste la verifica incrociata non è stata ripetuta (il solutore dell'app è
troppo lento): classe B.

## 5.5 Confronto con giochi astratti noti
Valori dei giochi classici dalla letteratura (Allis 1994 e lavori successivi). Sono stati controllati solo attraverso motori di ricerca,
perché da questo ambiente non erano raggiungibili i testi originali: dove le fonti non concordano è indicato. Classe E per i classici,
A/C per MAKOKA.

| Gioco | Posizioni ($\log_{10}$) | Albero di gioco ($\log_{10}$) | Stato | Nota |
|---|---|---|---|---|
| **MAKOKA 4 teste** | **6,1** (1.267.894 per Luna); **7,2** per la partita (15,8 milioni di voci: posizione + punteggio) | **68–76** Tre Lune tra programmi forti; **190** con gioco perfetto | fortemente risolto, in circa 30 s (A) | §5.1, §5.3 |
| **MAKOKA 5 teste** | **7,5** (Scintilla); ≥ 7,8 per la partita (calcolo rapido) | **73–88** | Scintilla fortemente risolta; Tre Lune debolmente (A/B) | §5.1, §5.3 |
| **MAKOKA 6 teste** | ≥ 8,8 per la partita (calcolo rapido); ≤ 10,0 per Luna (limite superiore) | **84–97** | debolmente risolto, in 26 minuti (B) | §5.1, §5.3 |
| Mulino | ≈ 10–11 | ≈ 50 | risolto, patta (Gasser 1996) | le fonti danno $10^{10}$ o $10^{11}$ posizioni; albero non verificato |
| Quixo | ≤ 12 ($3^{25}$, limite della codifica) | — | risolto, patta (Tanaka et al. 2020) | conteggio esatto non trovato |
| Awari | ≈ 12 | ≈ 32 | risolto | |
| Forza Quattro | ≈ 12,7 ($4{,}5 \cdot 10^{12}$) | ≈ 21 | risolto, vince chi inizia | altre fonti danno $10^{13}$–$10^{14}$ posizioni |
| Pentago | 15,5 ($3{,}0 \cdot 10^{15}$) | — | risolto, vince chi inizia (Irving 2014) | |
| Dama inglese | 20,7 ($5 \cdot 10^{20}$) | ≈ 31 | risolta, patta (Schaeffer et al. 2007) | |
| Othello | ≈ 28 | ≈ 58 | — | |
| Hex 11×11 | ≈ 57 | ≈ 98 | — | |
| Scacchi | ≈ 44–47 | ≈ 123 | — | posizioni: le stime variano |
| Go 19×19 | 170,3 ($2{,}08 \cdot 10^{170}$, Tromp 2016) | ≈ 360 o più | — | albero non verificato |

**Lettura.**

- **Per numero di posizioni MAKOKA è un gioco piccolo**: a 4 teste ha circa un milione di posizioni per Luna, un milione di volte meno di
  Forza Quattro; a 6 teste resta sotto $10^{10}$, la taglia del mulino. Nella classificazione di Allis è un gioco risolvibile per
  enumerazione, come Awari, il mulino e Forza Quattro, ed è infatti stato risolto su un normale computer a 4 core.
- **Per albero di gioco è un gioco grande**: una partita Tre Lune tra programmi forti sta tra Othello ($10^{58}$) e Hex ($10^{98}$), e a
  6 teste è vicina a Hex. Il confronto più corretto è questo, perché Allis misura i classici su partite tra buoni giocatori; il valore del
  gioco perfetto ($10^{190}$ a 4 teste) supera quello degli scacchi solo perché la linea vincente è lunghissima.
- **La distanza tra le due misure è insolita**: nella partita a 4 teste l'albero supera le posizioni di circa 60–70 ordini di grandezza, contro
  circa 10 della dama inglese, perché le stesse poche posizioni si ripresentano per strade diverse. Per un programma con memoria il gioco
  è quindi facile (B1); per una persona, che non può ricordare milioni di posizioni, resta profondo, come mostrano gli errori decisivi
  degli agenti (§7.9) e le posizioni con una sola mossa giusta (§9).
- **Limiti**: i valori di MAKOKA dipendono da chi gioca; a 5 e 6 teste manca il gioco perfetto; per i classici non sono stati consultati
  i testi originali.

# 6. Metodologie

## 6.1 Simulatore
Motore C++17 scritto da zero (`technical/engine/makoka.hpp`, 226 righe): stato compatto in 64 bit, generatore di mosse, transizioni,
fine Luna, passaggio alla Luna successiva, ricarica allo spareggio. Validato contro il codice dell'app (§3.2). Il codice dell'app è
usato **solo** come riferimento, importato in sola lettura da script TypeScript eseguiti in una cartella separata, mai modificato.

## 6.2 Solutore esatto
Ricerca in profondità con memoria di tutte le posizioni (`solver.hpp`). Modalità completa: valuta **tutte** le mosse di ogni posizione
(valore e durata della vittoria, quindi l'intero spazio raggiungibile). Modalità rapida: ordina le mosse e si ferma alla prima vincente
(solo l'esito). La partita a più Lune si risolve all'indietro: tabelle $V_3$ (spareggio) e $V_2$ (seconda Luna) per ogni combinazione di
Magie, poi la prima Luna con quelle tabelle come esiti.

## 6.3 Agenti
| Agente | Algoritmo | Valutazione | Profondità / budget | Limiti |
|---|---|---|---|---|
| Casuale (`rand`) | mossa legale uniforme | — | — | riferimento minimo |
| Greedy (`greedy`) | vince subito se può; altrimenti evita le mosse che lasciano una vittoria immediata; preferisce non spendere Magie | regole fisse | 1–2 mezzi turni | non pianifica |
| Tattico (`tact`) | alpha-beta | come AB | 3 mezzi turni | orizzonte corto |
| Alpha-beta (`abD`) | negamax alpha-beta con tabella delle trasposizioni, mosse in ordine casuale | terminale ±(1000 − mezzi turni); altrimenti 30 × (Magie proprie − Magie avversarie) | D = 1…9 | la valutazione non «vede» la geometria del totem |
| MCTS (`mctsN`) | UCT, c = 1, simulazioni casuali fino a fine Luna | vittoria di Luna + 0,03 × differenza di Magie | N = 1000 o 5000 iterazioni | simulazioni casuali deboli |
| Perfetto (`perf`) | oracolo esatto (solo 4 teste) | valore esatto | completo | sceglie a caso tra le mosse che vincono; se perde, tra quelle che resistono di più |
| Perfetto con errori (`eps5`, `eps20`) | come `perf` ma con probabilità 5% o 20% gioca una mossa a caso | — | — | modello di giocatore forte ma umano |
| Ristretti (`ab6-X`) | AB6 a cui si toglie una possibilità (X = Volo, Magie, Sonno, Rabbia, solo rotazioni, rotazioni di 1 o ≤ 2 scatti) | come AB | 6 | per il restricted play |
| Bot del repository | `voloBotMove` (livelli 0–3: Lepre Veloce, Fiume Calmo, Falco Notturno, Luna Grigia), codice dell'app | quella dell'app | a tempo (0,15 / 0,6 / 2,5 / 6 s per mossa) | il risultato dipende dal tempo e dal carico della macchina |

Tempi e nodi per mossa sono registrati in ogni CSV (`msA`, `nodesA`, …).

## 6.4 Disegno dei tornei e statistica

- **Partite appaiate**: le partite $2k$ e $2k+1$ usano lo stesso seme con i ruoli scambiati (chi inizia la prima Luna). Nei confronti
  tra agenti diversi questo riduce la varianza. **Nel self-play (stesso agente) le due partite gemelle sono identiche**: si conta quindi
  solo una partita per coppia (correzione applicata in `analyze.py`).
- **Punteggio** $= (V + 0{,}5\,P)/N$ (qui $P = 0$: non esistono patte).
- **Intervalli di confidenza** al 95% di Wilson; **test binomiale esatto** bilaterale contro 50%.
- **Rating**: modello di Bradley–Terry con un parametro per il vantaggio di chi inizia, stimato per massima verosimiglianza, in scala Elo,
  con intervalli bootstrap (200 repliche, partite ricampionate dentro ogni coppia). Glicko-2 non è usato: con agenti fissi e partite
  simultanee non aggiunge informazione rispetto a Bradley–Terry (Glickman & Jones 2025).
- **Dimensione del campione**: per distinguere 55% da 50% con $\alpha = 0{,}05$ e potenza 0,8 servono 783 partite distinte; per 60%
  contro 50%, 194; per un intervallo di ±5 punti a $p = 0{,}5$, 385; di ±7 punti, 196.
  **Scelta del numero di partite.** Per le coppie tra agenti diversi l'obiettivo è stabilire l'ordine di forza: 200 partite danno ±7 punti
  e rilevano con potenza 0,8 differenze di 10 punti (60% contro 50%). Per il vantaggio di chi inizia l'obiettivo è escludere un vantaggio
  pratico rilevante: 400 partite distinte danno ±5 punti (agenti veloci); per gli agenti lenti (AB8, MCTS 5000) 100–200 partite, con
  intervalli più larghi dichiarati in tabella. Per il restricted play 400 partite (±5 punti). Un vantaggio della prima mossa inferiore a
  5 punti **non** è escluso dai campioni usati.
- **Errori decisivi** (solo 4 teste): ogni mossa è giudicata dall'oracolo esatto; è un errore la mossa che trasforma una posizione vinta in
  una persa (l'unico tipo di errore che esiste in un gioco senza patte).


# 7. Risultati

## 7.1 Risultati esatti: chi vince con gioco perfetto
| Modalità | Teste | Vincitore | Durata della vittoria (mezzi turni, prima Luna) | Prime mosse vincenti | Classe |
|---|---|---|---|---|---|
| Scintilla | 4 | **chi inizia** | 109 | 3 su 20: Lupo di 4, Gufo di 5, Aquila di 4 | A |
| Scintilla | 5 | **chi inizia** | 159 | 3 su 25: Bisonte di 2, Lupo di 1, Aquila di 2 | A/B |
| Scintilla | 6 | **chi inizia** | non calcolata (modalità rapida) | non calcolate | B |
| Tre Lune | 4 | **chi inizia** | 101 | **1 su 20**: Puma di 4 | A |
| Tre Lune | 5 | **chi inizia** | non calcolata (modalità rapida) | non calcolate | B |
| Tre Lune | 6 | **chi inizia** | non calcolata (modalità rapida) | non calcolate | B |

A 4 teste il totem è, dal basso, Lupo, Puma, Gufo, Aquila; a 5 teste c'è il Bisonte alla base. Negli archivi delle partite la notazione è `i+k` = ruotare di $k$ scatti la testa in posizione $i$ (0 = base), `Si`/`Ri` = Sonno/Rabbia sulla testa $i$, `Vi>j` = volo dalla posizione $i$ alla $j$.

Costo dei calcoli (un core, 2026): Tre Lune a 4 teste completa 34 s; a 5 teste rapida 94 s (58,8 milioni di posizioni visitate); a 6
teste rapida 1549 s (686 milioni di posizioni visitate, tabelle $V_3$ e $V_2$ comprese). La modalità rapida dimostra l'esito ma non calcola
la durata né l'insieme delle mosse vincenti.

> **In parole semplici.** Se tutti e due giocassero senza mai sbagliare, vincerebbe sempre chi comincia. Ma per riuscirci deve trovare,
> alla prima mossa, l'unica giusta su venti, e poi non sbagliarne nessuna per una cinquantina di turni.

## 7.2 Le Magie decidono le Lune (gioco perfetto)
Tabella delle Lune (identica a 4, 5 e 6 teste con il Volo): chi **inizia** una Luna decisiva la vince se e solo se ha **almeno tante Magie**
quante l'avversario ($a \ge b$). Classe A (4 teste), B (5 e 6 teste).

| $a$ \\ $b$ | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| 0 | inizia | secondo | secondo | secondo |
| 1 | inizia | inizia | secondo | secondo |
| 2 | inizia | inizia | inizia | secondo |
| 3 | inizia | inizia | inizia | inizia |

**Seconda Luna** (la inizia chi ha perso la prima, $a$ = sue Magie, $b$ = di chi è avanti): chi la inizia vince la partita solo se ha
**più** Magie ($a > b$): con $a = 1, 2$ contro $b = 0$; con $a = 3$ contro $b \le 1$. A parità di Magie vince chi ha vinto la prima Luna.
Identica a 4, 5 e 6 teste (A per 4 teste, B per 5 e 6).

Conseguenze (classe A per 4 teste):

- **Risparmiare conta**: chi vince la prima Luna spendendo meno Magie dell'avversario ha la partita vinta.
- **La regola «inizia chi ha perso» non basta a rimontare** con gioco perfetto a parità di Magie; serve averne di più.
- Lune brevi o lunghe: con $a = b = 0$ la vittoria di chi inizia arriva in 73 mezzi turni; con $a = b = 3$ in 109. Le perdite con meno
  Magie sono rapide (14–44 mezzi turni).

**Senza Volo** la tabella cambia a 5 teste: con $a = b = 2$ e $a = b = 3$ vince il secondo, e la Scintilla a 5 teste è vinta **dal
secondo** (in 104 mezzi turni, nessuna delle 25 prime mosse vince). Il Volo rende quindi uniforme la regola «$a \ge b$» a tutte le altezze.

## 7.3 Restricted play esatto (4 teste)
Si toglie una possibilità a un solo giocatore e si ricalcola il valore esatto della Luna (Jaffe et al. 2012, qui in versione esatta).

| Restrizione (a un solo giocatore) | 3 Magie a testa: ristretto chi inizia | 3 Magie: ristretto il secondo | 1 Magia a testa | 0 Magie |
|---|---|---|---|---|
| nessuna | vince chi inizia | vince chi inizia | vince chi inizia | vince chi inizia |
| senza Volo | **vince il secondo** | vince chi inizia | come con 3 | come con 3 |
| senza Magie | **vince il secondo** | vince chi inizia | come con 3 | non applicabile |
| senza Sonno | **vince il secondo** | vince chi inizia | come con 3 | non applicabile |
| senza Rabbia | **vince il secondo** | vince chi inizia | come con 3 | non applicabile |
| solo rotazioni | **vince il secondo** | vince chi inizia | come con 3 | non applicabile |
| rotazioni di 1 scatto | **vince il secondo** | vince chi inizia | come con 3 | come con 3 |
| rotazioni fino a 2 scatti | **vince il secondo** | vince chi inizia | come con 3 | come con 3 |

**Lettura** (classe A): *ogni* componente è necessario al gioco perfetto di chi inizia: togliendone uno qualunque perde la Luna che
vinceva. Nessuna restrizione invece salva il secondo. Non esiste quindi una «strategia semplice» (solo rotazioni, solo passi corti, mai
Magie) che basti per vincere. È un risultato binario: dice che il componente serve, non quanto spesso.

## 7.4 L'apertura: chi la chiude di solito perde (gioco perfetto)
Dei 625 totem con cui si può chiudere l'apertura a 4 teste (tutte le teste mosse, ognuna su 1–5), l'avversario di chi chiude, che muove
subito dopo, vince l'**87,0%** con 3 Magie a testa (85,8% con 2, 86,1% con 1, 86,7% con 0); senza Volo 83,0–84,3%. Classe A.

> **In parole semplici.** La fine dell'apertura è il primo momento critico: chi muove l'ultima testa ancora sul Fuoco consegna quasi
> sempre all'altro una posizione vinta. È la stessa logica di Dots and Boxes (chi apre la prima catena lunga perde).

## 7.5 Incongruenza C1: cambia qualcosa?
Ricalcolando il gioco con la lettura del regolamento («la testa che dorme non conta neanche per il Volo», variabile `MAKOKA_C1`):
4 teste, Tre Lune e tabella delle Lune **identiche** (stessa unica prima mossa vincente, il Puma di 4, stesse tabelle $V_2$ e $V_3$); cambiano solo
alcune durate (perdite con 0 Magie: 13 invece di 11 mezzi turni) e la quota di posizioni con un volo possibile (64,6% → 66,4%). 5 teste,
Scintilla: ancora vince chi inizia. Classe A (4 teste), B (5 teste). In partite casuali la situazione C1 si presenta però in circa
**4 Lune su 10** (38,2% a 4 teste, 39,7% a 5, 39,9% a 6; 2,0–2,7% delle posizioni; 16–22% delle posizioni in cui una testa dorme):
non è un caso raro, e un giocatore può incontrarla spesso. Classe C (20.000 Lune casuali per altezza, `technical/engine/c1freq.cpp`).


## 7.6 Simulazioni: panoramica
Tutte le partite sono state giocate dal motore indipendente con semi fissi (`technical/engine/run_sims.sh`, `run_oracle.sh`); ogni partita
è archiviata mossa per mossa in `simulations/games/`. Totale: 46.400 partite simulate (prima della rimozione delle partite
gemelle del self-play), più le 150 partite dei bot del repository (§7.11). I tempi sono misurati con 3–4 processi in parallelo sulla stessa
macchina (4 core) e vanno letti come ordini di grandezza.

**Costo degli agenti** (tempo e nodi per mossa, da tutte le partite):

| Teste | Agente | ms per mossa (circa) | nodi per mossa (circa) |
|---|---|---|---|
| 4 | Casuale | 0,000 | 11 |
| 4 | Greedy | 0,012 | 10 |
| 4 | Tattico (AB3) | 0,063 | 313 |
| 4 | MCTS 1000 | 2,046 | 7.341 |
| 4 | MCTS 5000 | 9,873 | 31.545 |
| 4 | AB4 | 0,206 | 1.230 |
| 4 | AB6 | 1,903 | 10.843 |
| 4 | AB8 | 11,759 | 52.136 |
| 4 | Perfetto ε=20% | 0,004 | 11 |
| 4 | Perfetto ε=5% | 0,003 | 12 |
| 4 | Perfetto | 0,003 | 13 |
| 5 | Casuale | 0,000 | 13 |
| 5 | Greedy | 0,027 | 12 |
| 5 | Tattico (AB3) | 0,099 | 473 |
| 5 | MCTS 1000 | 3,257 | 9.278 |
| 5 | MCTS 5000 | 15,058 | 41.053 |
| 5 | AB4 | 0,429 | 2.000 |
| 5 | AB6 | 5,524 | 21.263 |
| 5 | AB8 | 35,955 | 121.007 |
| 6 | Casuale | 0,000 | 15 |
| 6 | Greedy | 0,031 | 14 |
| 6 | Tattico (AB3) | 0,141 | 652 |
| 6 | MCTS 1000 | 5,048 | 11.178 |
| 6 | MCTS 5000 | 17,066 | 50.346 |
| 6 | AB4 | 0,581 | 3.095 |
| 6 | AB6 | 8,868 | 36.360 |
| 6 | AB8 | 78,414 | 252.019 |


## 7.7 Scala tra agenti e rating
Ogni coppia gioca 200 partite appaiate (100 semi × 2 ruoli). Punteggio = vittorie / partite (non ci sono patte).

| Teste | Agente A | Agente B | Partite | Punteggio di A % | IC 95% | p |
|---|---|---|---|---|---|---|
| 4 | Casuale | Greedy | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 4 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 4 | Greedy | Tattico (AB3) | 200 | 1,5 | 0,5–4,3 | < 0,001 |
| 4 | Greedy | MCTS 1000 | 200 | 36,5 | 30,1–43,4 | < 0,001 |
| 4 | Tattico (AB3) | MCTS 1000 | 200 | 76,5 | 70,2–81,8 | < 0,001 |
| 4 | Tattico (AB3) | AB4 | 200 | 4,0 | 2,0–7,7 | < 0,001 |
| 4 | Tattico (AB3) | AB6 | 200 | 1,0 | 0,3–3,6 | < 0,001 |
| 4 | MCTS 1000 | MCTS 5000 | 200 | 12,5 | 8,6–17,8 | < 0,001 |
| 4 | MCTS 1000 | AB4 | 200 | 6,5 | 3,8–10,8 | < 0,001 |
| 4 | MCTS 5000 | AB4 | 200 | 23,5 | 18,2–29,8 | < 0,001 |
| 4 | MCTS 5000 | AB6 | 200 | 1,5 | 0,5–4,3 | < 0,001 |
| 4 | AB4 | AB6 | 200 | 10,0 | 6,6–14,9 | < 0,001 |
| 4 | AB4 | AB8 | 200 | 18,0 | 13,3–23,9 | < 0,001 |
| 4 | AB6 | AB8 | 200 | 44,0 | 37,3–50,9 | 0,104 |
| 4 | Perfetto ε=20% | AB4 | 200 | 13,0 | 9,0–18,4 | < 0,001 |
| 4 | Perfetto ε=20% | AB6 | 200 | 3,5 | 1,7–7,0 | < 0,001 |
| 4 | Perfetto ε=20% | AB8 | 200 | 3,0 | 1,4–6,4 | < 0,001 |
| 4 | Perfetto ε=5% | AB6 | 200 | 54,0 | 47,1–60,8 | 0,289 |
| 4 | Perfetto ε=5% | AB8 | 200 | 47,5 | 40,7–54,4 | 0,525 |
| 4 | Perfetto ε=5% | Perfetto ε=20% | 200 | 81,5 | 75,5–86,3 | < 0,001 |
| 4 | Perfetto | AB8 | 200 | 100,0 | 98,1–100,0 | < 0,001 |
| 4 | Perfetto | Perfetto ε=20% | 200 | 100,0 | 98,1–100,0 | < 0,001 |
| 4 | Perfetto | Perfetto ε=5% | 200 | 96,0 | 92,3–98,0 | < 0,001 |
| 5 | Casuale | Greedy | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 5 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 5 | Greedy | Tattico (AB3) | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 5 | Greedy | MCTS 1000 | 200 | 42,5 | 35,9–49,4 | 0,040 |
| 5 | Tattico (AB3) | MCTS 1000 | 200 | 87,0 | 81,6–91,0 | < 0,001 |
| 5 | Tattico (AB3) | AB4 | 200 | 2,0 | 0,8–5,0 | < 0,001 |
| 5 | Tattico (AB3) | AB6 | 200 | 1,5 | 0,5–4,3 | < 0,001 |
| 5 | MCTS 1000 | MCTS 5000 | 200 | 16,0 | 11,6–21,7 | < 0,001 |
| 5 | MCTS 1000 | AB4 | 200 | 5,5 | 3,1–9,6 | < 0,001 |
| 5 | MCTS 5000 | AB4 | 200 | 16,0 | 11,6–21,7 | < 0,001 |
| 5 | MCTS 5000 | AB6 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 5 | AB4 | AB6 | 200 | 10,5 | 7,0–15,5 | < 0,001 |
| 5 | AB4 | AB8 | 200 | 6,0 | 3,5–10,2 | < 0,001 |
| 5 | AB6 | AB8 | 200 | 38,5 | 32,0–45,4 | 0,001 |
| 6 | Casuale | Greedy | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 6 | Casuale | MCTS 1000 | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 6 | Greedy | Tattico (AB3) | 200 | 1,0 | 0,3–3,6 | < 0,001 |
| 6 | Greedy | MCTS 1000 | 200 | 40,5 | 33,9–47,4 | 0,009 |
| 6 | Tattico (AB3) | MCTS 1000 | 200 | 81,5 | 75,5–86,3 | < 0,001 |
| 6 | Tattico (AB3) | AB4 | 200 | 1,5 | 0,5–4,3 | < 0,001 |
| 6 | Tattico (AB3) | AB6 | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 6 | MCTS 1000 | MCTS 5000 | 200 | 20,0 | 15,0–26,1 | < 0,001 |
| 6 | MCTS 1000 | AB4 | 200 | 7,0 | 4,2–11,4 | < 0,001 |
| 6 | MCTS 5000 | AB4 | 200 | 26,5 | 20,9–33,0 | < 0,001 |
| 6 | MCTS 5000 | AB6 | 200 | 2,0 | 0,8–5,0 | < 0,001 |
| 6 | AB4 | AB6 | 200 | 7,5 | 4,6–12,0 | < 0,001 |
| 6 | AB4 | AB8 | 200 | 11,5 | 7,8–16,7 | < 0,001 |
| 6 | AB6 | AB8 | 200 | 41,0 | 34,4–47,9 | 0,013 |


**Rating di Bradley–Terry** (scala Elo, Casuale = 0; intervalli bootstrap al 95%, 200 repliche). Con risultati del 100% o dello 0% il
modello non ha un massimo finito: una leggera penalità sui parametri lo stabilizza, quindi le distanze dagli estremi (Casuale, Perfetto)
sono **limiti inferiori** più che stime. A 6 teste gli intervalli sono molto larghi e asimmetrici perché il Casuale, che fa da zero
della scala, vince 1 sola partita su 400 contro Greedy e MCTS 1000: l'incertezza sul punto zero si trascina su tutti. Le **distanze**
tra agenti vicini (per esempio AB6–AB8) sono molto più precise dei valori assoluti.

| Teste | Agente | Elo (Casuale = 0) | IC 95% bootstrap |
|---|---|---|---|
| 4 | Casuale | 0 | 0–0 |
| 4 | Greedy | 1.607 | 1.587–1.623 |
| 4 | Tattico (AB3) | 1.995 | 1.954–2.047 |
| 4 | MCTS 1000 | 1.768 | 1.738–1.803 |
| 4 | MCTS 5000 | 2.141 | 2.067–2.220 |
| 4 | AB4 | 2.398 | 2.331–2.474 |
| 4 | AB6 | 2.676 | 2.606–2.757 |
| 4 | AB8 | 2.686 | 2.609–2.776 |
| 4 | Perfetto ε=20% | 2.174 | 2.105–2.260 |
| 4 | Perfetto ε=5% | 2.651 | 2.573–2.738 |
| 4 | Perfetto | 3.350 | 3.237–3.550 |
| 5 | Casuale | 0 | 0–0 |
| 5 | Greedy | 1.689 | 1.674–1.706 |
| 5 | Tattico (AB3) | 2.120 | 2.084–2.160 |
| 5 | MCTS 1000 | 1.795 | 1.769–1.821 |
| 5 | MCTS 5000 | 2.138 | 2.071–2.212 |
| 5 | AB4 | 2.502 | 2.445–2.581 |
| 5 | AB6 | 2.894 | 2.819–2.981 |
| 5 | AB8 | 2.976 | 2.896–3.068 |
| 6 | Casuale | 0 | 0–0 |
| 6 | Greedy | 983 | 787–1.691 |
| 6 | Tattico (AB3) | 1.357 | 1.153–2.081 |
| 6 | MCTS 1000 | 1.119 | 916–1.840 |
| 6 | MCTS 5000 | 1.454 | 1.240–2.203 |
| 6 | AB4 | 1.709 | 1.494–2.459 |
| 6 | AB6 | 2.096 | 1.878–2.862 |
| 6 | AB8 | 2.134 | 1.921–2.907 |

Vantaggio di chi inizia stimato nel modello: 4 teste 5 Elo (IC -6…16); 5 teste -1 Elo (IC -14…13); 6 teste 1 Elo (IC -11…13).


> **In parole semplici.** Tra il giocatore casuale e quello perfetto c'è una scala lunga e regolare di livelli intermedi, e ogni gradino
> batte nettamente quello sotto. È il segno di un gioco in cui l'abilità conta.

## 7.8 Profondità di calcolo
Partite tra alpha-beta a profondità $d$ e $d-1$ (200 partite per confronto):

| Teste | Confronto | Partite | Vince il più profondo % | IC 95% | ms per mossa (più profondo) | nodi per mossa (più profondo) |
|---|---|---|---|---|---|---|
| 4 | AB2 contro AB1 | 200 | 100,0 | 98,1–100,0 | 0,03 | 174 |
| 4 | AB3 contro AB2 | 200 | 98,0 | 95,0–99,2 | 0,08 | 317 |
| 4 | AB4 contro AB3 | 200 | 96,0 | 92,3–98,0 | 0,53 | 1.324 |
| 4 | AB5 contro AB4 | 200 | 98,5 | 95,7–99,5 | 1,20 | 3.214 |
| 4 | AB6 contro AB5 | 200 | 69,0 | 62,3–75,0 | 1,81 | 10.193 |
| 4 | AB7 contro AB6 | 200 | 67,0 | 60,2–73,1 | 10,76 | 20.613 |
| 4 | AB8 contro AB7 | 200 | 65,5 | 58,7–71,7 | 23,39 | 51.446 |
| 4 | AB9 contro AB8 | 200 | 80,5 | 74,5–85,4 | 21,64 | 93.593 |
| 5 | AB2 contro AB1 | 200 | 100,0 | 98,1–100,0 | 0,04 | 257 |
| 5 | AB3 contro AB2 | 200 | 98,0 | 95,0–99,2 | 0,09 | 474 |
| 5 | AB4 contro AB3 | 200 | 99,5 | 97,2–99,9 | 0,40 | 2.252 |
| 5 | AB5 contro AB4 | 200 | 97,0 | 93,6–98,6 | 1,27 | 5.599 |
| 5 | AB6 contro AB5 | 200 | 75,5 | 69,1–80,9 | 3,89 | 18.539 |
| 5 | AB7 contro AB6 | 200 | 73,5 | 67,0–79,1 | 10,80 | 42.319 |
| 5 | AB8 contro AB7 | 200 | 73,5 | 67,0–79,1 | 29,67 | 121.130 |
| 5 | AB9 contro AB8 | 200 | 78,0 | 71,8–83,2 | 123,44 | 246.610 |
| 6 | AB2 contro AB1 | 200 | 100,0 | 98,1–100,0 | 0,07 | 352 |
| 6 | AB3 contro AB2 | 200 | 98,5 | 95,7–99,5 | 0,16 | 682 |
| 6 | AB4 contro AB3 | 200 | 96,5 | 93,0–98,3 | 0,68 | 3.521 |
| 6 | AB5 contro AB4 | 200 | 97,0 | 93,6–98,6 | 2,21 | 9.362 |
| 6 | AB6 contro AB5 | 200 | 79,0 | 72,8–84,1 | 6,96 | 33.030 |
| 6 | AB7 contro AB6 | 200 | 72,5 | 65,9–78,2 | 25,57 | 78.946 |
| 6 | AB8 contro AB7 | 200 | 74,0 | 67,5–79,6 | 75,75 | 252.524 |
| 6 | AB9 contro AB8 | 200 | 90,0 | 85,1–93,4 | 245,89 | 579.629 |


![Quanto rende un mezzo turno di calcolo in più](figures/profondita.png)

## 7.9 Errori decisivi (4 teste, giudice esatto)
Una mossa è un errore decisivo se trasforma una posizione vinta in una persa. Calcolato su tutte le partite a 4 teste.

| Agente | Mosse giudicate | Errori decisivi | Errori ogni 100 mosse | di cui in apertura % |
|---|---|---|---|---|
| Casuale | 25994 | 7271 | 28,0 | 42 |
| Greedy | 43388 | 8365 | 19,3 | 38 |
| Tattico (AB3) | 40509 | 7156 | 17,7 | 50 |
| MCTS 1000 | 36118 | 6132 | 17,0 | 51 |
| MCTS 5000 | 23730 | 3483 | 14,7 | 53 |
| AB1 | 2435 | 842 | 34,6 | 48 |
| AB2 | 7193 | 1663 | 23,1 | 49 |
| AB3 | 10258 | 1827 | 17,8 | 45 |
| AB4 | 82352 | 12553 | 15,2 | 41 |
| AB5 | 12778 | 2119 | 16,6 | 43 |
| AB6 | 178121 | 27916 | 15,7 | 41 |
| AB7 | 14113 | 2409 | 17,1 | 40 |
| AB8 | 59886 | 7089 | 11,8 | 40 |
| AB9 | 6811 | 1113 | 16,3 | 42 |
| Perfetto ε=20% | 50288 | 2426 | 4,8 | 22 |
| Perfetto ε=5% | 61582 | 1050 | 1,7 | 10 |
| Perfetto | 68308 | 0 | 0,0 | — |


## 7.10 Scelte lungo le partite e complessità dell'albero (4 teste)
200 partite Tre Lune per agente, ogni posizione valutata dall'oracolo (`technical/engine/lines.cpp`).

| Partite di | Fase | Posizioni | Mosse legali (media) | Chi muove vince % | Mosse vincenti (media, se vince) | Una sola mossa vincente % | Al più 2 % |
|---|---|---|---|---|---|---|---|
| Casuale | apertura | 2647 | 14,0 | 71 | 5,5 | 35 | 59 |
| Casuale | gioco | 6936 | 9,2 | 64 | 5,3 | 28 | 42 |
| Greedy | apertura | 2565 | 14,1 | 68 | 6,1 | 33 | 54 |
| Greedy | gioco | 12025 | 9,0 | 59 | 4,5 | 33 | 45 |
| AB6 | apertura | 2559 | 14,0 | 68 | 5,9 | 36 | 56 |
| AB6 | gioco | 13135 | 9,7 | 58 | 4,5 | 35 | 47 |
| Perfetto | apertura | 2568 | 14,0 | 54 | 6,3 | 59 | 59 |
| Perfetto | gioco | 34119 | 13,1 | 50 | 2,1 | 73 | 83 |


![Mosse legali e mosse vincenti nelle partite perfette](figures/scelte_perfetto.png)

Complessità dell'albero di gioco (stima di Allis: $\log_{10}$ del prodotto delle mosse legali lungo ogni Luna):

| Lune giocate da | Lune | Mezzi turni per Luna | Mosse legali medie | log10 albero (media) | mediana | 90° percentile |
|---|---|---|---|---|---|---|
| Casuale | 503 | 19 | 10,5 | 18 | 18 | 24 |
| Greedy | 492 | 30 | 9,9 | 27 | 27 | 39 |
| AB6 | 490 | 32 | 10,4 | 30 | 30 | 45 |
| Perfetto | 475 | 77 | 13,2 | 82 | 103 | 118 |


## 7.11 Bot del repository (codice dell'app, 4 teste, Tre Lune)
I quattro livelli dei bot dell'app (`voloBotMove`) giocano tra loro con i loro tempi di riflessione reali; ogni mossa è giudicata
dall'oracolo esatto. Avvertenza: i bot pensano **a tempo**, quindi la loro forza dipende dalla macchina e dal carico (qui 4 core condivisi
con le altre simulazioni): i numeri non sono riproducibili bit per bit.

| Bot A | Bot B | Partite | Punteggio di A % | IC 95% | Vince chi inizia % | Errori di A ogni 100 mosse | Errori di B | ms per mossa A | ms per mossa B |
|---|---|---|---|---|---|---|---|---|---|
| Lepre Veloce (0) | Fiume Calmo (1) | 40 | 17,5 | 8,7–32,0 | 47,5 | 22,3 | 20,2 | 26 | 195 |
| Fiume Calmo (1) | Falco Notturno (2) | 40 | 20,0 | 10,5–34,8 | 40,0 | 13,6 | 12,1 | 184 | 817 |
| Falco Notturno (2) | Falco Notturno (2) | 20 | 45,0 | 25,8–65,8 | 45,0 | 11,4 | 11,2 | 770 | 809 |
| Falco Notturno (2) | Luna Grigia (3) | 30 | 16,7 | 7,3–33,6 | 53,3 | 11,1 | 9,5 | 882 | 2.077 |
| Luna Grigia (3) | Luna Grigia (3) | 20 | 50,0 | 29,9–70,1 | 60,0 | 9,4 | 9,4 | 1.902 | 1.927 |


**Lettura** (C, con l'avvertenza sui tempi).

- La **gerarchia dei livelli regge**: ogni livello batte quello sotto, con punteggi dell'80–83% (Fiume Calmo contro Lepre Veloce 82,5%,
  Falco Notturno contro Fiume Calmo 80%, Luna Grigia contro Falco Notturno 83,3%). Con 30–40 partite gli intervalli sono larghi
  (circa ±12 punti).
- Gli **errori decisivi** scendono con il livello: 22 ogni 100 mosse per Lepre Veloce, 17 per Fiume Calmo, 12 per Falco Notturno, 9 per
  Luna Grigia (file `simulations/bot_repository_errori_n4.csv`). Luna Grigia sbaglia un po' meno di AB8 del motore indipendente
  (11,8, §7.9), ma pensa circa 2 secondi per mossa contro 12 millesimi: è un avversario forte ma non perfetto, e il 75% dei suoi errori è in apertura.
- Tra bot uguali chi inizia vince il 45–60% (20 partite: nessuna differenza misurabile).
- Margine di miglioramento: un bot che usi le tabelle esatte a 4 teste non commetterebbe errori decisivi (il Perfetto vince 200 partite
  su 200 contro AB8, §7.7).

# 8. Analisi del bilanciamento

## 8.1 Vantaggio della prima mossa
**Teoria (A/B).** Con gioco perfetto vince chi inizia, a ogni altezza e in entrambe le modalità (§7.1).

**Pratica (C).** Partite tra copie dello stesso agente, Tre Lune; «chi inizia» = chi inizia la prima Luna (sorteggio nel gioco vero). Le
partite gemelle del disegno appaiato sono contate una volta sola.

| Teste | Agente | Partite distinte | Vince chi inizia % | IC 95% | p (test binomiale) | 1ª Luna vinta da chi la inizia % | Lune 2–3 vinte da chi le inizia (perdente della precedente) %, IC 95% | Partite alla 3ª Luna % | Rimonte (perde la 1ª Luna, vince) % | Mezzi turni |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 48,5 | 43,6–53,4 | 0,582 | 50,2 | 51,3 (47,3–55,3) | 52 | 27 | 49 |
| 4 | Greedy | 400 | 52,8 | 47,9–57,6 | 0,294 | 50,5 | 40,2 (36,3–44,2) | 48 | 36 | 73 |
| 4 | Tattico (AB3) | 400 | 47,5 | 42,7–52,4 | 0,342 | 48,2 | 46,0 (42,1–50,1) | 48 | 28 | 51 |
| 4 | MCTS 1000 | 200 | 49,5 | 42,6–56,4 | 0,944 | 47,0 | 45,6 (40,0–51,4) | 44 | 21 | 52 |
| 4 | MCTS 5000 | 100 | 43,0 | 33,7–52,8 | 0,193 | 54,0 | 45,1 (37,2–53,3) | 44 | 23 | 58 |
| 4 | AB4 | 400 | 50,2 | 45,4–55,1 | 0,960 | 50,5 | 42,3 (38,4–46,4) | 47 | 32 | 82 |
| 4 | AB6 | 200 | 47,5 | 40,7–54,4 | 0,525 | 47,0 | 44,7 (39,2–50,3) | 51 | 34 | 80 |
| 4 | AB8 | 100 | 51,0 | 41,3–60,6 | 0,920 | 55,0 | 45,8 (38,1–53,7) | 53 | 36 | 78 |
| 4 | Perfetto ε=20% | 200 | 52,0 | 45,1–58,8 | 0,621 | 51,0 | 47,3 (41,6–53,0) | 46 | 23 | 75 |
| 4 | Perfetto ε=5% | 200 | 56,5 | 49,6–63,2 | 0,077 | 52,0 | 42,9 (37,3–48,6) | 44 | 26 | 116 |
| 4 | Perfetto | 200 | 100,0 | 98,1–100,0 | < 0,001 | 100,0 | 45,0 (39,0–51,1) | 29 | 0 | 181 |
| 5 | Casuale | 400 | 46,8 | 41,9–51,6 | 0,211 | 48,8 | 50,8 (46,7–54,8) | 49 | 22 | 56 |
| 5 | Greedy | 400 | 51,7 | 46,9–56,6 | 0,516 | 50,7 | 39,8 (35,8–43,9) | 38 | 21 | 79 |
| 5 | Tattico (AB3) | 400 | 50,0 | 45,1–54,9 | 1,000 | 52,8 | 42,2 (38,2–46,3) | 42 | 23 | 56 |
| 5 | MCTS 1000 | 200 | 48,0 | 41,2–54,9 | 0,621 | 51,5 | 40,8 (35,2–46,6) | 41 | 24 | 59 |
| 5 | MCTS 5000 | 100 | 57,0 | 47,2–66,3 | 0,193 | 53,0 | 51,3 (43,4–59,1) | 52 | 26 | 65 |
| 5 | AB4 | 400 | 45,2 | 40,4–50,1 | 0,064 | 44,0 | 38,7 (34,7–42,9) | 38 | 22 | 88 |
| 5 | AB6 | 200 | 54,0 | 47,1–60,8 | 0,289 | 50,5 | 37,9 (32,4–43,7) | 38 | 24 | 84 |
| 5 | AB8 | 100 | 51,0 | 41,3–60,6 | 0,920 | 48,0 | 37,1 (29,4–45,6) | 32 | 15 | 74 |
| 6 | Casuale | 400 | 53,0 | 48,1–57,8 | 0,250 | 48,5 | 49,8 (45,8–53,8) | 48 | 23 | 63 |
| 6 | Greedy | 400 | 53,0 | 48,1–57,8 | 0,250 | 53,2 | 29,8 (26,0–34,0) | 25 | 13 | 84 |
| 6 | Tattico (AB3) | 400 | 47,0 | 42,2–51,9 | 0,250 | 45,0 | 32,3 (28,4–36,5) | 28 | 16 | 60 |
| 6 | MCTS 1000 | 200 | 51,5 | 44,6–58,3 | 0,724 | 56,0 | 45,7 (40,1–51,4) | 46 | 24 | 70 |
| 6 | MCTS 5000 | 100 | 47,0 | 37,5–56,7 | 0,617 | 36,0 | 53,0 (45,0–60,9) | 49 | 19 | 75 |
| 6 | AB4 | 400 | 47,2 | 42,4–52,1 | 0,294 | 47,0 | 28,7 (24,9–32,8) | 25 | 14 | 92 |
| 6 | AB6 | 200 | 50,5 | 43,6–57,4 | 0,944 | 52,5 | 21,4 (16,6–27,1) | 17 | 9 | 88 |
| 6 | AB8 | 100 | 39,0 | 30,0–48,8 | 0,035 | 46,0 | 32,5 (25,0–41,1) | 26 | 11 | 82 |


![Vittorie di chi inizia, per agente e altezza](figures/vantaggio_prima_mossa.png)

**Scintilla** (una Luna):

| Teste | Agente | Partite distinte | Vince chi inizia % | IC 95% | p (test binomiale) | Mezzi turni | Chi chiude l'apertura vince % |
|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 50,2 | 45,4–55,1 | 0,960 | 22 | 48 |
| 4 | Greedy | 400 | 49,2 | 44,4–54,1 | 0,803 | 38 | 54 |
| 4 | AB4 | 400 | 53,2 | 48,4–58,1 | 0,211 | 43 | 51 |
| 4 | AB6 | 200 | 54,0 | 47,1–60,8 | 0,289 | 41 | 46 |
| 4 | Perfetto ε=5% | 200 | 48,5 | 41,7–55,4 | 0,724 | 67 | 54 |
| 4 | Perfetto | 100 | 100,0 | 96,3–100,0 | < 0,001 | 114 | 52 |
| 5 | Casuale | 400 | 52,8 | 47,9–57,6 | 0,294 | 26 | 52 |
| 5 | Greedy | 400 | 49,2 | 44,4–54,1 | 0,803 | 45 | 53 |
| 5 | AB4 | 400 | 50,0 | 45,1–54,9 | 1,000 | 51 | 50 |
| 5 | AB6 | 200 | 48,5 | 41,7–55,4 | 0,724 | 52 | 44 |
| 6 | Casuale | 400 | 49,8 | 44,9–54,6 | 0,960 | 32 | 55 |
| 6 | Greedy | 400 | 51,0 | 46,1–55,9 | 0,726 | 51 | 50 |
| 6 | AB4 | 400 | 55,2 | 50,4–60,0 | 0,040 | 59 | 46 |
| 6 | AB6 | 200 | 50,5 | 43,6–57,4 | 0,944 | 56 | 48 |


**Lettura.**

- Per gli agenti imperfetti, dal casuale alla ricerca a 8 mezzi turni e al perfetto con il 20% di mosse casuali, la quota di
  vittorie di chi inizia **non è distinguibile dal 50%**. Su 27 serie un solo $p$ è sotto 0,05 (AB8 a 6 teste, 39%, $p = 0{,}035$, a
  favore di **chi risponde**); con 27 test se ne aspetta circa uno per puro caso, e con la correzione di Bonferroni
  ($0{,}05/27 \approx 0{,}002$) nessuno è significativo. Classe C.
- Il vantaggio compare solo vicino alla perfezione: il perfetto vince il 100% delle partite che inizia; con il 5% di mosse casuali la
  quota scende al 56,5% (IC 49,6–63,2%) e con il 20% al 52,0%. Classe C.
- Anche il modello di Bradley–Terry, che usa tutte le partite, stima un vantaggio della prima mossa vicino a zero (tabella in §7.7).
- La **prima Luna** è equilibrata: chi la inizia la vince nel 44–56% dei casi (36% in una sola serie da 100 partite, MCTS 5000 a
  6 teste).
- Le **Lune successive** no. Le inizia chi ha perso la precedente, e tra gli agenti che cercano le vince solo nel 37–46% dei casi a
  4–5 teste e nel 21–32% a 6 teste (Greedy, Tattico, AB4–AB8; intervalli in tabella, tutti sotto il 50%). Fanno eccezione il Casuale
  (circa 50%) e in parte MCTS (41–53%). Di conseguenza le rimonte sono rare (9–16% delle partite a 6 teste con gli agenti di ricerca, 28–36% a
  4 teste) e a 6 teste solo il 17–28% delle partite arriva alla terza Luna. La teoria lo prevede: con gioco perfetto chi inizia la
  seconda Luna la vince solo se ha **più** Magie dell'avversario (§7.2); la regola «inizia chi ha perso» da sola non compensa. Perché
  l'effetto sia più forte a 6 teste non è stato misurato (ipotesi, D: con più teste le Magie spese nella prima Luna pesano di più).
- **Dimensione del campione**: con 400 partite distinte l'intervallo è di circa ±5 punti; per escludere un vantaggio del 5% (55% contro
  50%) con potenza 0,8 servirebbero 783 partite distinte per agente: le serie da 400 escludono vantaggi di 7–8 punti o più, non quelli
  più piccoli.

> **In parole semplici.** Sulla carta chi comincia ha la vittoria in tasca, ma solo se gioca come un computer perfetto. Già un giocatore
> fortissimo che sbaglia una mossa su venti perde quasi tutto il vantaggio. Tra persone, il sorteggio iniziale non dovrebbe pesare.

## 8.2 Altri equilibri

- **Chi chiude l'apertura**: con gioco perfetto l'avversario di chi chiude vince l'87% dei 625 totem possibili (A); nelle partite
  simulate tra agenti imperfetti chi chiude vince circa la metà delle Lune (colonna in §8.1, Scintilla). Nelle partite perfette il
  vincitore chiude spesso lui l'apertura, scegliendo uno dei pochi totem favorevoli: il principio «non chiudere» è utile ma non assoluto.
- **Magie**: con gioco perfetto decidono le Lune (§7.2). Tra agenti, giocare senza Magie è quasi sempre perdente (3% contro AB6
  completo, §11.3), mentre togliere solo il Sonno o solo la Rabbia costa 5–9 punti a 4 teste e poco o nulla a 5–6 teste: le due Magie si sostituiscono in parte.
- **Vittorie al risveglio, blocchi da Rabbia, turni saltati**: rari tra agenti che cercano (0 nelle partite di AB e MCTS a 4 teste),
  qualche caso tra i casuali e i perfetti (tabella `simulations/selfplay_summary.csv`).

# 9. Profondità strategica

**Indicatori (classe C salvo dove indicato).**

1. **Scala di abilità lunga**: dal Casuale al Perfetto ci sono almeno 8 livelli distinti, ognuno dei quali batte nettamente il precedente
   (§7.7). La differenza Perfetto–AB8 è di 200 vittorie su 200.
2. **Rendimento della profondità**: ogni mezzo turno di calcolo in più rende moltissimo fino a 5 (96–100% contro il livello sotto) e poi
   ancora in modo significativo fino a 9 (65–81% a 4 teste, 73–78% a 5 teste, 72–90% a 6 teste). Non c'è un livello oltre il quale «calcolare di più non
   serve»: il tetto del gioco è più in alto di 9 mezzi turni.
3. **Errori anche ad alto livello**: AB8 commette un errore decisivo ogni 8–9 mosse; il 40–53% degli errori degli agenti di ricerca è in
   **apertura**, dove l'esito si decide oltre il loro orizzonte (la vittoria perfetta dura 101–109 mezzi turni). L'apertura è la parte più
   «profonda» del gioco.
4. **Sentiero stretto** (A sulle posizioni valutate): nelle partite perfette chi vince ha in media 2,1 mosse vincenti su 13 legali; nel 73%
   delle posizioni vinte ce n'è **una sola**. Nelle partite tra agenti imperfetti le posizioni vinte hanno più margine (4,5–5,3 mosse
   vincenti, una sola nel 28–35%).
5. **Complessità dell'albero**: circa $10^{82}$ (media) per una Luna giocata in modo perfetto a 4 teste, $10^{30}$ per una Luna tra AB6
   (più breve). Per la partita Tre Lune intera tra programmi forti: $10^{68}$–$10^{76}$ a 4 teste, $10^{73}$–$10^{88}$ a 5, $10^{84}$–$10^{97}$ a 6;
   con gioco perfetto a 4 teste $10^{190}$ (§5.3). Per confronto, i valori riportati da Allis (1994) per l'intera partita sono circa
   $10^{31}$ per la dama inglese, $10^{58}$ per Othello e $10^{123}$ per gli scacchi (Shannon 1950 stimava $10^{120}$); confronto completo in §5.5.
6. **Tutti i componenti servono al gioco perfetto** (restricted play esatto, A).

**Limiti.** La profondità misurata con agenti non dice quanto le persone la percepiscano; con un gioco risolto a 4 teste, chi studia il
gioco al computer può imparare linee esatte (vedi B1).

# 10. Varietà strategica

**Aperture.** Entropia di Shannon della prima mossa e delle prime due mosse (in bit; massimo = tutte le prime mosse equiprobabili):

| Teste | Agente | Partite | Prime mosse diverse | Entropia prima mossa (bit) | Massimo possibile (bit) | Coppie di mosse diverse | Entropia prime due (bit) | Prima mossa più frequente |
|---|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 20 | 4,27 | 4,32 | 232 | 7,68 | 1+3 (7%) |
| 4 | Greedy | 400 | 20 | 4,27 | 4,32 | 232 | 7,68 | 1+3 (7%) |
| 4 | Tattico (AB3) | 400 | 20 | 4,28 | 4,32 | 229 | 7,65 | 1+3 (7%) |
| 4 | MCTS 1000 | 200 | 20 | 4,25 | 4,32 | 144 | 7,02 | 0+5 (8%) |
| 4 | MCTS 5000 | 100 | 20 | 4,25 | 4,32 | 84 | 6,30 | 2+1 (8%) |
| 4 | AB4 | 400 | 20 | 4,28 | 4,32 | 229 | 7,65 | 1+3 (7%) |
| 4 | AB6 | 200 | 20 | 4,23 | 4,32 | 157 | 7,18 | 1+3 (9%) |
| 4 | AB8 | 100 | 20 | 4,20 | 4,32 | 91 | 6,46 | 0+2 (9%) |
| 4 | Perfetto ε=20% | 200 | 18 | 1,45 | 4,32 | 41 | 2,67 | 1+4 (81%) |
| 4 | Perfetto ε=5% | 200 | 6 | 0,26 | 4,32 | 13 | 0,68 | 1+4 (97%) |
| 4 | Perfetto | 200 | 1 | -0,00 | 4,32 | 1 | -0,00 | 1+4 (100%) |
| 5 | Casuale | 400 | 25 | 4,59 | 4,64 | 293 | 8,08 | 2+3 (6%) |
| 5 | Greedy | 400 | 25 | 4,59 | 4,64 | 293 | 8,08 | 2+3 (6%) |
| 5 | Tattico (AB3) | 400 | 25 | 4,61 | 4,64 | 281 | 8,00 | 2+4 (5%) |
| 5 | MCTS 1000 | 200 | 25 | 4,59 | 4,64 | 176 | 7,40 | 1+4 (6%) |
| 5 | MCTS 5000 | 100 | 25 | 4,50 | 4,64 | 94 | 6,52 | 0+2 (8%) |
| 5 | AB4 | 400 | 25 | 4,61 | 4,64 | 281 | 8,00 | 2+4 (5%) |
| 5 | AB6 | 200 | 25 | 4,56 | 4,64 | 167 | 7,30 | 1+5 (6%) |
| 5 | AB8 | 100 | 23 | 4,34 | 4,64 | 92 | 6,47 | 4+5 (8%) |
| 6 | Casuale | 400 | 30 | 4,84 | 4,91 | 307 | 8,15 | 2+2 (6%) |
| 6 | Greedy | 400 | 30 | 4,84 | 4,91 | 307 | 8,15 | 2+2 (6%) |
| 6 | Tattico (AB3) | 400 | 30 | 4,87 | 4,91 | 321 | 8,24 | 3+4 (5%) |
| 6 | MCTS 1000 | 200 | 30 | 4,83 | 4,91 | 175 | 7,38 | 1+1 (5%) |
| 6 | MCTS 5000 | 100 | 27 | 4,53 | 4,91 | 97 | 6,58 | 3+1 (9%) |
| 6 | AB4 | 400 | 30 | 4,87 | 4,91 | 321 | 8,24 | 3+4 (5%) |
| 6 | AB6 | 200 | 30 | 4,84 | 4,91 | 179 | 7,43 | 3+4 (6%) |
| 6 | AB8 | 100 | 28 | 4,67 | 4,91 | 95 | 6,54 | 3+4 (8%) |


**Lettura.**

- Gli agenti di ricerca giocano la prima mossa **quasi uniformemente** (4,2–4,3 bit su 4,32 a 4 teste): non distinguono le aperture,
  perché la differenza si vede solo 100 mezzi turni dopo. Varietà alta, ma per ignoranza (C).
- Il giocatore perfetto ha **una sola** prima mossa (0 bit) nella Tre Lune a 4 teste; il perfetto con il 5% di errori la gioca nel 97%
  dei casi. Con gioco forte la varietà delle aperture **crolla** (A per il perfetto).
- **Varietà degli stili**: l'uso di Volo e Magie è stabile tra agenti (3–8 voli e circa 6 Magie per partita a 4 teste; Sonno nel 50–69%
  delle Magie). Non emerge uno stile dominante tra i livelli intermedi; nelle posizioni vinte dei giocatori perfetti, però, una
  rotazione è quasi sempre tra le mosse vincenti (96–99%), mentre il Volo è tra le vincenti nel 40–59% e una Magia nel 10–14%: il gioco
  resta prima di tutto un gioco di rotazioni, con Volo e Magie come strumenti decisivi in una minoranza di posizioni (1–4% in cui nessuna
  rotazione vince). Classe A (conteggi esatti, §7.1).

# 11. Strategie dominanti e criticità

## 11.1 Strategie dominanti
Nessuna delle **strategie semplici provate** domina (A): il restricted play esatto (§7.3) mostra che senza uno qualunque dei componenti
il giocatore perfetto perde, quindi nessuna strategia che rinunci a un componente (solo rotazioni, solo passi corti, mai Magie, mai Volo)
può vincere contro il gioco perfetto. Questo non esclude strategie dominanti di altro tipo non provate; l'unica strategia dominante
nota è quella esatta del solutore.

Esiste però una **strategia dominante teorica** (A): quella del primo giocatore calcolata dal solutore. Descrizione: a 4 teste, Tre Lune,
prima mossa Puma di 4 scatti, poi una sequenza di 101 mezzi turni in cui spesso esiste una sola mossa giusta. Frequenza nelle partite tra
agenti: la prima mossa giusta è giocata nel 3,5–7% dei casi dagli agenti di ricerca (circa 1 su 20, per caso), nel 97% dal
perfetto con il 5% di errori, che però vince solo il 56,5% delle partite che inizia; effetto: vittoria certa; gravità per il gioco tra
persone: bassa (non memorizzabile senza computer); gravità per l'online classificato: importante (B1).

## 11.2 Principi strategici forti (non dominanti)
| Principio | Evidenza | Classe |
|---|---|---|
| Non chiudere l'apertura (l'avversario vince l'87% dei totem) | §7.4 | A |
| Conservare le Magie: chi ne ha almeno tante quante l'avversario vince la Luna che inizia | §7.2 | A |
| Nella seconda Luna, chi è sotto deve avere più Magie per rimontare | §7.2 | A |
| Le rotazioni lunghe servono: limitarsi a 1–2 scatti perde sempre contro AB6 | §11.3 | C |

## 11.3 Restricted play tra agenti (Jaffe et al. 2012)
AB6 con una restrizione contro AB6 completo, Tre Lune, 400 partite per restrizione (200 a 6 teste):

| Teste | Agente ristretto (contro AB6 completo) | Partite | Punteggio del ristretto % | IC 95% | p | Mezzi turni |
|---|---|---|---|---|---|---|
| 4 | AB6 senza Volo | 400 | 44,8 | 40,0–49,6 | 0,040 | 81 |
| 4 | AB6 senza Magie | 400 | 3,0 | 1,7–5,2 | < 0,001 | 52 |
| 4 | AB6 senza Sonno | 400 | 41,5 | 36,8–46,4 | < 0,001 | 83 |
| 4 | AB6 senza Rabbia | 400 | 44,8 | 40,0–49,6 | 0,040 | 78 |
| 4 | AB6 solo rotazioni | 400 | 5,0 | 3,3–7,6 | < 0,001 | 51 |
| 4 | AB6 rotazioni di 1 scatto | 400 | 0,0 | 0,0–1,0 | < 0,001 | 57 |
| 4 | AB6 rotazioni ≤ 2 scatti | 400 | 0,0 | 0,0–1,0 | < 0,001 | 61 |
| 5 | AB6 senza Volo | 400 | 49,2 | 44,4–54,1 | 0,803 | 85 |
| 5 | AB6 senza Magie | 400 | 6,0 | 4,1–8,8 | < 0,001 | 58 |
| 5 | AB6 senza Sonno | 400 | 49,8 | 44,9–54,6 | 0,960 | 92 |
| 5 | AB6 senza Rabbia | 400 | 43,8 | 39,0–48,6 | 0,014 | 80 |
| 5 | AB6 solo rotazioni | 400 | 5,8 | 3,9–8,5 | < 0,001 | 58 |
| 5 | AB6 rotazioni di 1 scatto | 400 | 0,0 | 0,0–1,0 | < 0,001 | 66 |
| 5 | AB6 rotazioni ≤ 2 scatti | 400 | 0,0 | 0,0–1,0 | < 0,001 | 69 |
| 6 | AB6 senza Volo | 200 | 51,0 | 44,1–57,8 | 0,832 | 89 |
| 6 | AB6 senza Magie | 200 | 3,5 | 1,7–7,0 | < 0,001 | 62 |
| 6 | AB6 senza Sonno | 200 | 46,0 | 39,2–52,9 | 0,289 | 96 |
| 6 | AB6 senza Rabbia | 200 | 49,5 | 42,6–56,4 | 0,944 | 87 |
| 6 | AB6 solo rotazioni | 200 | 5,5 | 3,1–9,6 | < 0,001 | 64 |
| 6 | AB6 rotazioni di 1 scatto | 200 | 0,0 | 0,0–1,9 | < 0,001 | 75 |
| 6 | AB6 rotazioni ≤ 2 scatti | 200 | 0,0 | 0,0–1,9 | < 0,001 | 75 |


![Restricted play](figures/restricted_play.png)

**Lettura** (C). Le restrizioni «grosse» (niente Magie, solo rotazioni, passi corti) fanno perdere quasi sempre a ogni altezza. Quelle
«singole» costano poco: a 4 teste togliere il Volo, il Sonno o la Rabbia costa 5–9 punti; a 5 teste togliere il Volo o il Sonno non ha
un effetto misurabile (49%), togliere la Rabbia costa circa 6 punti; a 6 teste nessuna delle tre restrizioni singole ha un effetto
misurabile (46–51%, tutti i $p > 0{,}28$). Gli strumenti sono **complementari**: ciascuno può essere in parte
sostituito dagli altri tra giocatori imperfetti, mentre a gioco perfetto (A, §7.3) ognuno è indispensabile.

**Classificazione delle meccaniche** (richiesta dalla metodologia di Jaffe et al.):

| Categoria | Meccaniche | Evidenza |
|---|---|---|
| Realmente determinanti | rotazioni lunghe (1–5 scatti); possedere e usare le Magie nel complesso | restrizioni «passi corti» e «senza Magie»: 0–6% di vittorie (C); tabelle $V_2$, $V_3$ (A) |
| Importanti ma sostituibili | Volo, Sonno, Rabbia presi uno alla volta | 41–51% di vittorie senza uno di essi (C); indispensabili a gioco perfetto (A) |
| Marginali | nessuna individuata | — |
| Inutilizzate | nessuna: tutte le azioni compaiono nelle partite degli agenti forti (3–8 voli e circa 6 Magie per partita) | §10 (C) |
| Eccessivamente potenti | nessuna singola azione; il **numero** di Magie decide le Lune a gioco perfetto (è una proprietà della risorsa, non di un'azione) | §7.2 (A) |
| Eliminabili senza alterare molto l'esperienza | nessuna da eliminare. Tra agenti, presi uno alla volta, il Sonno e il Volo a 5 teste e tutti e tre a 6 teste non hanno un effetto misurabile; ma a gioco perfetto servono tutti, e senza dati umani non si sa quanto contino per le persone | C + D |

## 11.4 Criticità di bilanciamento
| Criticità | Posizioni / sequenze | Frequenza | Effetto | Gravità | Correzione |
|---|---|---|---|---|---|
| Vittoria teorica di chi inizia | tutte le altezze, entrambe le modalità | sempre, con gioco perfetto | decide le partite tra programmi | IMPORTANTE solo per l'online classificato | B1, C1 (§17) |
| Una sola prima mossa vincente (Tre Lune, 4 teste) | prima mossa | sempre | varietà delle aperture nulla ad alto livello | SECONDARIA (oggi) | B2 |
| Rimonte rare a 6 teste | Lune 2 e 3, iniziate da chi ha perso la precedente | 68–79% di queste Lune perse dagli agenti di ricerca | la prima Luna decide l'84–91% delle partite; meno suspense nella Tre Lune | SECONDARIA (da verificare con persone) | B4 |
| Uccello e testa addormentata (C1) | Sonno accanto a un uccello allineato | ~4 Lune su 10 (casuali) | regola incoerente | IMPORTANTE (chiarezza) | A1 |

# 12. Punti di forza

| # | Punto di forza | Prova | Classe di affidabilità |
|---|---|---|---|
| 1 | Gioco finito, senza patte, deterministico: ogni Luna ha un vincitore | dimostrazione §4.3 | **A** dimostrato |
| 2 | Regole implementate esattamente come un motore indipendente le interpreta (0 differenze su 738.403 posizioni) | §3.2 | **A** |
| 3 | Tutti i componenti sono necessari al gioco perfetto (nessuna regola inutile) | restricted play esatto §7.3 | **A** |
| 4 | Equilibrio pratico tra chi inizia e chi risponde (≈50% per ogni livello imperfetto) | §8.1 | **B** probabile (dimostrato per agenti, non per persone) |
| 5 | Scala di abilità lunga e regolare; profondità che continua a rendere oltre 9 mezzi turni | §7.7–7.8, §9 | **B** probabile |
| 6 | Le Magie creano una vera strategia tra le Lune | §7.2 | **A** per la teoria, **C** potenziale per le persone |
| 7 | Il Volo moltiplica lo spazio del gioco e rende uniforme la struttura teorica | §5.1, §7.2 | **A** |
| 8 | Partite brevi, finale teso (circa metà delle partite arriva alla terza Luna) | §8.1 | **B** probabile per gli agenti, **C** potenziale per le persone |
| 9 | Ecosistema digitale completo (bot a 4 livelli, online con orologio, tutorial, enigma del giorno con solutore) | codice | **A** (esiste), **C** potenziale (successo) |

# 13. Criticità

| Livello | Criticità | Dettaglio |
|---|---|---|
| **CRITICHE** | Nessun dato di gioco umano | Il database di playtest è vuoto: divertimento, chiarezza, durata percepita e rigiocabilità **non sono validati**. Non è un difetto del gioco ma della sua valutazione, e impedisce un verdetto «MOLTO SOLIDO». |
| **IMPORTANTI** | Gioco risolto a 4 teste e risolvibile in anticipo a 5 teste | Rischio per l'online classificato (B1). |
| | Incongruenza C1 (uccello / testa addormentata) | Frequente (circa 4 Lune casuali su 10), contraddice il regolamento (A1). |
| | Regolamento con molte eccezioni | Sonno e Rabbia hanno sei casi particolari; l'apertura ha regole proprie; il Volo ha cinque condizioni (E). |
| **SECONDARIE** | Partenza sempre uguale; una sola apertura vincente ad alto livello | Varietà bassa per chi studia il gioco (B2). |
| | Documentazione interna non aggiornata (`docs/versioni.md`) | C2. |
| | Comportamenti impliciti non scritti (Sonno sulla base, gruppo sotto il dormiente) | §3.3. |
| **OPPORTUNITÀ** | Spiegare il principio delle Magie (B3) | La decisione strategica principale è nascosta. |
| | Enigmi e didattica | Il solutore esatto garantisce contenuti corretti. |


# 14. Confronto con almeno cinque giochi simili

Scelti perché condividono almeno uno dei cinque elementi di MAKOKA (rotazione come mossa; pila riordinabile; lotta di parità «chi chiude
perde»; poteri a consumo che piegano le regole; formato a round con risorse condivise). Nessun gioco trovato li ha tutti. Schede complete
e fonti in `comparison/confronto.md` e `sources/fonti.md`; le durate dei giochi commerciali non sono state verificate su fonti primarie e
non sono riportate.

| Gioco | Autore, anno | Giocatori | Meccanica principale | Somiglianza con MAKOKA | Differenza principale |
|---|---|---|---|---|---|
| Nim | tradizionale; teoria C. L. Bouton, 1901–02 | 2 | togliere oggetti da mucchi; chi fa l'ultima mossa vince | gioco dell'ultima mossa, imparziale | risolto da una formula (somma XOR); MAKOKA richiede calcolo |
| Dots and Boxes | É. Lucas, fine '800; teoria E. Berlekamp | 2 | tracciare lati, chi chiude un quadrato rigioca | lotta di **controllo**: chi è costretto ad aprire la prima catena lunga di solito perde; in MAKOKA chi chiude l'apertura lascia all'avversario un totem vinto nell'86–87% dei casi (gioco perfetto, §11) | esiste una regola pratica insegnabile; in MAKOKA non è stata trovata |
| Pentago | Tomas Flodén (Mindtwister), anni 2000 | 2 | posare una biglia e ruotare un quadrante di 90° | rotazione come parte del turno; **vince il primo giocatore** con gioco perfetto (Irving 2014), come in MAKOKA | la rotazione serve a un allineamento spaziale |
| Khet | L. Hooper, M. Larson, D. Segura, 2005 | 2 | muovere un pezzo **oppure** ruotarlo di 90°, poi il laser | rotazione come alternativa allo spostamento (in MAKOKA: rotazione o Volo) | griglia, cattura |
| Tiki Topple | Keith Meyers (Gamewright), 2008 | 2–4 | carte che riordinano una fila di tiki («Tiki Topple» porta un tiki in fondo e gli altri salgono) | **precedente diretto del Volo** | caso (carte), obiettivi segreti |
| Quixo | Thierry Chapeau (Gigamic), 1995 | 2 o 4 | prendere un cubo dal bordo e reinserirlo spingendo la fila | spostare un pezzo fa scorrere gli altri | allineamento spaziale su griglia 5×5 |
| Santorini | Gordon Hamilton; ed. Roxley con le divinità, 2016 | 2–4 | costruire e salire; poteri divini che rompono una regola | le Magie piegano le regole | poteri permanenti e asimmetrici, scelti prima |
| Onitama | Shimpei Sato (Arcane Wonders), 2014 | 2 | duello 5×5, 5 carte movimento su 16 per partita | duello breve per due, pensato per rigiocare | partenza diversa a ogni partita |
| ToTem | Patrick Laterrot (1-2-3-Games), 2007 | 2–4 | statue di cubi impilati, ognuno ruotabile | componenti più simili (pile che ruotano) | corsa su griglia; fonte debole |

## Tabella di confronto qualitativo
Nessun punteggio numerico: ↑ MAKOKA fa meglio, ≈ alla pari, ↓ i comparabili fanno meglio, ? non valutabile senza dati umani. Classe E
salvo dove indicato.

| Dimensione | MAKOKA | Riferimento | Giudizio |
|---|---|---|---|
| Originalità | la combinazione «rotazione che si ferma al primo allineamento + gruppi che si fondono + pila riordinabile» non è stata trovata altrove | Tiki Topple, Pentago, Dots and Boxes | ↑ combinazione, ≈ singoli elementi |
| Semplicità delle regole | 4 azioni (rotazione, Volo, Sonno, Rabbia), un'apertura con regole proprie, 10–12 eccezioni scritte | Nim, Pentago, Quixo (2–3 regole) | ↓ |
| Profondità strategica | scala di abilità ampia e regolare (C, §9) | Pentago, Santorini | ≈ (da confermare con persone) |
| Varietà strategica | partenza sempre identica; con gioco perfetto 1 prima mossa vincente su 20 (A) | Onitama, Santorini | ↓ |
| Equilibrio competitivo | teoria: vince chi inizia (A); pratica: ~50% a partita (C) | Pentago (stesso difetto teorico) | ≈ |
| Durata | online 3–5 minuti a testa + 3 s a mossa | Onitama, Pentago | ? |
| Accessibilità (digitale) | tutorial, partita guidata, 4 livelli di bot, regolamento illustrato (verificato nel codice) | — | ↑ |
| Rigiocabilità | variabilità solo dalle scelte; aperture usate dagli agenti uniformi (§10) | Onitama | ↓ (D) |
| Interazione | ogni mossa cambia le possibilità dell'altro; Magie e Volo colpiscono l'avversario | Dots and Boxes | ≈ |
| Pianificazione tra round | le Magie passano da una Luna all'altra e decidono le Lune successive (A) | Santorini (no), Onitama (no) | ↑ |
| Complessità decisionale | 10–12 mosse legali, spesso 1–3 davvero vincenti (A) | Pentago (decine) | ≈ |
| Dimensione del gioco | posizioni poche ($10^{6}$–$10^{10}$, risolto al computer); albero di una partita tra programmi forti $10^{68}$–$10^{97}$ (§5.5, A/C) | Pentago ($10^{15}$ posizioni, risolto), Quixo (risolto), Othello ($10^{58}$), Hex ($10^{98}$) | ≈ per il gioco tra persone; ↓ per la classifica online (gioco risolvibile) |

# 15. Vantaggi competitivi

1. **Un'immagine forte e immediata** (il totem che deve guardare il Fuoco): il traguardo si capisce senza spiegazioni (E).
2. **Il Volo come meccanica distintiva**: tematico (gli uccelli scendono), leggibile, e con un effetto misurabile sulla profondità: moltiplica
   per 6 le posizioni a 4 teste e cambia il vincitore teorico a 5 teste (A).
3. **Risorse tra i round**: le Magie condivise tra le Lune creano una decisione «spendere ora o dopo» che nei duelli astratti brevi è rara
   (A per l'effetto sull'esito, E per il valore ludico).
4. **Formato digitale completo** già pronto (bot, online con orologio, classifica, tutorial): un vantaggio pratico rispetto a un
   prototipo da tavolo (verificato nel codice).
5. **Verificabilità**: il gioco è abbastanza piccolo da essere risolto a 4–5 teste: si può garantire per calcolo che non ci sono strategie
   «rotte» semplici (A).

# 16. Svantaggi competitivi

1. **Partenza fissa** in un mercato dove i duelli brevi di successo (Onitama, Santorini) puntano sulla varietà di partenza (E).
2. **Regolamento con molte eccezioni** per un gioco da 5–10 minuti: Sonno e Rabbia hanno sei casi particolari, l'apertura ha regole
   proprie (E; dato oggettivo: 6 capitoli e un riepilogo).
3. **Vantaggio teorico di chi inizia** (A), come in Pentago: non è un problema in pratica (C) ma è un argomento che i giocatori esperti
   potrebbero sollevare quando il gioco sarà studiato.
4. **Nessuna prova con persone** (0 partite registrate): ogni affermazione sul divertimento resta un'ipotesi.
5. **Pezzi fisici non banali** (teste che ruotano su un asse e possono cambiare posto) se si volesse una versione da tavolo (D).



# 17. Proposte di miglioramento

Classi: **A** necessarie, **B** raccomandate, **C** sperimentali, **D** sconsigliate. Ogni proposta indica l'esperimento che la
verificherebbe; nessuna è stata adottata o simulata come regola (tranne dove detto).

### A1 — Risolvere l'incongruenza C1 (uccello e testa addormentata)

- **Problema**: per la rotazione la testa che dorme non conta, per il Volo sì (§3.4). Capita in circa 4 Lune casuali su 10 (C).
- **Regola coinvolta**: Sonno («non vale per gli allineamenti») e Volo («solo se non è allineato»).
- **Modifica**: scrivere «la testa che dorme non conta neanche per il Volo» e allineare il codice (`isAligned` con il muro del Sonno nel
  controllo del Volo), oppure, se si preferisce il comportamento attuale, scriverlo come eccezione.
- **Motivazione**: coerenza; un giocatore che ha capito il Sonno si aspetta di poter far volare l'uccello.
- **Benefici**: regola più semplice da spiegare. **Effetti collaterali**: nessuno sull'esito teorico a 4 e 5 teste (A/B, §7.5); un po' più
  di voli possibili (64,6% → 66,4% delle posizioni).
- **Esperimenti**: già fatti per l'esito esatto; restano da rifare i test del repository e la validazione incrociata.

### A2 — Raccogliere dati di gioco umano

- **Problema**: nessuna partita umana registrata; giudizi su divertimento, durata percepita, chiarezza e rigiocabilità sono ipotesi.
- **Modifica**: protocollo minimo: 12–20 giocatori, 3 partite Tre Lune a testa (una contro un bot, due tra persone), questionario GUESS-18
  (Phan et al. 2016; versione breve) più tre domande specifiche (chiarezza di Sonno/Rabbia/Volo); registrazione automatica delle mosse
  (il sistema di playtest esiste già: `makoka-playtest`).
- **Benefici**: validare l'esperienza; misurare se le persone trovano la «regola dell'apertura» e quanto sbagliano rispetto all'oracolo a 4
  teste. **Effetti collaterali**: nessuno.
- **Esperimenti**: con 40–60 partite umane giudicate dall'oracolo si stima il tasso di errori decisivi con un'incertezza di ±2–3 punti.

### A3 — Aggiornare la documentazione interna

- **Problema**: la prima sezione di `docs/versioni.md` descrive regole superate (C2, §3.4).
- **Modifica**: un riepilogo delle regole in vigore in testa al file, con rimando al regolamento v1.1.
- **Benefici**: chi riprende il progetto non applica regole vecchie. **Effetti collaterali**: nessuno.

### B1 — Classifica online: il gioco a 4 e 5 teste si può risolvere al computer

- **Problema**: a 4 teste la Tre Lune si risolve completamente in 34 secondi su un computer comune (la Scintilla in 2,2 s); a 5 teste la
  Scintilla completa richiede meno di 2 minuti e 32 milioni di posizioni, una tabella che si può preparare in anticipo (A). Un giocatore con
  un programma accanto può giocare in modo perfetto: da primo vince sempre, da secondo vince al primo errore dell'avversario.
- **Modifica**: per la classifica ufficiale preferire le 6 teste (di cui oggi si conosce solo l'esito, non la tabella completa), oppure
  affiancare un controllo antiabuso basato sulla concordanza con l'oracolo: un giocatore che gioca decine di mosse consecutive tutte
  ottimali in posizioni con una sola mossa vincente è statisticamente sospetto (§9).
- **Benefici**: classifica più credibile. **Effetti collaterali**: partite più lunghe a 6 teste; un controllo antiabuso ha falsi positivi
  da tarare.
- **Esperimenti**: misurare, nelle partite online reali a 4 teste, la quota di mosse che coincidono con l'oracolo per giocatore.

### B2 — Varietà di partenza opzionale

- **Problema**: ogni Luna parte dallo stesso totem; gli agenti giocano la prima mossa quasi a caso (entropia ≈ massima, §10) perché la
  differenza tra le aperture è oltre il loro orizzonte; a gioco perfetto una sola apertura su 20 vince (Tre Lune, 4 teste).
- **Modifica**: un'opzione «uccelli già scesi» (posizioni di partenza degli uccelli a caso, come già nel Makoka del giorno) o un ordine
  delle teste a sorteggio, scegliendo solo le partenze in cui il solutore conferma che vince chi inizia ma con più di una prima mossa
  vincente.
- **Benefici**: più rigiocabilità, meno «libro delle aperture». **Effetti collaterali**: perdita dell'immagine «tutte sul Fuoco»; ogni
  partenza va controllata con il solutore.
- **Esperimenti**: per ogni partenza candidata a 4–5 teste, esito esatto e numero di prime mosse vincenti; tornei tra agenti per
  verificare che l'equilibrio pratico resti vicino al 50%.

### B3 — Spiegare al giocatore la logica delle Magie

- **Problema**: il risultato più netto del calcolo (chi ha almeno tante Magie quante l'avversario vince la Luna che inizia; nella seconda
  Luna ne servono di più) non è scritto da nessuna parte; un principiante tende a spenderle subito.
- **Modifica**: una riga nella sezione «strategia» del «Come si gioca»: «Risparmia le Magie: chi ne ha di più ha il vantaggio nella Luna
  successiva».
- **Benefici**: insegna la decisione strategica principale. **Effetti collaterali**: nessuno (nessuna regola cambia).

### B4 — Verificare le rimonte nella Tre Lune a 6 teste

- **Problema**: tra gli agenti di ricerca a 6 teste chi perde una Luna e inizia la successiva la vince solo nel 21–32% dei casi; la prima
  Luna decide l'84–91% delle partite e solo il 17–28% arriva alla terza (§8.1, C). La teoria spiega il meccanismo (per rimontare
  servono più Magie, §7.2), non la sua intensità a 6 teste.
- **Modifica**: prima misurare, poi decidere. Se il fenomeno si conferma tra persone, una correzione possibile è che chi perde una Luna
  recuperi una Magia, entro il massimo di 3. È una modifica delle regole: le tabelle $V_2$, $V_3$ vanno ricalcolate prima di adottarla
  (vedi D3).
- **Benefici**: più partite aperte fino alla terza Luna. **Effetti collaterali**: le Magie diventano meno scarse e la loro gestione
  pesa meno (§7.2).
- **Esperimenti**: contare rimonte e terze Lune nelle partite umane (A2); ricalcolare $V_2$, $V_3$ con la variante a 4–5 teste e
  ripetere le serie di self-play a 6 teste.

### B5 — Ridurre le Magie a 2 a testa per tutta la partita, senza reintegro sull'1-1

- **Problema**: con 3 Magie e il reintegro, l'ultima fase (due collegamenti o meno) pesa il 72–76% del gioco dopo l'apertura per i programmi forti,
  e una Magia ribalta il 30–33% delle posizioni perse con due collegamenti aperti (misure su regole attuali e con il Balzo, A).
- **Modifica**: 2 Magie a testa per tutta la partita; nessun +1 sullo spareggio.
- **Risultati misurati** (confronto completo in `reports/confronto_magie/confronto.pdf`): ribaltoni a due collegamenti 15,2% e a tre 0,1% (A);
  posizioni vinte con una sola mossa giusta 15,9% invece di 27,5% (A); fase finale 64% invece di 72% a 6 teste (C); partite il 17% più corte (C);
  la scala di forza resta lunga (C). Con gioco perfetto vince ancora chi inizia (A).
- **Effetti collaterali**: a 4 teste chi vince la prima Luna tende a vincere anche la seconda (terza Luna 29–40% invece di circa il 50%, C);
  gli errori decisivi sono un po' più frequenti (22,5 contro 18,4 ogni 100 mosse, AB6, C).
- **Esperimenti**: playtest con persone (A2). L'app non è stata modificata.

### C1 — Regola della torta per la prima Luna (sperimentale)

- **Problema**: vantaggio teorico di chi inizia (A).
- **Modifica**: chi non inizia, dopo la prima mossa, può scegliere di scambiare i ruoli.
- **Benefici**: rende il gioco teoricamente equo. **Effetti collaterali**: un passaggio in più; a 4 teste, con una sola prima mossa
  vincente, la regola obbliga chi inizia a giocare una mossa «neutra» che il solutore saprebbe trovare; utile solo a livelli alti.
- **Esperimenti**: con il solutore, valore di ogni prima mossa per entrambi i giocatori; tornei tra agenti con e senza la regola.

### C2 — Una riga per il Sonno sulla base

- **Problema**: il Sonno sulla base sul Fuoco «sblocca» i gruppi sopra (§3.3), non scritto in modo esplicito.
- **Modifica**: aggiungerlo al regolamento con un esempio. **Effetti collaterali**: nessuno.

### C3 — Togliere tutte le Magie (sperimentale, con cautela)

- **Misurato** (`reports/confronto_magie/confronto.pdf`): con Volo e Balzo e senza Sonno né Rabbia, il gioco ha 31.751 posizioni di una Luna a 4 teste
  e il finale pesa il 46% del gioco dopo l'apertura a 6 teste (A/C). Con gioco perfetto vince sempre chi inizia e chi perde la prima Luna perde la partita.
- **Cautela**: i programmi alpha-beta giocano male in questa regola (MCTS li batte nel 94–96% delle partite, e l'AB limitato alle sole rotazioni batte quello completo, C):
  le misure tra programmi vanno lette con prudenza.
- **Esperimenti**: playtest con persone. È disponibile come regolamento di prova nel Laboratorio dell'app, non nelle partite ufficiali.

### D1 — Togliere il Volo (sconsigliata)
Il Volo moltiplica per 6–10 le posizioni, è necessario al gioco perfetto (A, §7.3) e rende uniforme la regola delle Magie; senza, a 5
teste vince il secondo (A/B). Toglierlo impoverirebbe il gioco.

### D2 — Aggiungere altre Magie o poteri (sconsigliata)
Le Magie sono già la parte più complessa del regolamento; secondo le misure interne del progetto (03/12/2026) con 4 Magie il merito calava.
Più poteri aumentano le eccezioni senza un beneficio dimostrato.

### D3 — Cambiare il numero di Magie o la ricarica dello spareggio senza ricalcolare le tabelle (sconsigliata)
Le tabelle $V_2$ e $V_3$ (§7.2) mostrano che il numero di Magie decide le Lune con gioco perfetto: ogni modifica va prima ricalcolata con
il solutore (pochi minuti a 4 e 5 teste).

# 18. Potenziale di sviluppo

| Direzione | Potenziale | Classe |
|---|---|---|
| Gioco digitale competitivo (online, classifica) | alto: partite brevi, orologio, bot già pronti; serve rafforzare la classifica (B1) | E |
| Puzzle giornaliero («Makoka del giorno») | alto: il solutore esatto garantisce enigmi corretti; il Volo aggiunge varietà | B (il codice esiste) |
| Strumento didattico (teoria dei giochi, parità, risoluzione) | medio: gioco piccolo, risolto, con una storia chiara | E |
| Gioco da tavolo fisico | incerto: totem a teste ruotanti e intercambiabili è un componente costoso; regole con molte eccezioni | D |
| Torneo tra programmi | basso a 4–5 teste (risolto); medio a 6 teste nella Tre Lune (risolta solo debolmente, cioè l'esito) | A/B |


# 19. Giudizio indipendente

Parere del valutatore, come game designer incaricato di esaminare un prototipo. Ogni risposta rimanda alle evidenze; dove l'evidenza manca
lo si dice.

**1. Il gioco è valido?** Sì, come sistema di regole. È finito, senza patte (A), implementato senza errori rispetto a un motore scritto
in modo indipendente (A), con un equilibrio pratico tra i giocatori (C) e una scala di abilità lunga (C). Non è dimostrato che sia
**divertente**: mancano dati umani.

**2. Ha una propria identità?** Sì. Il totem che deve guardare il Fuoco, le teste che si «incollano» quando si allineano, gli uccelli
che scendono: è un'immagine riconoscibile e coerente, e la regola «la rotazione si ferma al primo allineamento» non è stata trovata in
nessuno dei giochi esaminati (E, sulla base della ricerca del §14).

**3. È originale o derivativo?** La **combinazione** è originale; i singoli elementi hanno precedenti: il gioco dell'ultima mossa (Nim),
la lotta di parità (Dots and Boxes), la rotazione come mossa (Pentago, Khet), il riordino della pila (Tiki Topple, per il Volo), i poteri
a consumo (Santorini). Non è un derivato di un singolo gioco (E).

**4. Le meccaniche funzionano bene insieme?** Sì, secondo le misure: ogni componente è necessario al gioco perfetto (A), le restrizioni
singole costano qualcosa a 4 teste e quasi nulla a 5 e 6 (C: le meccaniche si sostituiscono in parte), il Volo rende regolare la teoria delle
Magie (A). Il punto debole è l'interfaccia tra Sonno e Volo (C1): due regole che si contraddicono in una situazione frequente.

**5. Le decisioni sono interessanti?** Lo sono in senso tecnico: nelle partite perfette chi vince ha spesso una sola mossa giusta tra 13
(73% delle posizioni vinte, A), gli errori decisivi sono frequenti anche per i programmi (C), e le decisioni sulle Magie hanno conseguenze
sulle Lune successive (A). Se siano interessanti **per una persona**, e non solo difficili, resta da verificare (D): un gioco in cui la
mossa giusta è unica e invisibile può risultare opaco.

**6. La profondità strategica è adeguata?** Sì, per un duello breve: la profondità di calcolo rende fino ad almeno 9 mezzi turni (C), e il
tetto teorico (il giocatore perfetto) è lontanissimo dai programmi di ricerca (A/C). Il gioco è **prevalentemente combinatorio** (calcolo di
sequenze esatte e di parità, decisivo soprattutto in apertura) con una **componente di pianificazione** (gestione delle Magie tra le Lune);
la tattica immediata conta poco (il Greedy perde il 98,5% contro il Tattico a 3 mezzi turni, C).

**7. L'equilibrio è soddisfacente?** Tra chi inizia e chi risponde, in pratica sì (C): chi inizia vince circa il 50% a ogni livello
imperfetto e la prima Luna è equilibrata. In teoria no (A): vince sempre chi inizia. Il difetto teorico è dello stesso tipo di
quello di Pentago, che il mercato ha accettato. Meno soddisfacente è l'equilibrio **dentro** la Tre Lune: chi perde una Luna rimonta di
rado, soprattutto a 6 teste, dove tra i programmi di ricerca la prima Luna decide l'84–91% delle partite e solo il 17–28% arriva alla
terza (C). A 4 teste la terza Luna si gioca in circa metà delle partite. Va verificato con persone (B4).

**8. È competitivo rispetto ai giochi similari?** Sul piano della struttura sì (originalità della combinazione, strategia tra i round, un
ecosistema digitale completo). È meno competitivo sulla semplicità del regolamento e sulla varietà di partenza rispetto a Onitama o
Santorini (E). Senza dati di mercato o di gradimento non si può dire di più.

**9. Quali difetti l'autore potrebbe non riconoscere?**

- Il gioco a 4 teste è **risolto**: chiunque abbia questo laboratorio (o ne scriva uno in un pomeriggio) gioca in modo perfetto; per una
  classifica online è un problema (A).
- L'incongruenza C1 non è un caso raro: compare in circa 4 Lune casuali su 10 (C).
- Il principio strategico più importante del gioco (le Magie) non è spiegato al giocatore (§7.2, B3).
- Il regolamento è lungo per la durata della partita; il «Classico immediato» che `docs/versioni.md` voleva proteggere oggi non c'è più
  (E).
- A 6 teste la Tre Lune tende a chiudersi alla seconda Luna: la regola «inizia chi ha perso» non basta a rimontare (C, e A per la
  teoria delle Magie).
- La varietà delle aperture misurata sugli agenti è alta solo perché gli agenti non capiscono le aperture; ad alto livello c'è una sola
  apertura buona (A).

**10. Quali modifiche sono indispensabili?** A1 (risolvere C1), A2 (dati umani), A3 (documentazione). Nessuna modifica delle regole di
fondo è indispensabile.

**11. Conviene continuare lo sviluppo o riprogettare alcune parti?** Continuare. Non ci sono problemi strutturali che richiedano una
riprogettazione; ci sono un'incoerenza da chiudere, una scelta da fare per la classifica online (B1) e una verifica con persone da
cominciare. Riprogettare il Sonno (che genera la maggior parte delle eccezioni) è un'opzione da valutare **dopo** i dati umani, non prima.

**12. Qual è il potenziale reale del progetto?** Un buon gioco astratto digitale di nicchia, per giocatori di duelli brevi, con una base
tecnica (motore, solutore, bot, online) superiore alla media dei prototipi. Il potenziale come gioco da tavolo fisico e come prodotto di
massa non è valutabile con le evidenze disponibili (D).

## 19.1 Esperienza dei giocatori: non validata
Il database di playtest (`makoka-playtest`, Cloudflare D1, consultato in sola lettura l'8/12/2026) contiene 1 tester e **0 partite, 0
risposte, 0 segnalazioni**. Comprensibilità, durata percepita, coinvolgimento, difficoltà, tensione, soddisfazione, percezione di
equilibrio, sensazione di controllo e abbandoni **non sono stati misurati**. Nessun dato è stato inventato. Come strumento per raccoglierli,
il GUESS (Phan et al. 2016) è stato sviluppato e validato per i videogiochi ed è quindi applicabile alla versione digitale di MAKOKA (la
versione breve GUESS-18 è adatta a un playtest); il GEQ ha una validità strutturale debole secondo la revisione di Law et al. (2018) ed è
da usare con cautela.

# 20. Verdetto finale

## PROGETTO PROMETTENTE

**Motivazione.** Non si usa un punteggio medio. La scelta segue tre constatazioni:

1. **Non è «molto solido»** perché la dimensione dell'esperienza dei giocatori non è validata (0 partite umane) e restano un'incoerenza di
   regole frequente (C1) e un rischio concreto per la classifica online (gioco risolto a 4 teste). Un verdetto «molto solido» su un gioco
   mai giocato da persone non sarebbe scientificamente difendibile.
2. **Non è «da rivedere» né «debole»** perché non sono emersi problemi strutturali: il gioco è finito e senza patte (A), l'equilibrio
   tra chi inizia e chi risponde è buono (C), non esistono strategie semplici dominanti tra quelle provate (A/C), ogni meccanica conta (A), la scala di abilità è
   lunga (C), il motore è corretto (A).
3. **Non è «non ancora valutabile»** perché la parte strutturale del gioco è valutata con evidenze forti: due terzi delle domande del
   rapporto hanno una risposta di classe A, B o C.

Il gioco ha elementi distintivi e una base solida, ma ha bisogno di interventi mirati (A1–A3, B1) e soprattutto di prove con persone.

## Il verdetto dell'esperto

*All'autore.*

Ha costruito un gioco che regge alla prova più dura che un astratto possa subire: essere risolto al computer. Il risultato è chiaro.
MAKOKA è finito, non ha patte, ogni sua regola serve, e il suo codice fa esattamente ciò che il regolamento dice, salvo un caso. Pochi
prototipi arrivano a questo livello di pulizia.

**Il merito più importante** è la struttura delle Lune con le Magie condivise. Il calcolo esatto mostra una regola semplice e profonda:
chi inizia una Luna la vince se ha almeno tante Magie quante l'avversario, e per rimontare nella seconda ne servono di più. È una vera
decisione strategica tra un round e l'altro, rara nei duelli brevi, e vale a 4, 5 e 6 teste. Il Volo, che rende questa regola uniforme e
moltiplica lo spazio del gioco, è la seconda cosa riuscita.

**Il difetto più grave** non è nelle regole: è che nessuna persona ha ancora giocato a MAKOKA in modo registrato. Tutto ciò che sappiamo
sul divertimento, sulla chiarezza e sulla durata percepita sono ipotesi. Sul piano del gioco, il difetto più serio è che a 4 teste è
completamente risolto in mezzo minuto: chi gioca con un programma accanto vince sempre la partita che inizia. Per una classifica online è
un problema reale.

**Rispetto ai giochi simili**, MAKOKA è più originale nella combinazione e più ricco nella strategia tra i round di Pentago o Quixo, ma ha
un regolamento più lungo e una partenza meno varia di Onitama e Santorini. Ha lo stesso difetto teorico di Pentago (vince chi inizia), che
in pratica non si vede: tra giocatori che sbagliano anche solo una mossa su venti, chi inizia vince circa la metà delle volte.

**Da preservare**: il Volo e le Magie a consumo condivise tra le Lune. Le misure dicono che sono ciò che rende il gioco profondo e
regolare; toglierli lo impoverirebbe e, a 5 teste, cambierebbe perfino il vincitore teorico.

**La modifica più urgente** è piccola: decidere se una testa addormentata conta per il Volo e scriverlo (oggi conta per il Volo ma non per
la rotazione). Capita in circa quattro Lune su dieci. Subito dopo: spostare la classifica sulle 6 teste o aggiungere un controllo
antiabuso, e spiegare ai giocatori che le Magie si risparmiano. A 6 teste, però, tra i programmi le rimonte sono rare: va controllato
con persone prima di farne la modalità di riferimento.

**Sul futuro**: il gioco merita di essere sviluppato, perché la sua base è solida e misurata come poche. Ma il prossimo passo non è un'altra
regola: è un tavolo con dieci persone vere. Se il playtest confermerà che le decisioni sono leggibili e la tensione della terza Luna arriva
anche a chi non calcola, MAKOKA ha tutto per diventare un duello digitale di nicchia di buon livello. Se il playtest dirà che il gioco è
opaco, la parte da semplificare è il Sonno, non il Volo.



# 21. Bibliografia

- J. von Neumann, O. Morgenstern, *Theory of Games and Economic Behavior*, Princeton University Press, 1944.
- C. E. Shannon, «Programming a Computer for Playing Chess», *Philosophical Magazine*, s. 7, 41(314), 256–275, 1950.
- L. V. Allis, *Searching for Solutions in Games and Artificial Intelligence*, tesi di dottorato, Rijksuniversiteit Limburg, Maastricht, 1994.
- J. Schaeffer, N. Burch, Y. Björnsson, A. Kishimoto, M. Müller, R. Lake, P. Lu, S. Sutphen, «Checkers Is Solved», *Science* 317(5844), 1518–1522, 2007.
- A. Jaffe, A. Miller, E. Andersen, Y.-E. Liu, A. Karlin, Z. Popović, «Evaluating Competitive Game Balance with Restricted Play», *Proc. AIIDE-12*, AAAI, 26–31, 2012, doi:10.1609/aiide.v8i1.12513.
- M. E. Glickman, A. C. Jones, «Models and Rating Systems for Head-to-Head Competition», *Annual Review of Statistics and Its Application* 12, 259–282, 2025 (testo non consultato; citazione verificata).
- M. H. Phan, J. R. Keebler, B. S. Chaparro, «The Development and Validation of the Game User Experience Satisfaction Scale (GUESS)», *Human Factors* 58(8), 1217–1247, 2016.
- R. A. Bradley, M. E. Terry, «Rank Analysis of Incomplete Block Designs: I. The Method of Paired Comparisons», *Biometrika* 39, 324–345, 1952.
- E. B. Wilson, «Probable Inference, the Law of Succession, and Statistical Inference», *JASA* 22, 209–212, 1927.
- C. L. Bouton, «Nim, a Game with a Complete Mathematical Theory», *Annals of Mathematics* 3, 35–39, 1901–02.
- E. R. Berlekamp, *The Dots and Boxes Game: Sophisticated Child's Play*, A K Peters, 2000.
- G. Irving, «Pentago is a First Player Win: Strongly Solving a Game Using Parallel In-Core Retrograde Analysis», arXiv:1404.0743, 2014.
- L. Kocsis, C. Szepesvári, «Bandit Based Monte-Carlo Planning», *ECML 2006*, LNCS 4212, 282–293 (UCT, usato per l'agente MCTS).
- H. J. van den Herik, J. W. H. M. Uiterwijk, J. van Rijswijck, «Games Solved: Now and in the Future», *Artificial Intelligence* 134(1–2), 277–311, 2002.
- R. Gasser, «Solving Nine Men's Morris», *Computational Intelligence* 12(1), 1996.
- S. Edelkamp, P. Kissmann, conteggio delle posizioni di Forza Quattro (2008), citato tramite fonte secondaria (`sources/fonti.md`).
- J. Tromp, conteggio delle posizioni legali del Go 19×19, 2016.
- S. Tanaka, F. Bonnet, S. Tixeuil, Y. Tamura, «Quixo Is Solved», arXiv:2007.15895, 2020.
- Giochi comparabili e pagine consultate: elenco con URL in `sources/fonti.md`.


# Appendice A — Classificazione delle evidenze (Parte VIII)

| Risultato | Classe |
|---|---|
| Ogni Luna termina; nessuna patta; esiste una strategia vincente | A (dimostrazione) |
| Motore dell'app e motore indipendente coincidono su 738.403 posizioni | A per le posizioni coperte; C come affermazione generale |
| Solutore dell'app e solutore indipendente coincidono su 3000 posizioni | A per le posizioni coperte |
| Vince chi inizia: 4 teste (Tre Lune e Scintilla) | A (esplorazione completa verificata) |
| Vince chi inizia: 5 teste (Scintilla completa; Tre Lune rapida) e 6 teste (rapide) | B (calcolo esaustivo non verificato in modo incrociato) |
| Tabelle delle Magie $V_2$, $V_3$ (4 teste / 5–6 teste) | A / B |
| Restricted play esatto: ogni componente necessario (4 teste) | A |
| Chi chiude l'apertura lascia un totem vinto nell'87% dei casi (4 teste) | A |
| Volo: ×6 posizioni a 4 teste, ×10 a 5 teste; senza Volo a 5 teste vince il secondo | A / B |
| Incongruenza C1 esiste | A (riprodotta); non cambia l'esito a 4 teste (A) né a 5 (B) |
| Frequenza di C1 (circa 4 Lune casuali su 10) | C |
| Equilibrio pratico (chi inizia ≈ 50% per agenti imperfetti) | C |
| Scala di abilità, rating, rendimento della profondità, errori decisivi | C |
| Restricted play tra agenti | C |
| Entropia delle aperture | C (agenti), A (perfetto: una sola apertura) |
| Il gioco è prevalentemente combinatorio con una componente di pianificazione | D (interpretazione delle misure) |
| Le decisioni possono risultare opache per le persone | D |
| Originalità della combinazione | E (ricerca comparativa non esaustiva) |
| Giudizi su regolamento, identità, potenziale | E (valutatore; nessun giudizio di giocatori) |
