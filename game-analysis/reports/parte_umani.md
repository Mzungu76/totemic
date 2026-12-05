### 11.4 Esperienza dei giocatori: non validata

**Non esistono dati di giocatori umani** nel repository: nessun playtest registrato, nessun questionario, nessuna statistica delle partite online
(il server conserva i giocatori, i punteggi Elo, le chiavi dei risultati e lo stato della partita in corso, ma nel repository non c'è un archivio di partite giocate da persone pronto per l'analisi). Le analisi precedenti presenti in
`docs/analisi-indipendente/` parlano di «bot umani», ma sono **agenti simulati** con errori casuali, non persone. In questo rapporto non sono
trattati come dati umani.

Di conseguenza **non è stata validata** nessuna delle dimensioni richieste: comprensibilità delle regole, durata percepita,
coinvolgimento, difficoltà, tensione, soddisfazione, percezione di equilibrio, senso di controllo, varietà percepita, abbandoni. Tutto ciò che
il rapporto dice su questi temi è un'ipotesi (classe D) o un giudizio dell'analista (classe E), ed è segnalato come tale.

Che cosa si può dire senza persone, e con quale classe:
- **Durata** (classe C, partite tra agenti): una Tre Lune dura 40–80 mezzi turni secondo l'altezza e la forza dei giocatori (§ 8.4). La
  durata in minuti dipende dal ritmo umano e non è misurata.
- **Carico cognitivo** (classe A per i numeri, D per l'effetto): in media 8–12 mosse legali per posizione (fino a 20–30). Nelle posizioni
  vinte, il 10–16% ha una sola mossa vincente. Un giocatore deve spesso trovare *quella* mossa tra una decina.
- **Leggibilità delle regole** (classe E): il nucleo (gira un gruppo, si ferma al primo allineamento) si spiega in una frase. Le Magie
  aggiungono almeno sei eccezioni, e quattro comportamenti decisivi non sono scritti nel regolamento per i giocatori (§ 4.3).
- **Percezione di equilibrio** (classe D): il gioco è vinto da chi inizia con gioco perfetto, e chi perde una Luna inizia quella dopo. È
  plausibile che i giocatori percepiscano equilibrio ai livelli bassi e squilibrio ai livelli alti; va misurato.

**Come colmare il vuoto.** Il protocollo minimo raccomandato:
- 12–20 coppie di giocatori nuovi, con regole lette e non spiegate;
- 3 partite Tre Lune a coppia a 4 teste, poi 3 a 5 teste;
- partite registrate mossa per mossa;
- dopo ogni sessione il questionario **GUESS** (Phan et al. 2016) con le sottoscale pertinenti (*Usability/Playability*, *Play
  Engrossment*, *Enjoyment*, *Personal Gratification*, *Social Connectivity*), escludendo *Narratives* e *Audio Aesthetics*. La GUESS è nata per
  i videogiochi, quindi le voci sull'interfaccia vanno lette come voci sull'app;
- il modulo *core* del **GEQ** (IJsselsteijn et al. 2013) per tensione, competenza e sfida. Va usato con cautela: la revisione di Law,
  Brühlmann e Mekler (2018) non ne conferma la struttura fattoriale.

Per un gioco da tavolo astratto di questo tipo servono, oltre ai questionari, **misure di comportamento**: errori decisivi per mossa
giudicati dal solutore (lo strumento `engine/judge.cpp` lo fa già), tempo per mossa, Magie sprecate, abbandoni, richieste di rivincita. Sono
dati più affidabili delle autovalutazioni e il gioco, essendo risolto, permette di raccoglierli gratis.
