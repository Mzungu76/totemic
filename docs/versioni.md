# Versioni del gioco: Classica e Advanced

## La versione Classica è congelata
**Makoka Classico** (home → «Gioca») è bello perché è **immediato**: una sola azione (girare un gruppo di teste), regole spiegabili in un minuto,
nessun potere, nessuna mossa speciale. Si mantiene **esattamente così com'è**.

- Non si cambiano le regole del gioco Classico: né le mosse, né i limiti di rotazione, né la regola della prima mossa di un solo scatto, né la torta.
- Sono permessi solo: correzioni di errori, miglioramenti di interfaccia e di accessibilità, bilanciamento *dei totem di partenza* (già fatto: partenze equilibrate),
  punteggi e classifica, bot e contenuti. Nessuna di queste cose può aggiungere una nuova azione di gioco.
- Ogni proposta che aggiunge azioni, poteri o varianti va nella versione **Advanced**.

## La versione Advanced è separata
La ricerca di profondità (poteri delle teste, spostamenti verticali, ecc.) vive in una modalità **a parte**: motore, regole, schermata di scelta e documentazione
sono distinti da quelli del Classico, e il Classico non ne dipende. I materiali di ricerca sono in `docs/modalita-sciamano.md` (poteri una tantum) e
`docs/modalita-advanced.md` (spostamenti verticali, in corso); gli strumenti di misura in `scripts/lab/`.

Principio per ogni regola Advanced: deve **aggiungere scelte vere** (esiti cambiati, più strade) senza rompere la finitezza della partita (niente cicli infiniti),
la verificabilità con il solutore e l'equilibrio tra i due giocatori.

## Variante «Sonno» (in prova sul campo)
Opzionale alla creazione della partita («Variante: Classica / Sonno», spenta di default): non tocca il Classico (stesso motore, stessa interfaccia, stessi punti) e vive in codice separato (`src/domain/interlock/sleep.ts`).
**Una volta a testa** (e **ogni animale si addormenta una sola volta per partita**, da chiunque), al posto di girare, si addormenta un animale a scelta, anche allineato (si tocca la sua testa e nel **cerchio degli spiriti** compare la pietra «Zz»; si conferma toccandola di nuovo o tenendo premuto sulla testa). Il dormiente è **come se non esistesse** per la mossa dell'avversario: non ruota, non conta; le teste si allineano con quella sotto di loro e la testa appena sopra il dormiente non ha nulla sotto (nemmeno il Fuoco): ruota liberamente, ma non fa un giro intero (massimo 5 scatti). Al risveglio i legami si ricalcolano (un legame con lui può essersi rotto). Finché uno dorme nessuno può addormentarne un altro; il totem è finito quando **tutte** le teste sono allineate (anche se una dorme: se non lo è, nessuno può finire); chi non ha mosse **salta il turno** (l'animale che dorme si sveglia e muove ancora chi ha appena mosso); mai alla prima mossa.
Disponibile contro i bot (Maestro con solutore esatto; Medio e Difficile lo usano quando serve) e con due persone sullo stesso telefono; **non online** per ora. Le partite con il Sonno **non assegnano punti** né toccano la bravura finché è in prova. Immagini: animale con gli occhi chiusi (tutti e sei) e colori un po' spenti, più «Zz»; procedura in `docs/prompt-occhi-chiusi.md`.
Misure e motivazioni: `docs/modalita-advanced.md` (sezione Sonno), `scripts/lab/sleepLab.ts`, `scripts/lab/sleep2Lab.ts`.
