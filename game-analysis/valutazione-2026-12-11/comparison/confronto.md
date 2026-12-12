# Giochi comparabili — schede e criteri di scelta

Ricerca condotta l'11/12/2026 (fonti in `../sources/fonti.md`). I giochi sono stati scelti per affinità **di struttura**, non per notorietà:
nessuno di essi è un "concorrente" commerciale diretto di MAKOKA, che oggi è un'app gratuita.

Criteri: (a) obiettivo di "ultima mossa" o lotta di parità; (b) rotazione come azione principale; (c) riordino di una colonna/fila di pezzi;
(d) poteri speciali che piegano le regole di un nucleo astratto; (e) dimensione e durata di una partita (abstract brevi a due giocatori,
informazione perfetta). Ogni gioco copre almeno uno dei criteri; nessuno li copre tutti.

| Gioco | Autore | Anno | Giocatori | Durata dichiarata | Perché è un termine di confronto | Limite della comparabilità |
|---|---|---|---|---|---|---|
| **Nim** (teoria di Bouton) | tradizionale; teoria C. L. Bouton | teoria 1901-02 | 2 | minuti | Stesso cuore matematico: vince chi fa l'ultima mossa; la lotta è sulla parità delle mosse residue. Il motore di MAKOKA nasce dichiaratamente come «Nim a incastro» (`docs/regole-nim-a-incastro.md`). | Nim è imparziale e ha una formula chiusa (somma nim); MAKOKA, con gruppi incollati e Magie, no. Nim non è un prodotto. |
| **Pentago** | Tomas Flodén | 2005 (Mindtwister) | 2 | ~10 min | Rotazione come azione obbligata che modifica la posizione; gioco piccolo, risolto (vittoria del primo giocatore, Irving 2014). | In Pentago la rotazione trasforma un tabellone 6×6; l'obiettivo è il cinque in fila, non la parità. |
| **Quarto** | Blaise Müller | 1991 (Gigamic) | 2 | 10–20 min | Abstract minimale con 1–2 regole, risolto (patta con gioco perfetto, Goossens 1998): metro di eleganza e accessibilità. | Nessuna rotazione; c'è la patta, che MAKOKA non ha. |
| **Onitama** | Shimpei Sato | 2014 (ed. Arcane Wonders 2016) | 2 | 15–20 min | Abstract breve, a informazione perfetta, che risolve la ripetitività con una partenza variabile (5 carte su 16) e con il «passaggio» delle carte: è la soluzione progettuale a un problema che MAKOKA ha (partenza sempre identica). | Movimento su scacchiera, cattura; nessuna parità. |
| **Santorini** (con i Poteri degli Dei) | Gordon Hamilton | 2004 (autoprodotto); 2016 (Roxley) | 2–4 | 20 min | Nucleo astratto con poteri che "rompono una regola", proprio come Sonno e Rabbia; i poteri sono asimmetrici e permanenti (Dei) o monouso (Eroi). | I poteri sono assegnati per tutta la partita e diversi per giocatore; le Magie di MAKOKA sono identiche per i due e contate. |
| **Tiki Topple** | Keith Meyers | 2008 (Gamewright) | 2–4 | ~20 min | Riordino di una fila di teste totem con carte azione (Tiki Up, Tiki Topple, Tiki Toast): è il precedente più vicino a Volo e Balzo, e ha lo stesso immaginario. | Obiettivi segreti, carte, punteggio, più giocatori: è un family game con bluff, non un abstract a informazione perfetta. |

## Note di originalità

- **Rotazione a gruppi incollati con arresto al primo allineamento.** Non ho trovato un gioco pubblicato con questa meccanica (ricerca su web
  e BoardGameGeek per "rotate/align orientation", "totem rotate heads"). I risultati più vicini sono *Permute* (rotazione di blocchi 2×2,
  obiettivo di raggruppamento), *Pentago* (rotazione di quadranti) e giochi "Totem" senza rotazione delle teste. La ricerca non è esaustiva:
  l'originalità è **probabile, non dimostrata** (classe D).
- **Riordino della colonna (Volo, Balzo).** Meccanica nota (Tiki Topple, e in generale i giochi di "line manipulation"): non originale come
  singola meccanica; originale la combinazione con l'orientamento conservato.
- **Magie a gettone.** Poteri limitati che sospendono una regola per un turno: famiglia nota (poteri di Santorini, carte di Onitama come
  vincolo di movimento). Non originale come meccanica.
