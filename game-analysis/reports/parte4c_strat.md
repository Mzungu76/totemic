## 12. Strategie dominanti, restricted play e ablazione

### 12.1 Restricted play esatto (Jaffe et al. 2012)

Il metodo di Jaffe et al. misura quanto conta una scelta confrontando un giocatore **ristretto** (non può fare una certa cosa) con uno
**libero**. Qui il confronto è **esatto**: il solutore calcola il valore della partita quando un solo giocatore è ristretto e l'altro gioca in
modo perfetto, con il ristretto prima come chi inizia e poi come secondo (`results/restricted_exact*.txt`). Restrizioni provate:

| Codice | Restrizione | Che cosa misura |
|---|---|---|
| r1 | niente Sonno | peso del Sonno |
| r2 | niente Rabbia | peso della Rabbia |
| r3 | niente Magie | peso dell'intero sistema di Magie |
| r4 | rotazioni di un solo scatto (dopo l'apertura) | importanza di scegliere *di quanto* girare |
| r8 | sempre la rotazione massima | idem, all'estremo opposto |
| r16 | apertura senza mosse d'attesa (si muovono solo teste mai mosse) | peso delle mosse d'attesa |
| r32 | niente Magie nella prima Luna | importanza del momento in cui spenderle |
| r64 | niente Magie sulla base | peso di un bersaglio specifico |
| r128 | niente Magie sulla cima | idem |
| r256 | in apertura solo rotazioni di uno scatto | peso della scelta d'apertura |

**Risultato (A): ogni restrizione, da sola, fa perdere la partita a chi la subisce**, sia quando inizia sia quando muove per secondo, a 4, 5 e 6
teste, in Tre Lune e in Scintilla. Non c'è una sola delle dieci restrizioni che il giocatore perfetto possa permettersi.

La tabella mostra, per le posizioni subito dopo l'apertura della **Scintilla** (una Luna, 625 / 3.125 / 15.625 totem), la quota delle
posizioni vinte che restano vinte se chi muove è ristretto (1,00 = la restrizione non costa nulla; 0 = costa tutto):

| Restrizione | 4 teste: Magie 1-1 | 4 teste: Magie 3-3 | 5 teste: Magie 1-1 | 5 teste: Magie 3-3 | 6 teste: Magie 1-1 | 6 teste: Magie 3-3 |
|---|---|---|---|---|---|---|
| niente Sonno | 0,47 | 0,01 | 0,47 | 0,00 | 0,44 | 0,00 |
| niente Rabbia | 0,38 | 0,02 | 0,21 | 0,00 | 0,13 | 0,00 |
| niente Magie | 0,01 | 0,01 | 0,00 | 0,00 | 0,00 | 0,00 |
| rotazioni di 1 scatto | 0,01 | 0,01 | 0,00 | 0,00 | 0,00 | 0,00 |
| sempre rotazione massima | 0,02 | 0,02 | 0,00 | 0,00 | 0,00 | 0,00 |
| niente Magie sulla base | 0,68 | 0,02 | 0,69 | 0,00 | 0,65 | 0,00 |
| niente Magie sulla cima | 0,22 | 0,01 | 0,20 | 0,00 | 0,20 | 0,00 |

Le restrizioni d'apertura (r16, r256) non toccano queste posizioni (1,00), ma fanno perdere la partita **prima**: senza mosse d'attesa, o
senza scegliere quanti scatti girare, chi deve chiudere l'apertura è il giocatore sbagliato.

**Lettura per l'autore.**
- **Nessuna azione è marginale** (A). Sonno, Rabbia, ampiezza della rotazione, mosse d'attesa, bersaglio delle Magie: tolta una qualsiasi,
  si perde. Tra le *azioni* non c'è niente di decorativo: è un buon segno di economia del design.
- **Due regole di vittoria invece sono superflue** (A, § 12.3 e B2). Si può togliere la vittoria al risveglio o la sconfitta per blocco da
  Rabbia, anche entrambe, e né il vincitore né le tabelle delle Lune cambiano.
- **Il peso cresce con le Magie in mano**. Con una Magia a testa rinunciare al Sonno costa metà delle vittorie; con tre ne costa il 99–100%.
  Più Magie ci sono in gioco, più ogni scelta sulle Magie diventa obbligata.
- **L'ampiezza della rotazione è decisiva** (r4, r8 conservano lo 0–2%): il nucleo rotazionale non è un contorno delle Magie, è metà del gioco.

### 12.2 Restricted play statistico (classe C)

Il restricted play esatto dice che cosa perde il giocatore **perfetto**. Per un giocatore reale conta quanto perde un giocatore **forte ma
imperfetto**. Prova: `ab6` con una restrizione contro `ab6` libero, 6 teste, 400 Tre Lune per restrizione con ruoli alternati
(`simulations/restricted_summary.csv`).

{{RESTR_STAT}}

**Lettura (C).**
- **Tre restrizioni fanno perdere sempre anche un giocatore imperfetto**: giocare sempre la rotazione massima, solo rotazioni di 1 scatto,
  nessuna Magia (0 vittorie su 400 in ciascun caso). Il nucleo rotazionale e le Magie sono indispensabili a ogni livello.
- **Rinunciare al Sonno o alla Rabbia costa molto ma non tutto** (37%), come rinunciare alle Magie sulla testa più alta (41%). Tra giocatori
  imperfetti la Magia rimasta compensa in parte quella persa.
- **Quattro restrizioni sono neutre per `ab6`** (47–53%, p ≥ 0,21): l'apertura di soli scatti singoli, l'apertura senza mosse d'attesa,
  nessuna Magia nella Luna 1, nessuna Magia sulla base. Per il giocatore perfetto costano la partita (§ 12.1), per un giocatore forte ma
  imperfetto no: sono **raffinatezze** che contano solo a un livello molto alto. È un segnale di profondità a strati: il gioco ha decisioni
  che diventano rilevanti solo dopo aver imparato le altre. Va però verificato con le persone (D).
- Il dato su «nessuna Magia nella Luna 1» (52%) concorda con il § 9.2: chi gioca bene spende pochissime Magie nella prima Luna.

### 12.3 Strategie dominanti e criticità strategiche

Le categorie richieste, con la classe dell'evidenza:

| Tema | Che cosa risulta | Classe |
|---|---|---|
| **Strategia dominante dimostrata** | Sì, per chi inizia: la strategia del solutore vince sempre (2.000 partite su 2.000 per altezza, e il valore è dimostrato). Il giocatore che muove per secondo non ha una strategia che non perda. | A |
| **Aperture particolarmente efficaci** | A 4 teste `3+4` è l'unica vincente su 20; a 5 teste `0+4`, `1+1`, `4+3`; a 6 teste `0+3`, `4+5`. | A |
| **Sequenze ripetibili** | Con gioco perfetto a 4 teste esistono 2 sole sequenze vincenti delle prime 3 mosse (§ 11). | A/C |
| **Mosse eccessivamente potenti** | Le Magie: una sola Magia di vantaggio vale una Luna (§ 8.2). Nessuna singola mossa (es. «Sonno sulla base») è dominante da sola: il bersaglio migliore dipende dalla posizione (r64 e r128 costano entrambe). | A |
| **Posizioni difficilmente recuperabili** | Chi inizia una Luna con meno Magie l'ha persa in teoria. Chi chiude l'apertura perde l'83–86% dei totem. | A |
| **Cicli** | Impossibili (Teorema 1). | A |
| **Stalli** | Il «salto del turno» c'è ma è raro (153 su 20.000 partite casuali) e non porta a stalli; il passo online (B1) li permetterebbe. | A / C |
| **Meccaniche marginali** | Nessuna *azione* (§ 12.1). Due *regole di vittoria* sì: la **vittoria al risveglio** decide lo 0–2% delle Lune nelle partite e la si può togliere senza cambiare il valore del gioco; anche la **sconfitta per blocco da Rabbia** si può togliere senza cambiarlo, benché chiuda il 14–25% delle Lune del giocatore perfetto, che vincerebbe comunque in altro modo. | A / C |
| **Strategie che rendono inutili altre possibilità** | Il risparmio delle Magie: con gioco perfetto si spendono 0,55–0,72 Magie in tutto nella prima Luna. Le Magie restano soprattutto una **minaccia**, e la Rabbia vince il 14–25% delle Lune bloccando l'avversario. | C |

**Le criticità strategiche nel formato richiesto** (descrizione, posizioni, sequenza, frequenza, effetto, gravità, soluzione):

1. **Vantaggio di chi inizia.** *Posizioni*: la posizione iniziale. *Sequenza*: a 4 teste `3+4` e poi la strategia del solutore
   (`simulations/games/selfplay/n4_t2_perf_vs_perf.txt`, 2.000 partite tutte vinte da chi inizia). *Frequenza*: ogni partita. *Effetto*: 100%
   con gioco perfetto, 56–63% per `eps0.05`. *Gravità*: critica per il gioco classificato. *Soluzione*: B1.
2. **Conteggio delle Magie.** *Posizioni*: l'inizio di ogni Luna (tabelle del § 8.2). *Sequenza*: nella Luna 2 delle partite `ab6`, chi
   ha più Magie vince il 99–100% delle volte. *Frequenza*: ogni Luna con Magie diverse. *Effetto*: la Luna è decisa prima di cominciare (con
   gioco perfetto). *Gravità*: importante. *Soluzione*: B2, C2.
3. **Apertura obbligata.** *Posizioni*: le prime 3–10 mezze mosse. *Sequenza*: § 11.2. *Frequenza*: ogni partita tra esperti. *Effetto*:
   varietà quasi nulla ad alto livello. *Gravità*: importante. *Soluzione*: B1 (torta), C1.
4. **Vittoria al risveglio quasi inutilizzata.** *Frequenza*: 0–2% delle Lune. *Effetto*: costo di regola senza beneficio visibile.
   *Gravità*: secondaria. *Soluzione*: verificato con il solutore (A): toglierla non cambia né il vincitore né le tabelle delle Lune, a
   nessuna altezza. Lo stesso vale per la sconfitta per blocco da Rabbia. Entrambe si possono eliminare (B2).
