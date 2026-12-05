## 8. Risultati delle simulazioni

### 8.1 Il gioco è risolto (classe A)

Lo spazio è abbastanza piccolo per l'**induzione all'indietro completa**, come chiede la sezione 7 dell'incarico. Il solutore
(`engine/solver.hpp`) parte dalla posizione iniziale e calcola il valore esatto (vinta o persa per chi muove) di ogni posizione che serve.

| Modalità | 4 teste | 5 teste | 6 teste |
|---|---|---|---|
| **Tre Lune** (3 Magie, +1 allo spareggio) | **vince chi inizia** | **vince chi inizia** | **vince chi inizia** |
| **Scintilla** (una Luna, 3 Magie) | vince chi inizia | **vince chi muove per secondo** | vince chi inizia |
| Prime mosse vincenti, Tre Lune | 1 su 20 (`3+4`: la testa 3 di 4 scatti) | 3 su 25 (`0+4`, `1+1`, `4+3`) | 2 su 30 (`0+3`, `4+5`) |
| Prime mosse vincenti, Scintilla | 1 su 20 (`3+3`) | 0 su 25 | 4 su 30 (`0+3`, `1+2`, `2+5`, `3+2`) |

*Notazione: `i+s` = gira di s scatti il gruppo la cui testa più bassa è la i (0 = base; in apertura, la sola testa i); `Si` = Sonno
sull'animale i; `Ri` = Rabbia sull'animale i.*

**Livello di soluzione** (Allis 1994):
- **ultra-debole** (si conosce il valore della posizione iniziale): sì, per 4, 5 e 6 teste, in entrambe le modalità;
- **debole** (si conosce una strategia che ottiene quel valore dalla posizione iniziale contro qualsiasi difesa): sì. Il solutore la produce
  ed è usata dall'agente «perfetto», che **non ha mai perso** una partita da giocatore che inizia (§ 8.3);
- **forte** (si conosce il valore di ogni posizione raggiungibile): sì per 4, 5 e 6 teste (2,6, 32,6 e 380,1 milioni di posizioni
  raggiungibili, tutte valutate; 6 teste in circa 25 minuti su un core).

Tutto questo vale **se il motore indipendente riproduce fedelmente le regole**. La validazione (0 discrepanze su 910.377 passi, § 4.4)
rende questa condizione molto solida, ma è una verifica per campionamento: la classe A va letta come «dimostrato per esaustione con un motore
validato».

**Che cosa significa per il giocatore.** Con gioco perfetto da entrambe le parti, il vincitore di una partita Tre Lune è deciso dal
**sorteggio** di chi inizia. Questo non dice nulla, da solo, sulle partite tra esseri umani, che sbagliano spesso (§ 9 e 10). Dice però che
il gioco **non ha un equilibrio teorico**, e che chi impara le linee vincenti ha un vantaggio garantito quando inizia. A 4 teste esiste **una
sola** prima mossa vincente su 20: l'apertura si può imparare a memoria.

### 8.2 Una Luna si decide contando le Magie (classe A)

Il risultato strutturale più importante di questa analisi è un altro. Si prenda una Luna qualsiasi, che parte sempre dal totem tutto verso il
Fuoco, e si calcoli con il solutore chi la vince in funzione delle sole Magie in mano ai due giocatori (`results/lap_tables_T6.txt`, fino a 6
Magie a testa). Il risultato è una regola semplicissima:

![Chi vince una Luna in funzione delle Magie](figures/fig_lune_magie.png)


| Teste | Chi inizia la Luna la vince se… (Magie di chi inizia = *a*, dell'altro = *b*) |
|---|---|
| 4 | *a* ≥ *b* (e sempre se *a* ≥ 4) |
| 5 | *a* > *b*, oppure *a* = *b* ≤ 1, oppure *a* = *b* = 4 (vale fino a 4 Magie; nel gioco reale le Magie non superano 3) |
| 6 | *a* ≥ *b* |

Con le Magie pari, quindi, la Luna la vince chi la inizia (tranne a 5 teste con 2 o 3 Magie a testa: ecco perché la Scintilla a 5 teste,
3 contro 3, è vinta dal secondo). **Una sola Magia di differenza ribalta sempre il risultato.** Il totem, le rotazioni e l'apertura,
cioè tutto ciò che si vede sul tavolo, non cambiano l'esito teorico della Luna: lo decidono le Magie e chi inizia.

Le tabelle della partita intera (`results/solve_n*_trelune.txt`) mostrano lo stesso schema. All'inizio di una Luna con il punteggio pari, chi
inizia vince la partita se ha almeno tante Magie quante l'avversario (a 5 teste, sull'1-1, con le stesse eccezioni della Luna singola).
Se è avanti di una Luna gli basta averne una in meno; se è sotto di una Luna deve averne di più, quasi sempre almeno due in più.

