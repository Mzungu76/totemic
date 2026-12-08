## 7.6 Simulazioni: panoramica
Tutte le partite sono state giocate dal motore indipendente con semi fissi (`technical/engine/run_sims.sh`, `run_oracle.sh`); ogni partita
è archiviata mossa per mossa in `simulations/games/`. Totale: {{N_PARTITE}} partite simulate (prima della rimozione delle partite
gemelle del self-play), più le 150 partite dei bot del repository (§7.11). I tempi sono misurati con 3–4 processi in parallelo sulla stessa
macchina (4 core) e vanno letti come ordini di grandezza.

**Costo degli agenti** (tempo e nodi per mossa, da tutte le partite):

{{tab_costo}}

## 7.7 Scala tra agenti e rating
Ogni coppia gioca 200 partite appaiate (100 semi × 2 ruoli). Punteggio = vittorie / partite (non ci sono patte).

{{tab_ladder}}

**Rating di Bradley–Terry** (scala Elo, Casuale = 0; intervalli bootstrap al 95%, 200 repliche). Con risultati del 100% o dello 0% il
modello non ha un massimo finito: una leggera penalità sui parametri lo stabilizza, quindi le distanze dagli estremi (Casuale, Perfetto)
sono **limiti inferiori** più che stime. A 6 teste gli intervalli sono molto larghi e asimmetrici perché il Casuale, che fa da zero
della scala, vince 1 sola partita su 400 contro Greedy e MCTS 1000: l'incertezza sul punto zero si trascina su tutti. Le **distanze**
tra agenti vicini (per esempio AB6–AB8) sono molto più precise dei valori assoluti.

{{tab_bt}}

> **In parole semplici.** Tra il giocatore casuale e quello perfetto c'è una scala lunga e regolare di livelli intermedi, e ogni gradino
> batte nettamente quello sotto. È il segno di un gioco in cui l'abilità conta.

## 7.8 Profondità di calcolo
Partite tra alpha-beta a profondità $d$ e $d-1$ (200 partite per confronto):

{{tab_depth}}

![Quanto rende un mezzo turno di calcolo in più](figures/profondita.png)

## 7.9 Errori decisivi (4 teste, giudice esatto)
Una mossa è un errore decisivo se trasforma una posizione vinta in una persa. Calcolato su tutte le partite a 4 teste.

{{tab_errori}}

## 7.10 Scelte lungo le partite e complessità dell'albero (4 teste)
200 partite Tre Lune per agente, ogni posizione valutata dall'oracolo (`technical/engine/lines.cpp`).

{{tab_scelte}}

![Mosse legali e mosse vincenti nelle partite perfette](figures/scelte_perfetto.png)

Complessità dell'albero di gioco (stima di Allis: $\log_{10}$ del prodotto delle mosse legali lungo ogni Luna):

{{tab_albero}}

## 7.11 Bot del repository (codice dell'app, 4 teste, Tre Lune)
I quattro livelli dei bot dell'app (`voloBotMove`) giocano tra loro con i loro tempi di riflessione reali; ogni mossa è giudicata
dall'oracolo esatto. Avvertenza: i bot pensano **a tempo**, quindi la loro forza dipende dalla macchina e dal carico (qui 4 core condivisi
con le altre simulazioni): i numeri non sono riproducibili bit per bit.

{{tab_repobots}}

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

{{tab_selfplay}}

![Vittorie di chi inizia, per agente e altezza](figures/vantaggio_prima_mossa.png)

**Scintilla** (una Luna):

{{tab_scintilla}}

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

{{tab_aperture}}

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

{{tab_restricted}}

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
