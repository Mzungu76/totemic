---
title: "MAKOKA SENZA EFFETTI – RIANALISI, CONFRONTO E PROBLEMA DEI DUE COLLEGAMENTI"
date: "2 dicembre 2026"
lang: it
---

# MAKOKA SENZA EFFETTI – RIANALISI, CONFRONTO E PROBLEMA DEI DUE COLLEGAMENTI

**Gioco valutato:** modalità «Tre giri» (Tre Lune e Scintilla, 4–6 teste) con le sole rotazioni: nessuno ha Sonno, Rabbia o Paura. Tutte le altre regole (apertura a teste singole, classico, giri, chi perde inizia il giro dopo) sono quelle del codice.\
**Versione:** repository `mzungu76/totemic`, commit `616d59d`.\
**Data:** 2 dicembre 2026.\
**Come è stato ottenuto il gioco senza effetti:** gli effetti risultano già usati da entrambi all'inizio della partita (stesso motore validato nel rapporto 01, nessuna regola nuova). I bot del gioco sono stati provati allo stesso modo, togliendo gli effetti nello stato iniziale.\
**Dati:** `dati/senza-effetti/`, `dati/varianti/`; strumenti in `strumenti/` (README).

Etichette come nei rapporti precedenti: **[ESATTO]** calcolo completo, **[SIM]** simulazione con margine d'errore, **[CODICE]** lettura del codice, **[IPOTESI]** da verificare.

---

## 1. Sintesi

1. **Senza effetti il gioco è molto più piccolo**: 1.966 stati in Scintilla a 4 teste e 310.677 in Tre Lune a 6 teste, contro 1,1 e oltre 196 milioni con gli effetti [ESATTO]. Si risolve in meno di un secondo.
2. **Vince sempre chi inizia il primo giro**, come con gli effetti, in tutte e sei le configurazioni [ESATTO]. In Tre Lune lo schema è fisso: chi inizia un giro lo vince, quindi A vince il primo, B il secondo, A il terzo.
3. **Il gioco è più stretto**: nelle posizioni vinte ci sono in media 1,6–2,2 mosse vincenti, contro 4,6–8,7 con gli effetti; il 70% delle posizioni vinte ne ha una sola (a 4 teste) [ESATTO, SIM].
4. **A 4 teste il gioco si esaurisce con poco calcolo**: un programma che guarda 6–9 mezzi turni avanti gioca quasi perfettamente (2,3% di errori, 47% contro il perfetto, vince ogni volta che inizia). A 6 teste no: lo stesso programma perde 200 partite su 200 [SIM].
5. **La riduzione a due collegamenti è un problema reale per chi gioca molto, non per chi impara.** Ogni giro arriva a due collegamenti aperti (100% dei giri, a ogni altezza). Da lì l'esito si legge con una regola di una riga e i giocatori forti non sbagliano più: la partita è già decisa e si gioca a vuoto per il 18–39% delle mosse. Gli errori che decidono la partita stanno quasi tutti nell'apertura, dove per un giocatore che calcola poco l'esito cambia di mano quasi a ogni mossa [ESATTO, SIM].
6. **Soluzione proposta**: l'«Annuncio di Makoka». Con due collegamenti aperti il giro finisce subito secondo la regola, che sta su una carta. Toglie il 12–40% delle mosse, non cambia il valore del gioco né l'equilibrio (50% ± 2), non cambia la scala di abilità [ESATTO, SIM]. Non rende il gioco più profondo: per tenere vivo il finale serve uno strumento in più. Tra quelli misurati funziona solo il pacchetto completo degli effetti, che però va **rinnovato a ogni giro**, così non decide più il conteggio (§ 6).

---

## 2. Il gioco senza effetti: risultati

### 2.1 Valore e prime mosse [ESATTO]

| Configurazione | Vince con gioco perfetto | Prime mosse vincenti | Durata con gioco perfetto |
|---|---|---|---|
| Scintilla 4 | chi inizia | 2 su 20 | 39 mezzi turni |
| Scintilla 5 | chi inizia | 5 su 25 | 51 |
| Scintilla 6 | chi inizia | **1 su 30** (girare la base di 2) | 91 |
| Tre Lune 4 | chi inizia (2–1) | 2 su 20 | 85 |
| Tre Lune 5 | chi inizia (2–1) | 5 su 25 | 111 |
| Tre Lune 6 | chi inizia (2–1) | 1 su 30 | 191 |