La conferma più netta è il **komi** (`results/komi_exact.txt`). Basta dare **una Magia in più a chi muove per secondo** (3 contro 4, ma anche
2 contro 3, 1 contro 2, 3 contro 5) e il gioco diventa una **vittoria del secondo** a 4, 5 e 6 teste, in Tre Lune e in Scintilla. Non
esiste un «mezzo komi»: il valore teorico salta da un giocatore all'altro con una sola unità di risorsa.

Questo non rende banale il gioco al tavolo. Sapere che «la Luna è vinta» non dice **come** vincerla, e nelle posizioni vinte il 10–16% ha una
sola mossa vincente (§ 10). Rende però il gioco, a livello teorico, una **guerra di risorse con un'apertura obbligata**, più che una battaglia
di posizione sul totem.

### 8.3 Agenti artificiali

Tutti gli agenti usano lo stesso motore validato e giocano solo mosse legali. Costi misurati su un core (dettagli e dati in
`simulations/agenti_costo.csv`, dai tornei del § 8.4):

| Agente | Algoritmo, valutazione e profondità | Limiti |
|---|---|---|
| `rand` | mossa legale a caso, uniforme. Profondità 0. | nessuna intenzione; base di riferimento (Elo 0) |
| `greedy` | vince subito se può; altrimenti la rotazione che chiude più collegamenti; Magie solo se non c'è altro. Profondità 1 mezzo turno. | chiude i collegamenti, cioè fa ciò che in un gioco di parità conviene evitare |
| `tact` | vince subito; evita le mosse che lasciano all'avversario una vittoria immediata; preferisce le rotazioni (risparmia le Magie). Profondità 2 mezzi turni. | non vede oltre la risposta immediata |
| `ab1`…`ab8` | negamax alpha-beta con approfondimento iterativo, tabella delle trasposizioni e ordinamento dalla profondità precedente. Valutazione: 1000 × differenza di Lune + 60 × differenza di Magie; vittoria della partita ±10^6. Profondità d mezzi turni. | non sa nulla del totem: è voluto, perché non esiste un'euristica di posizione nota. Oltre l'orizzonte gioca alla cieca |
| `mcts2000` | UCT (c = 1,4), 2.000 iterazioni, simulazioni casuali fino alla fine della partita. Profondità variabile. | le simulazioni casuali valutano male le posizioni di parità |
| `mctsh1000`, `mctsh2000` | come sopra, con simulazioni «informate»: chi può chiudere la Luna subito lo fa. Profondità variabile. | idem, in misura minore |
| `perf` | solutore esatto: sceglie a caso tra le mosse vincenti; se è perso, gioca la mossa che lascia all'avversario meno risposte vincenti. Profondità: fino alla fine della partita. | **ottimale solo nel senso del valore** (dimostrato: non trasforma mai una posizione vinta in persa); non cerca la vittoria più rapida né la mossa più difficile per l'avversario |
| `eps0.05`, `eps0.2` | come `perf`, ma con probabilità 5% o 20% gioca una mossa a caso | modello di un esperto che a volte sbaglia, a caso |

Costo per mossa su un core, misurato nel torneo del § 8.4 (`simulations/agenti_costo.csv`):

| Agente | ms per mossa: 4 / 5 / 6 teste | nodi per mossa: 4 / 5 / 6 teste |
|---|---|---|
| `rand`, `greedy`, `tact` | < 0,05 | — |
| `ab2` | 0,01 / 0,03 / 0,05 | 70 / 115 / 172 |
| `ab4` | 0,12 / 0,39 / 0,55 | 535 / 1.169 / 2.128 |
| `ab6` | 0,63 / 3,3 / 6,4 | 2.360 / 8.964 / 23.880 |
| `mctsh2000` | 27 / 60 / 73 | 31.000 / 42.000 / 54.000 passi simulati |
| `perf` | 0,04 / 0,43 / 4,0, più la risoluzione iniziale (0,3 / 3,6 / 31 s) | consulta la tabella |

L'ottimalità è dichiarata **solo** per `perf`, e solo nel senso dimostrato (non perde mai una posizione vinta). Nessun altro agente è
ottimale. `eps` non è un «giocatore umano»: sbaglia a caso, non per stanchezza o per regole fraintese.

**Errori decisivi.** In ogni partita l'oracolo esatto giudica ogni mossa: un **errore decisivo** è una mossa che trasforma una posizione
vinta in una persa. È la misura di forza più diretta, perché non dipende dall'avversario. I conteggi sono nelle colonne `errA`/`errB` dei CSV.
