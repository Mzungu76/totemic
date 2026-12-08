# Confronto con i giochi esistenti (valutazione del 08/12/2026)

Le caratteristiche dei giochi sono riportate solo se verificate nelle fonti elencate in `sources/fonti.md`; dove una fonte è debole o
discordante lo si dice. Le durate dei giochi commerciali non sono state verificate su fonti primarie e quindi **non** sono riportate.
Le valutazioni comparative sono qualitative (classe E) tranne dove indicato.

## Criteri di scelta

MAKOKA combina cinque elementi: (1) **rotazione** come mossa; (2) **pezzi impilati** in una colonna il cui **ordine** si può cambiare (il
Volo); (3) una lotta di **parità/controllo** ("chi chiude l'apertura perde"); (4) **poteri a uso limitato** che piegano le regole (le Magie);
(5) un formato **al meglio di tre** con risorse che passano da un round all'altro. Nessun gioco trovato ha tutti e cinque; i comparabili
sono scelti perché condividono almeno uno degli elementi con un'esecuzione matura.

| # | Gioco | Autore | Anno | Giocatori | Elemento condiviso |
|---|---|---|---|---|---|
| 1 | Nim | tradizionale (teoria: C. L. Bouton) | teoria 1901–02 | 2 | gioco imparziale "chi fa l'ultima mossa vince"; scatti come mucchi |
| 2 | Dots and Boxes | É. Lucas (teoria: E. Berlekamp) | fine '800 | 2 | lotta per il **controllo**: chi è costretto ad aprire la prima catena lunga di solito perde |
| 3 | Pentago | Tomas Flodén (Mindtwister) | anni 2000 (data non verificata) | 2 | **rotazione** come parte del turno; risolto: vince il primo giocatore (Irving 2014) |
| 4 | Khet | L. Hooper, M. Larson, D. Segura | 2005 | 2 | la mossa può essere una **rotazione di 90°** di un pezzo invece di uno spostamento |
| 5 | Tiki Topple | Keith Meyers (Gamewright) | 2008 | 2–4 | **riordino di una pila** di teste: "Tiki Topple" porta una testa in fondo e le altre salgono |
| 6 | Quixo | Thierry Chapeau (Gigamic) | 1995 | 2 (4) | spostare un pezzo **fa scorrere gli altri** della fila |
| 7 | Santorini | Gordon Hamilton (Roxley, poteri degli dei) | 2004 / 2016 | 2–4 | **poteri** che rompono una regola, asimmetrici |
| 8 | Onitama | Shimpei Sato (Arcane Wonders) | 2014 | 2 | duello astratto breve, **varietà di partenza** (5 carte su 16 per partita) |
| 9 | ToTem | Patrick Laterrot (1-2-3-Games) | 2007 | 2–4 | statue di **cubi impilati ruotabili** singolarmente (dettagli verificati solo in parte) |

## Schede

**Nim.** Mucchi di oggetti, si toglie da un mucchio; teoria completa di Bouton (somma XOR). *Somiglianza*: il commento del motore
(`src/domain/rules/kernel.ts`) descrive esplicitamente la variante "blocchi appoggiati" come Nim; nel gioco attuale una rotazione cambia due
collegamenti insieme e la formula non vale più. *Differenza*: Nim è risolto da una formula; MAKOKA richiede calcolo (soluzione esatta solo
al computer, vedi rapporto §6).

**Dots and Boxes.** Si tracciano lati, chi chiude un quadrato rigioca; fra esperti la partita diventa una lotta per il controllo della
parità delle catene lunghe ("chi apre la prima catena lunga di solito perde"). *Somiglianza*: è il parente strutturale più vicino della
fase di apertura di MAKOKA — misurato: chi chiude l'apertura perde l'86–87% dei totem a 4 teste (rapporto §7.4). *Differenza*: in Dots and
Boxes esiste una regola pratica insegnabile (la regola delle catene); in MAKOKA non ne è stata trovata una (classe D: non cercata
sistematicamente).

**Pentago.** Si posa una biglia e si ruota di 90° uno dei quattro quadranti; cinque in fila vince. Risolto da Irving (2014): vince il primo
giocatore. *Somiglianza*: rotazione come meccanica centrale; vantaggio del primo giocatore dimostrato e accettato dal mercato.
*Differenza*: in Pentago la rotazione serve un obiettivo spaziale (allineare cinque), in MAKOKA la rotazione **è** l'obiettivo.

**Khet.** A ogni turno si muove un pezzo di una casella **oppure** lo si ruota di 90°, poi si spara il laser. *Somiglianza*: rotazione come
azione alternativa allo spostamento, come in MAKOKA Volo e rotazione sono alternative. *Differenza*: informazione spaziale su griglia,
cattura; nessuna lotta di parità.