«Durata»: chi vince accorcia, chi perde allunga. Anche cambiando chi inizia il giro dopo (inizia chi ha vinto) il risultato non cambia [ESATTO].

### 2.2 Complessità [ESATTO]

| Configurazione | Stati raggiungibili | Branching medio apertura / classico | Min–max classico | Partite distinte |
|---|---|---|---|---|
| Scintilla 4 | 1.966 | 11,9 / 8,1 | 1–12 | 2,0·10^29 |
| Scintilla 5 | 12.426 | 14,2 / 10,0 | 1–17 | 1,0·10^49 |
| Scintilla 6 | 77.685 | 16,5 / 11,8 | 1–18 | 5,3·10^73 |
| Tre Lune 4 | 7.849 | 11,8 / 8,1 | 1–12 | 4,2·10^87 |
| Tre Lune 5 | 49.673 | 14,2 / 10,0 | 1–17 | 5,2·10^146 |
| Tre Lune 6 | 310.677 | 16,5 / 11,8 | 1–18 | 7,5·10^220 |

Nell'84–89% degli stati vince chi muove, ma con 1,6–2,2 mosse vincenti su 8–16.

**Una proprietà strutturale** [ESATTO]. Nel classico senza effetti l'esito dipende solo dai **valori dei collegamenti aperti** (di quanti scatti il gruppo sopra deve girare per allinearsi a quello sotto), non dall'altezza del totem, non dalle teste e non dalla dimensione dei gruppi. Verificato su tutte le posizioni a 4, 5 e 6 teste con 2, 3, 4 e 5 collegamenti aperti: 25, 125, 625 e 3.125 «forme», purezza 100%. Il classico è quindi un gioco su una fila di numeri da 1 a 5: girare un gruppo toglie al collegamento sotto e aggiunge a quello sopra, e un collegamento si chiude quando arriva a 0 (o a 6). Più teste allungano l'apertura e la fila, ma non cambiano il gioco.

### 2.3 Torneo a girone, Tre Lune [SIM]

100 partite per coppia, ruoli alternati, seed 2026; ±10 punti per cella.

**4 teste**

| riga contro colonna | Random | Greedy | Tactical | AB3 | MCTS | Minimax | Perfetto | media |
|---|---|---|---|---|---|---|---|---|
| Random | — | 28% | 2% | 0% | 0% | 0% | 0% | 5,0% |
| Greedy | 72% | — | 0% | 0% | 0% | 0% | 0% | 12,0% |
| Tactical | 98% | 100% | — | 17% | 0% | 0% | 0% | 35,8% |
| AB3 | 100% | 100% | 83% | — | 0% | 0% | 0% | 47,2% |
| MCTS | 100% | 100% | 100% | 100% | — | 0% | 0% | 66,7% |
| Minimax | 100% | 100% | 100% | 100% | 100% | — | **39%** | 89,8% |
| Perfetto | 100% | 100% | 100% | 100% | 100% | 61% | — | 93,5% |

Errori in posizione vinta: Random 72%, Greedy 71%, Tactical 49%, AB3 39%, MCTS 25%, **Minimax 2,3%**, Perfetto 0%.

**6 teste**: stessa classifica; Minimax perde 100% contro il Perfetto (19% di errori), MCTS 35%, AB3 46%. Elo stimati (Random = 0): Tactical 763, AB3 1.139, MCTS 1.757, Minimax 2.556, Perfetto 3.426.

**Bot del gioco senza effetti** (Tre Lune 4 teste, 40 partite per coppia): Medio batte Facile 40/40, Difficile batte Medio 40/40, Maestro batte Difficile 39/40. Il Maestro perde 40/40 contro il Perfetto (21% di errori in posizione vinta).

### 2.4 Vantaggio di chi inizia con errori casuali [SIM]

Auto-gioco del perfetto con probabilità ε di mossa casuale, 2.000 partite per punto (±2,2).

| ε | Scintilla 4 | Tre Lune 4 | Scintilla 6 | Tre Lune 6 | *Scintilla 4 con effetti* | *Tre Lune 4 con effetti* |
|---|---|---|---|---|---|---|
| 0 | 100% | 100% | 100% | 100% | 100% | 100% |
| 2% | **76,4%** | 64,6% | 60,1% | 51,8% | 64,3% | 55,3% |
| 5% | 61,7% | 52,2% | 50,9% | 49,4% | 52,8% | 50,1% |
| 10% | 52,5% | 51,2% | 50,3% | 50,5% | 49,7% | 49,1% |
| 20–50% | 48–54% | 49–51% | 49–51% | 48–50% | 49–51% | 49–50% |

