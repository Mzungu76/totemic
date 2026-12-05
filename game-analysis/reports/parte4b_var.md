## 11. Varietà strategica

### 11.1 Mosse disponibili e mosse competitive

Le mosse **disponibili** sono molte. Su tutti gli stati raggiungibili ci sono in media 8,6 / 10,5 / 12,4 mosse legali (4 / 5 / 6 teste), e
in apertura da 5 a 30 (A, § 6.2). Le mosse **competitive**, quelle che conservano una posizione vinta, sono molte meno, e il loro numero
dipende da dove si guarda:
- su **tutte** le posizioni vinte raggiungibili, in media il 72–77% delle mosse conserva la vittoria (A). Molte posizioni sono «facili»;
- nelle posizioni che si incontrano **giocando bene**, solo il 15–44% delle mosse conserva la vittoria (C, `results/critical_*.txt`). Tra il 19% e il 37% delle
  posizioni ha **una sola** mossa vincente (fino a una su tre nelle partite perfette).

Le partite tra giocatori forti, cioè, finiscono proprio nelle posizioni in cui la scelta è stretta. È un indicatore di decisioni interessanti
(§ 10). È anche il motivo per cui la varietà delle partite esperte è bassa.

### 11.2 Aperture

Entropia di Shannon della prima mossa (in bit; il massimo è log₂ del numero di prime mosse: 4,32 / 4,64 / 4,91):

| Partite (autogioco, 2.000 a coppia; § 8.4 per 6 teste) | 4 teste | 5 teste | 6 teste |
|---|---|---|---|
| `ab6` contro se stesso | 4,32 (20 prime mosse, ≈ uniformi) | 4,64 (25) | {{ENT_AB6_6}} |
| `eps0.05` contro se stesso | 0,52 (`3+4` nel 95%) | 1,97 (tre mosse al 31–33%) | {{ENT_EPS_6}} |
| `perf` contro se stesso (sceglie **a caso tra tutte** le mosse vincenti) | **0,00** (solo `3+4`) | **1,58** (`0+4`, `4+3`, `1+1`) | {{ENT_PERF_6}} |
| Sequenze distinte delle prime 3 mosse, `perf` | **2** | 5 | {{SEQ_PERF_6}} |
| Sequenze distinte delle prime 3 mosse, `ab6` | 1.585 | 1.824 | 1.907 |

La lettura è netta (A per `perf`, C per gli altri):
- gli agenti che non conoscono la teoria **non distinguono le aperture**: entropia al massimo, tutte le prime mosse sembrano uguali;
- con gioco perfetto la varietà è quasi nulla. Poiché `perf` sceglie **a caso tra tutte le mosse vincenti**, la sua entropia è il **massimo
  possibile** per un giocatore che non sbaglia. A 4 teste quel massimo è zero bit sulla prima mossa e un bit sulle prime tre: due sole
  sequenze d'apertura vincenti per chi inizia.

**Concentrazione delle mosse migliori.** Nelle partite perfette il 32–37% di tutte le posizioni incontrate ha una sola mossa vincente
(C). Per chi inizia la strategia vincente è quindi una linea stretta, da imparare.

### 11.3 Strategie e stili

Le strategie realmente diverse osservate nelle partite tra agenti sono poche, e si distinguono soprattutto per **l'uso delle Magie**
(`simulations/selfplay_summary.csv`):

| Stile | Chi lo gioca | Magie nella Luna 1 (somma dei due) | Esito |
|---|---|---|---|
| «Spendere subito» | `rand`, `tact`, alpha-beta | 3,5–5,5 | chi ne spende di più arriva povero alle Lune 2 e 3, che perde nell'86–100% dei casi (agenti alpha-beta) |
| «Risparmiare» | `perf`, `eps` | 0,6–1,3 | le Magie servono come minaccia: la Luna si vince con le rotazioni, e la Rabbia chiude il 14–25% delle Lune bloccando l'avversario |
| «Chiudere» | `greedy` | ≈ 0,1 | perde: chiudere collegamenti consegna la parità all'avversario |

Non è stato fatto un clustering formale degli stili: con tre comportamenti così netti non aggiungerebbe informazione.

**Varietà tra le modalità.** Il gioco cambia davvero con l'altezza: valori diversi (Scintilla a 5 teste vinta dal secondo), prime mosse
vincenti diverse e circa 12 volte più stati per ogni testa in più (A). Le tre altezze sono tre giochi imparentati, non tre taglie dello stesso
gioco. È una fonte di varietà reale (E).

**Conclusione sulla varietà.** Alta per chi impara (D: tutte le mosse sembrano possibili), bassa per chi sa (A: la linea vincente è quasi
unica). La partenza fissa fa accumulare teoria come negli scacchi, ma in uno spazio piccolo abbastanza da esaurirla. Le proposte B1 e C1
(§ 18) intervengono qui.
