## 18. Proposte di miglioramento

Le proposte sono ordinate per priorità dentro ogni classe. **Nessuna proposta tocca il nucleo rotazionale** (gruppi che girano insieme,
stop al primo allineamento, base ancorata al Fuoco), che è l'elemento identitario e funziona (§ 13).

### A. Correzioni necessarie

**A1. Rifiutare il «passo» nel server.**
- *Problema*: B1 (§ 4.4). Un client modificato può passare il turno quando vuole.
- *Regola interessata*: nessuna. È un bug, perché il passo non è una mossa del regolamento.
- *Modifica*: in `MatchCore.move` rifiutare `steps < −1`. In alternativa, in `applySleepMoveCore` accettare `PASS_STEPS` solo se la partita
  ha l'orologio per turno, che oggi non esiste.
- *Motivazione*: in un gioco deciso dalla parità, un passo gratuito ribalta qualunque posizione.
- *Beneficio atteso*: partite classificate inattaccabili.
- *Effetti collaterali*: nessuno sul gioco legale.
- *Esperimenti necessari*: un test che riproduca `validation/passExploit.ts` e ora fallisca.

**A2. Scrivere nel regolamento le regole che decidono le partite.**
- *Problema*: R1–R6 (§ 4.3).
- *Regola interessata*: Sonno (muro anche per il gruppo sotto; rottura degli allineamenti), Rabbia (divieto anche per le teste non allineate),
  divieto di Magia subito dopo una Magia, salto del turno, mosse d'attesa in apertura.
- *Modifica*: aggiungere a «Come si gioca» una riga per ciascuna regola, con una scena di «Impara» per il muro e una per l'attesa in
  apertura.
- *Motivazione*: oggi un giocatore che legge le regole non può sapere che cosa farà il motore in situazioni frequenti. La Magia dopo Magia,
  per esempio, è vietata in ogni partita in cui si usano le Magie.
- *Beneficio atteso*: le sconfitte non sembrano più arbitrarie; la percezione di controllo dovrebbe migliorare (D, da misurare).
- *Effetti collaterali*: regolamento più lungo. È un costo reale, ed è il motivo della proposta B2.
- *Esperimenti necessari*: test di comprensione (5 situazioni, «che cosa succede se…») prima e dopo.

**A3. Raccogliere dati umani prima di cambiare ancora le regole.**
- *Problema*: tutte le conclusioni sull'esperienza sono ipotesi (§ 11.4). Le regole sono cambiate quasi ogni giorno per una settimana senza
  una sola misura su persone.
- *Modifica*: il protocollo del § 11.4, con le partite giudicate dal solutore (`engine/judge.cpp`).
- *Beneficio atteso*: sapere se i problemi teorici (§ 14) si vedono al tavolo, e a che livello di abilità.
- *Esperimenti necessari*: sono essi stessi l'esperimento.

### B. Miglioramenti consigliati

**B1. Rendere il vantaggio di chi inizia una scelta dei giocatori (torta), non un sorteggio.**
- *Problema*: vince chi inizia (A), e il vantaggio pratico cresce con l'abilità (C, § 9).
- *Premessa importante*: in un gioco senza caso e senza patte **l'equilibrio teorico è impossibile**. Ogni posizione è vinta da uno dei due,
  e qualunque compensazione discreta sposta solo la vittoria da una parte all'altra. Lo conferma il komi: +1 Magia al secondo ribalta il
  risultato a ogni altezza (A, § 8.2). Anche un'**asta in Magie** («quante Magie cedi per iniziare?») con gioco perfetto non serve:
  cedere anche una sola Magia fa perdere chi inizia (A, `results/komi_exact.txt`), quindi entrambi offrono zero e decide di nuovo la sorte.
  L'obiettivo realistico è l'**equilibrio pratico**: il vantaggio deve andare a chi gioca meglio, non a chi vince il sorteggio.
- *Regola interessata*: chi inizia la prima Luna (oggi: sorte).
- *Modifica*: **regola della torta** (*pie rule*, come in Hex). Il primo gioca la prima mossa d'apertura; il secondo sceglie se tenere il
  proprio posto o prendere quello dell'avversario.
- *Motivazione*: con la torta il primo deve scegliere una prima mossa di valore **dubbio** per l'avversario. A 4 teste c'è una sola prima
  mossa vincente su 20, quindi le altre 19 sono perse per chi le gioca: il secondo vince solo se sa riconoscerle. Il sorteggio diventa una
  prova di conoscenza.
- *Beneficio atteso*: tra giocatori umani di pari livello, risultati vicini al 50% (D).
- *Effetti collaterali*: con gioco perfetto la torta fa vincere il secondo (A, per costruzione: sceglie sempre il lato vincente). Aggiunge
  teoria d'apertura, perché si studiano le prime mosse «più difficili da giudicare».