Senza effetti il vantaggio di chi inizia resiste un po' di più agli errori, soprattutto a 4 teste.

### 2.5 Profondità [SIM]

Alpha-beta a profondità fissa, Tre Lune, 200 partite per coppia: il più profondo vince 91% / 85,5% / 97% / 77,5% / 81,5% (4 teste, da AB2–AB1 a AB6–AB5) e 95% / 86% / 95,5% / 83,5% / 90% (6 teste). Nessun AB vince contro il perfetto.

### 2.6 Restricted play [ESATTO, SIM]

| Limitazione | Esatto (tutte le altezze, Scintilla e Tre Lune) | Score limitato, ε = 10%, Scintilla 4 / 6 | Tre Lune 4 / 6 | *con effetti, Scintilla 4 / Tre Lune 4* |
|---|---|---|---|---|
| controllo | — | 48,5% / 47,9% | 49,9% / 47,7% | 50,8% / 49,9% |
| solo rotazioni di 1 scatto | chi la subisce perde se inizia | 4,8% / 5,2% | 6,7% / 7,0% | 8,5% / 12,4% |
| solo rotazioni massime | idem | 8,4% / 8,7% | 13,4% / 14,2% | 13,4% / 21,5% |
| può passare (timer) | vince sempre | **78,5% / 77,4%** | 61,4% / 63,6% | 69,0% / 49,7% |

Senza effetti l'exploit del timer è ancora più forte, e la scelta dell'ampiezza della rotazione pesa ancora di più.

---

## 3. Confronto ragionato tra i due sistemi

| Aspetto | Senza effetti | Con gli effetti (attuale) | Lettura |
|---|---|---|---|
| Valore teorico | vince chi inizia (6/6) | vince chi inizia (6/6) | Nessuno dei due risolve il problema della partenza fissa. |
| Dimensione | 2·10^3 – 3·10^5 stati | 10^6 – 2·10^8 stati | Senza effetti un telefono risolve il gioco all'istante; una persona può impararne parti grandi. |
| Mosse vincenti in posizione vinta | 1,6–2,2 | 4,6–8,7 | Senza effetti più tagliente ma più povero di alternative. |
| Quanto calcolo serve per giocare bene (4 teste) | 6–9 mezzi turni bastano (2,3% di errori) | stesso calcolo: 20% di errori | **Il guadagno principale degli effetti**: a 4 teste rendono il gioco non esauribile. |
| Quanto calcolo serve (6 teste) | Minimax 19% di errori, perde 100% | Minimax ≈20% (4 teste) | A 6 teste anche il gioco puro resiste. |
| Equilibrio pratico (ε ≥ 5%) | 49–62% | 49–53% | Simili; senza effetti a 4 teste il vantaggio dura di più. |
| Struttura dei giri (Tre Lune) | schema fisso A–B–A; ogni giro è una Scintilla | logoramento: chi ha più effetti vince il giro; il primo giro si sacrifica nel 77% dei casi | Senza effetti i giri sono puliti ma ripetitivi; con effetti sono legati ma sbilanciati dal conteggio. |
| Finale (vedi § 4) | tabella da 25 voci con regola di una riga; nessun errore dei giocatori forti dopo 3 aperti | 1.600 classi (forma + effetti), purezza 95%; i giocatori forti sbagliano ancora nel finale (19% dei loro errori decisivi) | Gli effetti fanno ciò per cui erano stati introdotti: tengono vivo il finale. |
| Durata del finale | ingresso a ≤2 aperti al 60–92% del giro | ingresso al 29–51% del giro: il finale dura di più | Gli effetti allungano la fase a due collegamenti invece di accorciarla. |
| Regole | una pagina | tre effetti con eccezioni | Il sistema puro è molto più accessibile. |
| Exploit del timer | ancora più forte | forte | Da correggere in entrambi. |
| Bot del gioco | Maestro: 21% di errori | Maestro: sbaglia sempre l'apertura | Senza effetti il gioco perfetto starebbe facilmente in app. |