**Tiki Topple.** Una fila di tiki; carte "Tiki Up n" li fanno salire di n posti, "Tiki Topple" porta un tiki in fondo e gli altri salgono,
"Tiki Toast" ne elimina uno; obiettivi segreti. *Somiglianza*: è il precedente più diretto del **Volo** (una testa scende in fondo, le
altre salgono di un posto). *Differenza*: carte, obiettivi segreti, caso; recensioni lo descrivono come molto legato alla fortuna. MAKOKA
ha informazione perfetta e nessun caso.

**Quixo.** Si prende un cubo dal bordo e lo si reinserisce spingendo la fila; vince chi allinea cinque simboli. *Somiglianza*: spostare un
pezzo fa scorrere gli altri (come il Volo). *Differenza*: obiettivo di allineamento spaziale su griglia.

**Santorini.** Gioco astratto di costruzione; l'edizione Roxley (2016) aggiunge carte "divinità" che danno a ciascuno un modo di
infrangere una regola. *Somiglianza*: le Magie di MAKOKA sono poteri che piegano le regole per un turno. *Differenza*: in Santorini i
poteri sono permanenti e asimmetrici, scelti prima della partita; in MAKOKA sono simmetrici, a consumo e contati — e i calcoli esatti
mostrano che il loro **numero** decide la Luna (rapporto §7.2).

**Onitama.** Duello 5×5, 5 carte movimento estratte da 16 a ogni partita; la carta usata passa all'avversario. *Somiglianza*: duello
astratto breve per due, pensato per partite rapide e rigiocate. *Differenza*: varietà della posizione di partenza garantita dal mazzo;
MAKOKA parte sempre dallo stesso totem (tutte le teste sul Fuoco).

**ToTem (2007).** Statue di quattro cubi impilati, ciascuno ruotabile, con una testa scolpita; corsa verso il lato opposto della griglia.
*Somiglianza*: la più vicina sul piano dei componenti (pezzi impilati che ruotano). *Differenza*: per quanto verificato, è un gioco di
movimento su griglia e non un gioco di allineamento della colonna. Fonte debole (una scheda di catalogo e un estratto BGG non
consultato direttamente): da verificare prima di affermazioni pubbliche.

## Tabella di confronto qualitativo

Legenda: ↑ MAKOKA fa meglio, ≈ alla pari, ↓ i comparabili fanno meglio, ? non verificabile senza dati umani. Classe E salvo dove indicato.

| Dimensione | MAKOKA (08/12/2026) | Comparabili migliori su questa dimensione | Giudizio |
|---|---|---|---|
| Originalità | Combinazione rotazione-che-si-ferma-al-primo-allineamento + gruppi che si fondono + pila riordinabile non trovata altrove (ricerca §15) | Tiki Topple (riordino), Pentago/Khet (rotazione), Dots and Boxes (parità) | ↑ combinazione; ≈ singole meccaniche |
| Semplicità delle regole | Regolamento di 6 capitoli + riepilogo; 4 tipi di azione e ~10 eccezioni (Sonno, Rabbia, Volo, apertura) | Nim, Pentago, Quixo: 2–3 regole | ↓ |
| Profondità strategica | Scala di abilità ampia e regolare (rapporto §9–10, classe C) | Pentago, Santorini | ≈ (da misurare con persone) |
| Varietà strategica | Partenza fissa; a gioco perfetto 1–3 prime mosse vincenti su 20–25 (classe A) | Onitama (carte), Santorini (dei) | ↓ |
| Equilibrio competitivo | Vince chi inizia con gioco perfetto a 4 e 5 teste (classe A); bilanciato in pratica dal sorteggio e dall'alternanza | Pentago (stesso difetto teorico, accettato) | ≈ Pentago, ↓ giochi con compensazione |
| Durata | Online 3–5 minuti a testa più incremento; partite simulate di 60–110 mezzi turni | Onitama, Pentago (brevi) | ? |
| Accessibilità | Tutorial animato, partita guidata, bot a 4 livelli, regolamento illustrato | — | ↑ sul digitale (verificato nel codice) |
| Rigiocabilità | Stessa partenza; variabilità dalle scelte in apertura | Onitama, Santorini | ↓ (classe D) |
| Interazione | Diretta: ogni mossa cambia ciò che l'avversario può fare; Magie e Volo colpiscono l'altro | Dots and Boxes | ≈ |
| Pianificazione | Lune con Magie condivise: risparmiare conviene (classe A, V2) | Santorini | ↑ rispetto ai duelli a round indipendenti |
| Complessità decisionale | 10–12 mosse legali in media, 1–3 davvero vincenti (classe A/B) | Pentago (molte più mosse) | ≈ |

## Posizionamento

- **Pubblico potenziale**: giocatori di astratti brevi per due (stesso pubblico di Onitama, Pentago, Quixo) e giocatori digitali "da
  telefono" con partite rapide online. Non famiglie: il regolamento ha troppe eccezioni per un gioco da 5 minuti.
- **Elementi riconoscibili**: il totem che si allinea al Fuoco (immagine forte e immediata), il Volo degli uccelli (tematico e
  leggibile), la tensione "non voglio essere io a chiudere l'apertura".
- **Previsioni commerciali**: non formulate (nessun dato di mercato né di gradimento).