- *Esperimenti necessari*: con il solutore, misurare per ogni prima mossa quanto è difficile da giudicare (es. errori di `ab6` ed `eps`
  nel valutarla); poi tornei tra agenti con la torta; poi persone.

**B2. Ridurre le eccezioni delle Magie senza toglierle.**
- *Problema*: le Magie portano sei o sette eccezioni (§ 4.2–4.3) e da sole decidono la Luna (§ 8.2). Il restricted play mostra che nessuna
  delle due Magie è marginale (§ 12).
- *Regola interessata*: dettagli del Sonno e della Rabbia.
- *Modifica*: semplificare i casi limite che il giocatore non può prevedere. **Due semplificazioni sono già verificate** (A,
  `results/rules_ablation_wake_rage.txt`, `results/lap_tables_ablation_wake_rage.txt`): togliere la **vittoria al risveglio** (chi completa
  il totem vince sempre) e togliere la **sconfitta per blocco da Rabbia** (chi resta bloccato salta il turno). Con una sola delle due
  modifiche, o con entrambe, il vincitore teorico non cambia a nessuna altezza e in nessuna modalità, e le tabelle delle Lune in funzione delle
  Magie restano identiche. Sono due regole che il giocatore deve imparare e che, con gioco perfetto, non decidono nulla. Altre candidate,
  da verificare allo stesso modo: Rabbia vietata solo se l'animale *stesso* si allineerebbe; Sonno che blocca senza liberare il gruppo
  sotto.
- *Motivazione*: le regole che il giocatore non vede arrivare producono sconfitte non comprese.
- *Effetti collaterali*: ogni modifica cambia il valore del gioco, che va ricalcolato (pochi secondi con gli strumenti di
  `game-analysis/technical/`).
- *Esperimenti necessari*: per ogni semplificazione, solutore esatto (chi vince, tabelle delle Lune) e restricted play esatto.

**B3. Rendere la forza dei bot indipendente dal dispositivo e distanziare i livelli.**
- *Problema*: B2 (§ 4.4) e K8: da 5 teste il Maestro vale quasi quanto il Difficile, e i livelli alti sbagliano soprattutto in apertura (§ 8.5).
- *Modifica*: limitare la ricerca per nodi esplorati, non per millisecondi. Oppure, visto che il gioco è risolto, generare i livelli dalla
  soluzione esatta con una probabilità d'errore controllata: è l'agente `eps` di questo studio, con Elo misurato (§ 8.4).
- *Beneficio atteso*: livelli tarati, riproducibili e distanziati in modo misurabile (per esempio 20, 10, 5 e 1 errore decisivo ogni 100 mosse);
  un livello «Maestro» davvero imbattibile a 4 e 5 teste (tabella di 44 MB a 5 teste,
  calcolata in 4 secondi).

### C. Modifiche sperimentali

**C1. Posizione iniziale variabile con scelta del posto.** Si sorteggia un totem di partenza dopo l'apertura e il secondo giocatore sceglie
se muovere per primo. Il calcolo esatto dice che chi muove vince l'83–86% dei totem di fine apertura (A, § 12), quindi la scelta del posto
equilibra la singola posizione e il sorteggio aggiunge varietà. *Rischio*: perde l'apertura, che oggi è la parte più «leggibile» della lotta di
parità. *Esperimento*: solutore su tutti i totem, poi tornei.

**C2. Magie guadagnate, non solo spese.** Una Magia in più a chi chiude un collegamento difficile, o a chi perde una Luna, sul modello di
Pylos. Oggi le Magie si possono solo risparmiare. *Rischio*: cambia l'identità delle Magie. *Esperimento*: solutore e restricted play.

**C3. Altezza scelta per la partita classificata.** Il valore cambia con l'altezza (la Scintilla a 5 teste è vinta dal secondo). Una
classifica che mescola altezze mescola giochi diversi: va tenuta separata per altezza o fissata a un'altezza sola.

### D. Modifiche sconsigliate

- **D1. Togliere le Magie.** Senza Magie la Luna la vince sempre chi la inizia (A, tabelle con 0 Magie), e con «chi perde inizia» la Tre Lune
  diventa una sequenza prevedibile. Si perde lo strato di pianificazione tra le Lune, l'unico che oggi decide la partita.
- **D2. Cambiare il numero di Magie per equilibrare il gioco.** Con 0, 1, 2, 3, 4 o 5 Magie a testa la Tre Lune resta vinta da chi inizia (A),
  con la sola eccezione di 5 Magie a 5 teste. Il numero di Magie non è una leva di equilibrio.
- **D3. Far iniziare la Luna a chi l'ha vinta.** Non cambia il valore teorico (A) e, plausibilmente (D), aggrava il vantaggio di chi è avanti.
- **D4. Uniformare il gioco ai concorrenti** (per esempio, aggiungere piazzamento o cattura). Il nucleo rotazionale è ciò che il gioco ha di
  originale (§ 15).