**In sintesi.** Il gioco puro è più elegante, più leggibile e più trasparente, ma a 4 teste si esaurisce con poco calcolo e il suo finale è una regola da imparare a memoria. Gli effetti risolvono proprio questi due difetti: profondità a 4 teste e finale vivo. In cambio introducono il conteggio delle risorse tra i giri, un regolamento lungo e un finale più lungo. Nessuno dei due sistemi risolve la partenza fissa né l'exploit del timer.

---

## 4. La riduzione a due collegamenti: è un problema reale?

### 4.1 Che cosa si intende

Nei documenti del progetto (`docs/resoconto-dinamiche.md`, `docs/sintesi-profondita.md`) l'autore riporta che dopo molte partite «il gioco si riduce presto a un inseguimento su due allineamenti mancanti, quindi diventa meccanico; le prime rotazioni contano poco». Gli effetti erano nati per risolvere questo.

### 4.2 Che cosa dicono i calcoli [ESATTO]

- **È inevitabile.** Senza effetti un collegamento chiuso non si riapre mai, quindi ogni giro passa da 2 e poi da 1 collegamento aperto (100% dei giri simulati, a ogni altezza).
- **Il finale a due collegamenti è una regola di una riga.** Chiamiamo «scarto» di un collegamento il numero di scatti che il gruppo sopra deve girare per allinearsi a quello sotto. Con due collegamenti aperti, **chi deve muovere perde se lo scarto in alto è 1 (e quello in basso non è 5), oppure se gli scarti sono 5 in basso e 2 in alto. In tutti gli altri 20 casi su 25 vince.** Vale a 4, 5 e 6 teste.

| scarto basso \ alto | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| 1 | perde | vince | vince | vince | vince |
| 2 | perde | vince | vince | vince | vince |
| 3 | perde | vince | vince | vince | vince |
| 4 | perde | vince | vince | vince | vince |
| 5 | vince | perde | vince | vince | vince |

- **Con tre collegamenti aperti** le forme sono 125 (84% vinte per chi muove): una tabella che un giocatore assiduo può imparare in parte.
- **Con gli effetti** la stessa forma non basta più: 1.600 classi (forma + effetti rimasti) e anche così l'esito è determinato solo nel 95% dei casi.

### 4.3 Che cosa dicono le partite simulate [SIM]

Scintilla (un giro, così valore del giro e della partita coincidono), 300 partite per agente. «Coda» = mezzi turni giocati dopo l'ingresso a ≤2 aperti. «Errori decisivi» = mosse che trasformano una posizione vinta in persa, misurate con l'oracolo esatto.

| Sistema, teste, giocatore | Ingresso a ≤2 aperti | Coda | Errori decisivi in apertura | … con ≥4 aperti | … con 3 aperti | … con ≤2 aperti |
|---|---|---|---|---|---|---|
| Senza effetti, 4, Minimax | 73% del giro | 26,7% | **100%** | 0% | 0% | 0% |
| Senza effetti, 4, AB5 | 60% | 38,7% | 61% | 17% | 16% | 6% |
| Senza effetti, 4, AB3 | 63% | 37,7% | 65% | 13% | 13% | 9% |
| Senza effetti, 4, Tactical | 64% | 36,5% | 59% | 9% | 18% | 14% |
| Senza effetti, 6, Minimax | 81% | 18,0% | **94%** | 6% | 0% | 0% |
| Senza effetti, 6, AB5 | 72% | 27,2% | 61% | 29% | 9% | 1% |
| Con effetti, 4, Minimax | 37% | 65,8% | 64% | 16% | 16% | 4% |
| Con effetti, 4, AB5 | 29% | 71,5% | 48% | 10% | 26% | 16% |

