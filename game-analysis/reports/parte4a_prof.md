## 10. Profondità strategica

### 10.1 Profondità di ricerca e forza

Un agente alpha-beta a profondità *d* gioca 400 Tre Lune contro lo stesso agente a profondità *d* − 1, con ruoli alternati
(`simulations/depth_summary.csv`). Ogni mossa è giudicata dall'oracolo esatto.

![Profondità di ricerca e forza](figures/fig_profondita.png)

{{DEPTH_TABLE}}

*A 6 teste il confronto AB(8)–AB(7) è stato fermato a 214 partite (circa 6 secondi per partita): l'intervallo è più largo ma basta
a distinguere il risultato dal 50%.*

**Lettura (C).**
- **Fino a 4–5 mezzi turni** ogni mezzo turno di calcolo in più vince quasi sempre (73–100%). In questa fascia il gioco è **tattico**:
  vedere una Luna chiudersi uno o due turni prima decide.
- **Oltre i 5–6 mezzi turni** il guadagno crolla verso il 50% e gli **errori decisivi smettono di calare**: già da profondità 3–4
  restano circa 13–15 ogni 100 mosse a 4 teste e 19–21 a 6 teste, fino a profondità 8. Il guadagno oscilla anche con la parità della
  profondità (a 6 teste AB(7) perde contro AB(6), AB(8) batte AB(7)), un effetto d'orizzonte tipico dei giochi in cui conta chi muove per
  ultimo. Calcolare più lontano con una valutazione che conta solo Lune e Magie non serve più. Ciò che decide le
  partite tra questi agenti sta **oltre l'orizzonte** di 8 mezzi turni, o non si vede contando Lune e Magie.
- Il giocatore perfetto fa 0 errori. Tra `ab6` e `perf` restano **centinaia di punti Elo** (§ 8.4), e il plateau degli errori fino a `ab8` indica che il calcolo a breve non li colma.

È il segnale tipico dei giochi combinatori di parità. La qualità dipende dalla **comprensione della struttura** (chi dovrà chiudere,
quante Magie servono) più che dal calcolo, come la regola delle catene in Dots and Boxes. Non va però confusa la profondità di ricerca con la
qualità strategica (come chiede l'incarico): il plateau dice che la *valutazione* degli agenti è povera, non che il gioco sia profondo in
assoluto. La prova che il gioco è profondo per un essere umano richiede persone.

### 10.2 Tattica immediata e conseguenze a lungo termine

| Misura | Valore | Classe | Che cosa dice |
|---|---|---|---|
| Quota di posizioni critiche (esiste una mossa che perde) nelle partite tra agenti forti | 41–50% | A sulle posizioni, C sul campione | quasi una mossa su due conta |
| Posizioni con una sola mossa vincente | 19–37% | idem | spesso esiste *una* risposta |
| Errori decisivi commessi in apertura (quota sul totale) | 24–56% secondo l'agente | C | l'apertura, dove nessuno può vincere subito, concentra fino a metà degli errori |
| Prime Lune vinte da chi chiude l'apertura, giocatori perfetti | 0% (4 teste), 50% (5), 32% (6) | C | a 4 teste chiudere l'apertura perde sempre; con più teste le Magie riaprono la Luna |
| Rimonte (persa la Luna 1, vinta la partita), agenti forti | 15–44% | C | la partita non si decide nella prima Luna, tranne che con gioco perfetto |
| Magie spese nella Luna 1 con gioco perfetto | 0,55–0,72 in tutto (i due giocatori ne hanno 6) | C | la risorsa vale più come minaccia futura che come colpo immediato |

### 10.3 Classificazione del gioco

Con le evidenze raccolte, MAKOKA è prevalentemente:
- **combinatorio** (A): valore determinato dalla parità e dal conteggio delle risorse; le regole di vittoria della Luna si riducono a una tabella
  di Magie (§ 8.2);
- **di pianificazione a medio termine** (C): la decisione che conta (chi chiude l'apertura, quando spendere una Magia) precede di molti mezzi
  turni il suo effetto, oltre l'orizzonte di una ricerca a 8 mezzi turni;
- **tattico** solo ai livelli bassi (C): fino a 4–5 mezzi turni, vedere la chiusura di una Luna basta a battere chi non la vede;
- **strategico nel senso classico** (piani alternativi equivalenti tra cui scegliere): **no** con gioco perfetto (A: la linea vincente è quasi
  unica, § 11). Per i giocatori umani non è misurato.

**Numero di decisioni strategicamente rilevanti** (C, partite `perf` contro `perf`): in media {{CRIT_PER_GAME}} posizioni critiche per
partita, di cui {{UNIQUE_PER_GAME}} con una sola mossa vincente.
