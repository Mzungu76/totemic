## 20. Giudizio indipendente

Parere di un valutatore che non conosce l'autore e giudica il prototipo dalle evidenze. Classe E, salvo dove richiamate le evidenze A–C.

**1. Il gioco è valido?** Sì, come gioco: ha regole complete, termina sempre, non ha patte, distingue nettamente chi gioca bene da chi gioca
male (oltre 1.500 punti Elo tra casuale e perfetto) e le decisioni contano (metà delle posizioni ha una mossa che perde). Non ancora come
**gioco competitivo**: con gioco perfetto vince chi inizia, e il vantaggio cresce con l'abilità.

**2. Ha una propria identità?** Sì. Il totem rotante, i gruppi che si fondono e si fermano al primo allineamento, la base ancorata al Fuoco
sono riconoscibili e non hanno equivalenti trovati. L'identità sta nel nucleo, non nelle Magie: le Magie, come sistema, sono un tipo di
potere consumabile già visto.

**3. È originale o derivativo?** Originale nel nucleo, per quanto verificabile (B). Derivativo negli strati aggiunti: manche al meglio di
tre, poteri a uso singolo, riserva che decide il finale. La **combinazione** di una lotta di parità alla Dots and Boxes con un movimento
rotazionale è la parte nuova.

**4. Le meccaniche funzionano bene insieme?** In parte. Nucleo e apertura funzionano bene insieme: l'apertura costruisce la parità che il
gioco poi fa pagare. Le Magie invece **sovrastano** il nucleo: con gioco perfetto la Luna la decide il conteggio delle Magie (A), e due delle
regole che le accompagnano non cambiano nulla e si possono togliere (A). Ci sono più regole di quante il sistema ne usi.

**5. Le decisioni sono interessanti?** Per gli agenti sì: il 41–50% delle posizioni è critico e spesso la mossa giusta è una sola.
Per una persona è probabile ma non misurato (D). Un rischio: molte decisioni sono «trova l'unica mossa di parità», cioè un problema
più vicino a un enigma che a una scelta tra piani diversi.

**6. La profondità strategica è adeguata?** Per un astratto breve, sì: la forza cresce fino a 5 mezzi turni di calcolo e poi il calcolo non
basta più (C). Questo è il segno di una struttura che va capita, non solo calcolata. La profondità è però **stretta**: con gioco perfetto la
linea vincente è quasi unica.

**7. L'equilibrio è soddisfacente?** No, per l'uso classificato. Vince chi inizia a ogni altezza (A); un agente quasi perfetto (`eps0.05`), contro se stesso, vince il
56–63% delle partite che inizia (C); un komi fisso è impossibile (A). Per il gioco occasionale tra principianti il problema è nascosto dagli errori (C), ma la
classifica online premia proprio chi smette di sbagliare.

**8. È competitivo rispetto ai giochi similari?** Nel nucleo sì: per originalità e per tensione della parità sta alla pari con gli
astratti brevi di riferimento (Quarto, Pentago, Onitama). Sul piano delle regole no: ha più eccezioni di tutti e non ha la loro varietà
iniziale (Onitama, Santorini) né la loro semplicità (Quarto, Pentago). È un prototipo, non un prodotto confrontabile.

**9. Quali difetti l'autore potrebbe non riconoscere?**
- Che il gioco è **risolto**, e in pochi secondi: chiunque può avere un giocatore perfetto, e a 4 teste la prima mossa vincente è una sola.
- Che le Magie decidono la Luna **prima che cominci**: il totem è il terreno dove si esegue un risultato scritto dal conteggio delle Magie.
- Che l'equilibrio apparente dei test con i bot (≈ 50%) è un **effetto degli errori** dei bot, non delle regole: già tra due bot
  Difficili chi inizia vince il 57–61% delle partite (C, § 8.5).
- Che il bot Maestro, da 5 teste in su, sbaglia quasi quanto il Difficile, soprattutto in apertura (C, § 8.5).
- Che quattro regole decisive non sono scritte per il giocatore (R1–R6).
- Che il server accetta un passo illegale (B1).
- Che le revisioni continue (una variante al giorno per una settimana) sono avvenute **senza un solo dato umano**.

**10. Quali modifiche sono indispensabili?** A1 (passo nel server), A2 (regolamento completo), A3 (dati umani). Prima di una classifica
credibile serve anche B1 (torta).

**11. Conviene continuare lo sviluppo o riprogettare alcune parti?** Continuare sul nucleo, che funziona. Riprogettare lo **strato delle
Magie e dell'equilibrio**: meno regole speciali (B2), un meccanismo che renda il vantaggio di chi inizia una scelta (B1), eventualmente
varietà iniziale (C1). Non servono nuove varianti, ma misure. Gli strumenti per valutare ogni modifica in pochi secondi esistono già (questo
studio).

**12. Qual è il potenziale reale del progetto?** Un buon astratto breve per due giocatori, digitale, con un nucleo riconoscibile e un
**tutor perfetto incorporato**, che pochi concorrenti possono avere. Il potenziale competitivo serio è limitato finché il gioco resta risolto
con una sola apertura vincente. Il potenziale come gioco da tavolo fisico è plausibile (pochi pezzi, regola di base semplice) ma non
verificato.

## 21. Verdetto finale

### PROGETTO DA RIVEDERE

**Motivazione.** Il verdetto non è una media di punti di forza e criticità. Pesa i problemi **strutturali** contro quelli correggibili.

*Che cosa regge.* Il nucleo rotazionale è originale (B), produce una lotta di parità vera (A) e una scala di abilità ampia (C). Il motore è
corretto (A) e il gioco termina sempre (A). Questi meriti basterebbero per «promettente».

*Che cosa non regge, e perché è strutturale.*
1. **L'equilibrio non si può aggiustare con una manopola.** Vince chi inizia con qualsiasi numero di Magie da 0 a 4 (con 5 vince il secondo, ma
   solo a 5 teste), sia che la Luna la inizi chi ha perso sia chi ha vinto, senza Sonno o senza Rabbia (A). Una Magia in più al secondo ribalta il risultato (A). Il problema non è un
   parametro sbagliato: è l'assenza di uno strumento di compensazione nella struttura. La soluzione (torta) è una regola nuova.
2. **Le Magie hanno preso il posto del totem come fattore decisivo.** La Luna, con gioco perfetto, si decide contando le Magie (A), e
   già gli agenti alpha-beta a 4–6 mezzi turni vincono nel 93–100% dei casi la Luna in cui hanno più Magie (C). Lo strato aggiunto domina lo strato originale.
3. **Regole più numerose del necessario.** Due regole di vittoria non cambiano il valore del gioco (A). Quattro comportamenti decisivi non
   sono documentati.
4. **Varietà quasi nulla ad alto livello** (A), con partenza fissa.

Nessuno di questi punti si corregge con una riga di codice, a differenza del bug del passo (critico ma banale). Richiedono di
**riprogettare lo strato delle Magie e dell'equilibrio** e poi di misurare. Per questo il progetto non è «promettente» così com'è. Non è
neppure «debole»: i punti di forza sono reali, dimostrati, e stanno nella parte che non va toccata. Non è «non ancora valutabile»: la parte
matematica e strategica è valutata in modo completo. Manca la parte umana, e questo limite è dichiarato.

**Condizione per passare a «promettente».** Una versione con la torta (o un equivalente), le Magie semplificate e verificate con il solutore,
e un primo playtest con persone e partite giudicate dall'oracolo.

## Il verdetto dell'esperto

{{VERDETTO_ESPERTO}}