Nel finale a due aperti il 75–99% delle rotazioni è di un solo scatto (mosse d'attesa).

Il dato più importante è il **ritmo degli errori in apertura**. Per AB3 e AB5, a 4 e 6 teste, in apertura ci sono 73–79 errori decisivi ogni 100 mosse. Vuol dire che l'esito teorico cambia di mano quasi a ogni mossa: per chi non calcola a fondo, l'apertura è quasi un lancio di moneta.

### 4.4 Diagnosi

Il problema è reale, ma non è quello che il nome suggerisce. Arrivare a due collegamenti non è un difetto: è la fine naturale di ogni gioco «vince chi fa l'ultima mossa» (succede anche nel Nim [F1]). Il difetto è in come si distribuiscono le decisioni:

1. **Il giro si decide quando non si vede.** Le mosse che decidono stanno nell'apertura e nei primi turni del classico, dove servono molti mezzi turni di calcolo. Chi calcola poco le gioca quasi a caso: per lui le prime rotazioni «contano poco» perché non ne vede l'effetto, anche se in realtà decidono tutto.
2. **Il giro si gioca quando è già deciso.** Da tre o due collegamenti aperti in poi un giocatore esperto non sbaglia più (0% di errori per Minimax a 4 e 6 teste). Restano dal 18% al 39% delle mosse, quasi tutte da uno scatto, il cui esito è noto.
3. **In Tre Lune la coda si ripete tre volte**, e senza effetti i tre giri seguono lo stesso schema.

**Per chi è un problema.**
- *Principianti e giocatori occasionali* (simulati da Tactical e AB3): no. Il finale è ancora il punto in cui sbagliano (14–31% dei loro errori decisivi): per loro è la parte in cui si impara.
- *Giocatori assidui* (simulati da AB5 e Minimax): sì. Una volta imparata la regola dei due collegamenti, e in parte quella dei tre, l'ultimo quarto di ogni giro è un'esecuzione. L'autore lo ha descritto proprio così dopo molte partite: è l'unica testimonianza d'esperienza disponibile, quindi va confermata con altri giocatori [IPOTESI sui numeri, testimonianza nel repository].
- *Gioco da tavolo*: la coda pesa di più, perché ogni mossa d'attesa è una rotazione fisica.
- *Gioco digitale*: pesa meno (le mosse sono veloci), ma resta il senso di «già deciso».

---

## 5. Soluzioni provate [ESATTO, SIM]

Tutte misurate con lo stesso motore, sugli stessi agenti.

| Soluzione | Che cosa fa | Coda | Errori dei forti nel finale | Equilibrio (ε = 2–10%) | Valore teorico | Esito |
|---|---|---|---|---|---|---|
| **Annuncio di Makoka** (giro assegnato con la regola a 2 aperti) | toglie la coda | **0%**; partite −12/−40% di mosse | — | 50–53% (invariato) | invariato | **funziona per il ritmo**, non aggiunge profondità |
| Più teste, più forza (un gruppo gira al massimo di tanti scatti quante sono le sue teste) | il finale dipende anche dalla dimensione dei gruppi (375 classi a 6 teste, la sola forma decide nel 75%) | 22–27% | 0% (Minimax) | 21–49% a 4 teste (instabile) | cambia (vince il secondo a 4 e 6 teste) | **scartata**: più mosse da uno scatto, nessun errore in più nel finale |
| Un Sonno a testa per partita | risorsa unica | fase a ≤2 aperti: 40–46% delle mosse (4 teste) | 0% (Minimax) | 50–59% | vince chi inizia | **scartata**: allunga la coda |
| Un Sonno a testa, rinnovato a ogni giro | idem per giro | come sopra | 0% (Minimax) | 49–61% | vince chi inizia | **scartata** |
| Tre effetti rinnovati a ogni giro | il pacchetto attuale, ma che torna a ogni giro | come con gli effetti (65–72%) | sì: 19% dei loro errori decisivi | 49,5–53,7% | vince chi inizia | **funziona per la profondità**, toglie il conteggio tra i giri; allunga la partita |

Dettagli sull'Annuncio (Tre Lune):
- *Durata.* Minimax contro Perfetto passa da 67,0 a 53,2 mezzi turni a 4 teste e da 86,8 a 66,4 a 6 teste; tra giocatori con il 10% di errori da 59,5 a 46,7 (4 teste) e da 98,4 a 86,6 (6 teste).
- *Equilibrio.* Invariato.
- *Scala di abilità.* Invariata: AB5 perde sempre contro il Perfetto, Minimax ottiene 47% a 4 teste.

Dettagli sui tre effetti rinnovati (Tre Lune 4 teste):
- *Equilibrio.* Chi inizia vince 53,7% (ε = 2%) e 49,5% (ε = 10%).
- *Giri.* Chi inizia un giro lo vince il 64–75% delle volte: inizia chi ha appena perso, quindi c'è un vero recupero. Si arriva al terzo giro nel 92–98% delle partite.
- *Effetti.* Se ne usano 5,4–5,9 a testa per partita.
- *Profondità.* Minimax perde 100/100 contro il Perfetto.
- *Sacrificio del primo giro.* Con gioco perfetto chi inizia un giro con tutti gli effetti lo vince (tabella dei giri, rapporto 02), quindi perdere apposta un giro non serve più.

Già scartate dal progetto e non ripetute: vietare 2 o 3 aperti (sposta il finale, non lo toglie), velocità degli animali (375 voci, nessun guadagno di profondità), punteggi per collegamento (52% di patte) (`docs/laboratorio-dinamiche.md`, `docs/resoconto-dinamiche.md`).

---

## 6. Proposta

### 6.1 Soluzione al problema dei due collegamenti: l'«Annuncio di Makoka»

**Regola** (una riga sul regolamento, una carta al tavolo):

> Quando restano due soli collegamenti aperti e nessun effetto è in corso, il giro finisce. Lo perde chi deve muovere se lo scarto in alto è 1 (e quello in basso non è 5), oppure se gli scarti sono 5 in basso e 2 in alto; altrimenti lo vince.

Nella versione con effetti la stessa regola vale solo quando nessuno dei due ha più effetti in mano. Con effetti ancora disponibili il finale non è una tabella (§ 4.2).

**Perché questa e non altre.** È l'unica soluzione misurata che toglie la parte del giro che un giocatore esperto vive come meccanica, senza cambiare né il valore del gioco né l'equilibrio né la scala di abilità. Non aggiunge regole al cuore del gioco: anticipa un esito già certo. Non si appoggia su risorse, quindi non crea conteggi.

**Come usarla per non danneggiare i principianti.** Per chi impara il finale è utile (è lì che sbaglia).
- In app: automatica in Tre Lune online e contro Difficile e Maestro; facoltativa contro Facile e Medio, oppure mostrata come suggerimento («questo giro è deciso: chiudilo tu»).
- Al tavolo: facoltativa, con la tabella § 4.2 sulla carta di riferimento.

**Effetti negativi.**
- Un giocatore che non conosce la regola può sentirsi «derubato» di un finale che avrebbe potuto vincere per errore dell'altro.
- La regola insegna in fretta il finale, quindi sposta prima il momento in cui il gioco smette di sorprendere.

**Verifiche ancora necessarie.** Playtest: se le persone accettano un giro assegnato da una regola, e se la tabella si capisce. I calcoli sono già fatti.

### 6.2 Che cosa non risolve, e cosa fare

L'Annuncio cura il ritmo, non la profondità. Il secondo difetto resta: il giro si decide nell'apertura, dove chi calcola poco gioca quasi a caso. Ci sono due strade coerenti con i dati.

- **Restare con il gioco puro** (più elegante e accessibile): giocarlo a 5–6 teste, perché a 4 si esaurisce con 6–9 mezzi turni di calcolo. Aggiungere l'Annuncio e una partenza non fissa (rapporto 02, A2) per non avere sempre la stessa apertura da imparare. *Da verificare:* se l'apertura a 6 teste è percepita come scelta o come caso [IPOTESI].
- **Tenere gli effetti, ma rinnovati a ogni giro**: è l'unica variante misurata in cui i giocatori forti sbagliano ancora nel finale. Toglie il sacrificio del primo giro e il conteggio tra i giri. *Costi:* regole lunghe e partite più lunghe. *Da verificare:* con il solutore a 5–6 teste e con playtest.

In entrambe le strade restano indispensabili la correzione del timer (il passo vince sempre, ancora di più senza effetti) e la partenza non fissa: senza di esse nessuna variante ha un esito teorico che non dipenda dalla moneta.

---

## 7. Limiti

- Nessun playtest con persone: le categorie «principiante» ed «esperto» sono rappresentate da programmi (Tactical, AB3, AB5, Minimax), che non sbagliano come le persone.
- La sola testimonianza d'esperienza è quella dell'autore nei documenti del progetto.
- Le misure sul finale usano Scintilla. In Tre Lune senza effetti un giro vale quanto una Scintilla, quindi i numeri si applicano giro per giro.
- L'Annuncio è stato provato senza effetti; con gli effetti è stato solo ragionato (vale quando nessuno ha effetti in mano).
- La variante con effetti rinnovati è stata simulata solo a 4 teste (Tre Lune).
- «Più teste, più forza» e il Sonno singolo sono stati provati in una sola forma ciascuno; altre formulazioni potrebbero comportarsi diversamente.
