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
