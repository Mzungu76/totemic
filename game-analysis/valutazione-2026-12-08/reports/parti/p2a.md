# 7. Risultati

## 7.1 Risultati esatti: chi vince con gioco perfetto
| Modalità | Teste | Vincitore | Durata della vittoria (mezzi turni, prima Luna) | Prime mosse vincenti | Classe |
|---|---|---|---|---|---|
| Scintilla | 4 | **chi inizia** | 109 | 3 su 20: Lupo di 4, Gufo di 5, Aquila di 4 | A |
| Scintilla | 5 | **chi inizia** | 159 | 3 su 25: Bisonte di 2, Lupo di 1, Aquila di 2 | A/B |
| Scintilla | 6 | **chi inizia** | non calcolata (modalità rapida) | non calcolate | B |
| Tre Lune | 4 | **chi inizia** | 101 | **1 su 20**: Puma di 4 | A |
| Tre Lune | 5 | **chi inizia** | non calcolata (modalità rapida) | non calcolate | B |
| Tre Lune | 6 | **chi inizia** | non calcolata (modalità rapida) | non calcolate | B |

A 4 teste il totem è, dal basso, Lupo, Puma, Gufo, Aquila; a 5 teste c'è il Bisonte alla base. Negli archivi delle partite la notazione è `i+k` = ruotare di $k$ scatti la testa in posizione $i$ (0 = base), `Si`/`Ri` = Sonno/Rabbia sulla testa $i$, `Vi>j` = volo dalla posizione $i$ alla $j$.

Costo dei calcoli (un core, 2026): Tre Lune a 4 teste completa 34 s; a 5 teste rapida 94 s (58,8 milioni di posizioni visitate); a 6
teste rapida 1549 s (686 milioni di posizioni visitate, tabelle $V_3$ e $V_2$ comprese). La modalità rapida dimostra l'esito ma non calcola
la durata né l'insieme delle mosse vincenti.

> **In parole semplici.** Se tutti e due giocassero senza mai sbagliare, vincerebbe sempre chi comincia. Ma per riuscirci deve trovare,
> alla prima mossa, l'unica giusta su venti, e poi non sbagliarne nessuna per una cinquantina di turni.

## 7.2 Le Magie decidono le Lune (gioco perfetto)
Tabella delle Lune (identica a 4, 5 e 6 teste con il Volo): chi **inizia** una Luna decisiva la vince se e solo se ha **almeno tante Magie**
quante l'avversario ($a \ge b$). Classe A (4 teste), B (5 e 6 teste).

| $a$ \\ $b$ | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| 0 | inizia | secondo | secondo | secondo |
| 1 | inizia | inizia | secondo | secondo |
| 2 | inizia | inizia | inizia | secondo |
| 3 | inizia | inizia | inizia | inizia |

**Seconda Luna** (la inizia chi ha perso la prima, $a$ = sue Magie, $b$ = di chi è avanti): chi la inizia vince la partita solo se ha
**più** Magie ($a > b$): con $a = 1, 2$ contro $b = 0$; con $a = 3$ contro $b \le 1$. A parità di Magie vince chi ha vinto la prima Luna.
Identica a 4, 5 e 6 teste (A per 4 teste, B per 5 e 6).

Conseguenze (classe A per 4 teste):

- **Risparmiare conta**: chi vince la prima Luna spendendo meno Magie dell'avversario ha la partita vinta.
- **La regola «inizia chi ha perso» non basta a rimontare** con gioco perfetto a parità di Magie; serve averne di più.
- Lune brevi o lunghe: con $a = b = 0$ la vittoria di chi inizia arriva in 73 mezzi turni; con $a = b = 3$ in 109. Le perdite con meno
  Magie sono rapide (14–44 mezzi turni).

**Senza Volo** la tabella cambia a 5 teste: con $a = b = 2$ e $a = b = 3$ vince il secondo, e la Scintilla a 5 teste è vinta **dal
secondo** (in 104 mezzi turni, nessuna delle 25 prime mosse vince). Il Volo rende quindi uniforme la regola «$a \ge b$» a tutte le altezze.

## 7.3 Restricted play esatto (4 teste)
Si toglie una possibilità a un solo giocatore e si ricalcola il valore esatto della Luna (Jaffe et al. 2012, qui in versione esatta).

| Restrizione (a un solo giocatore) | 3 Magie a testa: ristretto chi inizia | 3 Magie: ristretto il secondo | 1 Magia a testa | 0 Magie |
|---|---|---|---|---|
| nessuna | vince chi inizia | vince chi inizia | vince chi inizia | vince chi inizia |
| senza Volo | **vince il secondo** | vince chi inizia | come con 3 | come con 3 |
| senza Magie | **vince il secondo** | vince chi inizia | come con 3 | non applicabile |
| senza Sonno | **vince il secondo** | vince chi inizia | come con 3 | non applicabile |
| senza Rabbia | **vince il secondo** | vince chi inizia | come con 3 | non applicabile |
| solo rotazioni | **vince il secondo** | vince chi inizia | come con 3 | non applicabile |
| rotazioni di 1 scatto | **vince il secondo** | vince chi inizia | come con 3 | come con 3 |
| rotazioni fino a 2 scatti | **vince il secondo** | vince chi inizia | come con 3 | come con 3 |

**Lettura** (classe A): *ogni* componente è necessario al gioco perfetto di chi inizia: togliendone uno qualunque perde la Luna che
vinceva. Nessuna restrizione invece salva il secondo. Non esiste quindi una «strategia semplice» (solo rotazioni, solo passi corti, mai
Magie) che basti per vincere. È un risultato binario: dice che il componente serve, non quanto spesso.

## 7.4 L'apertura: chi la chiude di solito perde (gioco perfetto)
Dei 625 totem con cui si può chiudere l'apertura a 4 teste (tutte le teste mosse, ognuna su 1–5), l'avversario di chi chiude, che muove
subito dopo, vince l'**87,0%** con 3 Magie a testa (85,8% con 2, 86,1% con 1, 86,7% con 0); senza Volo 83,0–84,3%. Classe A.

> **In parole semplici.** La fine dell'apertura è il primo momento critico: chi muove l'ultima testa ancora sul Fuoco consegna quasi
> sempre all'altro una posizione vinta. È la stessa logica di Dots and Boxes (chi apre la prima catena lunga perde).

## 7.5 Incongruenza C1: cambia qualcosa?
Ricalcolando il gioco con la lettura del regolamento («la testa che dorme non conta neanche per il Volo», variabile `MAKOKA_C1`):
4 teste, Tre Lune e tabella delle Lune **identiche** (stessa unica prima mossa vincente, il Puma di 4, stesse tabelle $V_2$ e $V_3$); cambiano solo
alcune durate (perdite con 0 Magie: 13 invece di 11 mezzi turni) e la quota di posizioni con un volo possibile (64,6% → 66,4%). 5 teste,
Scintilla: ancora vince chi inizia. Classe A (4 teste), B (5 teste). In partite casuali la situazione C1 si presenta però in circa
**4 Lune su 10** (38,2% a 4 teste, 39,7% a 5, 39,9% a 6; 2,0–2,7% delle posizioni; 16–22% delle posizioni in cui una testa dorme):
non è un caso raro, e un giocatore può incontrarla spesso. Classe C (20.000 Lune casuali per altezza, `technical/engine/c1freq.cpp`).
