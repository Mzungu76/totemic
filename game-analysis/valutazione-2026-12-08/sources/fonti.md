# Fonti utilizzate (valutazione del 08/12/2026)

Ricerche web eseguite l'8 dicembre 2026. Per ogni fonte si indica che cosa è stato verificato. BoardGameGeek non è stato consultato
direttamente: voti, classifiche e durate BGG **non** sono usati.

## 1. Fonti primarie del gioco analizzato
- Repository `mzungu76/totemic`, ramo di lavoro allineato a `main`, commit `a895a75` (08/12/2026). File letti (sola lettura):
  `README.md`, `docs/passaggio-di-consegne.md`, `docs/versioni.md`, `public/regolamento/index.html` (regolamento v1.1),
  `src/domain/interlock/model.ts`, `src/domain/interlock/sleep.ts`, `src/domain/interlock/voloBot.ts`, `src/lab/engine.ts`,
  `src/domain/test/volo.test.ts`, `src/online/match.ts`.
- Analisi precedente nel repository (`game-analysis/`, 05/12/2026): usata **solo** come termine di confronto; nessun suo strumento è
  stato riutilizzato; i suoi numeri non sono riportati come risultati di questa valutazione.
- Database di playtest su Cloudflare D1 (`makoka-playtest`), sola lettura, conteggi: 1 tester, 0 partite, 0 risposte, 0 segnalazioni.

## 2. Riferimenti metodologici
| Riferimento | Verifica |
|---|---|
| J. von Neumann, O. Morgenstern, *Theory of Games and Economic Behavior*, Princeton University Press, 1944. | testo classico (teorema di Zermelo/von Neumann per giochi finiti a informazione perfetta); non riconsultato |
| C. E. Shannon, «Programming a Computer for Playing Chess», *Philosophical Magazine* s. 7, 41(314), 256–275, marzo 1950. | https://historyofinformation.com/detail.php?entryid=94 ; https://aitopics.org/doc/classics:B83EF5C2 |
| L. V. Allis, *Searching for Solutions in Games and Artificial Intelligence*, tesi di dottorato, Rijksuniversiteit Limburg (Maastricht), 1994. | https://project.dke.maastrichtuniversity.nl/games/files/phd/SearchingForSolutions.pdf ; https://cris.maastrichtuniversity.nl/en/publications/5fc9fc42-3dcb-4420-b49e-ffb13672c6c6 |
| J. Schaeffer et al., «Checkers Is Solved», *Science* 317(5844), 1518–1522, 2007. | https://webdocs.cs.ualberta.ca/~chinook/publications/solving_checkers.html |
| A. Jaffe, A. Miller, E. Andersen, Y.-E. Liu, A. Karlin, Z. Popović, «Evaluating Competitive Game Balance with Restricted Play», *AIIDE-12*, pp. 26–31, 2012, doi:10.1609/aiide.v8i1.12513. | https://ojs.aaai.org/index.php/AIIDE/article/view/12513 |
| M. E. Glickman, A. C. Jones, «Models and Rating Systems for Head-to-Head Competition», *Annual Review of Statistics and Its Application* 12, 259–282 (vol. 2025; citato anche come 2024). | trovata solo la citazione in https://arxiv.org/pdf/2506.11354 ; testo non consultato |
| M. H. Phan, J. R. Keebler, B. S. Chaparro, «The Development and Validation of the Game User Experience Satisfaction Scale (GUESS)», *Human Factors* 58(8), 1217–1247, 2016. | https://commons.erau.edu/publication/1508 ; https://research.google/pubs/pub49858/ (GUESS-18) |
| R. A. Bradley, M. E. Terry, «Rank Analysis of Incomplete Block Designs», *Biometrika* 39, 1952; D. R. Hunter, «MM algorithms for generalized Bradley–Terry models», *Annals of Statistics* 32(1), 2004. | modelli standard usati per i rating; non riconsultati |
| E. B. Wilson, «Probable Inference, the Law of Succession, and Statistical Inference», *JASA* 22, 1927 (intervallo di Wilson). | standard; non riconsultato |
| G. Irving, «Pentago is a First Player Win», arXiv:1404.0743, 2014. | https://arxiv.org/abs/1404.0743 |
| C. L. Bouton, «Nim, a game with a complete mathematical theory», *Annals of Mathematics* 3, 35–39, 1901–02. | https://webdocs.cs.ualberta.ca/~hayward/cgt/asn/bouton1901.pdf |
| E. R. Berlekamp, *The Dots and Boxes Game*, A K Peters, 2000; Berlekamp, Conway, Guy, *Winning Ways*, 1982. | https://math.berkeley.edu/~berlek/cgt/dots.html |

| L. Kocsis, C. Szepesvári, «Bandit Based Monte-Carlo Planning», *ECML 2006*, LNCS 4212, 282–293. | riferimento standard per UCT; citato senza riconsultarlo |

## 2b. Complessità dei giochi classici (§5.5)
Verificate **solo tramite i risultati del motore di ricerca**: da questo ambiente non erano raggiungibili Wikipedia, arXiv e la tesi di
Allis (errore di rete). I valori sono quindi classe E e le discordanze tra fonti sono riportate nel rapporto.

| Dato | Fonte vista nei risultati di ricerca |
|---|---|
| Othello $10^{28}$ / $10^{58}$, Awari $10^{12}$ / $10^{32}$ (da Allis) | tabella di https://en.wikipedia.org/wiki/Game_complexity (via https://www.wikiwand.com/en/Game_complexity) e https://en.wikipedia.org/wiki/Talk:Game_complexity |
| Forza Quattro: $4{,}5 \cdot 10^{12}$ posizioni (Edelkamp e Kissmann 2008), albero $10^{21}$ (Allis) | https://markusthill.github.io/blog/2026/connect-4-introduction-and-tree-search-algorithms/ |
| Dama inglese: $5 \cdot 10^{20}$ posizioni, patta | https://spectrum.ieee.org/checkers-solved ; Schaeffer et al. 2007 (sopra) |
| Dama inglese albero $10^{31}$, Hex 11×11 $10^{57}$ / $10^{98}$, scacchi albero $10^{123}$ e posizioni $10^{44}$–$10^{47}$ | https://arxiv.org/pdf/2111.01630 ; https://arxiv.org/pdf/2610.17391 ; https://arxiv.org/pdf/1710.07360 |
| Go 19×19: $2{,}08 \cdot 10^{170}$ posizioni legali (Tromp) | https://groups.google.com/d/msg/computer-go-archive/jlVCk9IRGEY/us3LHpTPCgAJ ; https://www.usgo-archive.org/files/pdf/TROMPFINAL5-6-16.pdf |
| Mulino: $10^{10}$–$10^{11}$ posizioni, patta (Gasser) | https://library.slmath.org/books/Book29/files/schaeffer.pdf ; https://en.wikipedia.org/wiki/Solved_game |
| Pentago: 3.009.081.623.421.558 posizioni, vince chi inizia | https://arxiv.org/abs/1404.0743 |
| Quixo: patta, codifica su $3^{25}$ stati | https://arxiv.org/abs/2007.15895 |
| van den Herik et al. 2002 (classificazione per posizioni e albero) | https://katalog.lib.cas.cz/KNAV/EdsRecord/edo,ejs2396657 (scheda bibliografica; testo non consultato) |

Non riverificati e quindi non usati come dati: albero del mulino ($10^{50}$) e del Go ($10^{360}$), riportati solo come ordine di grandezza
corrente.

## 3. Giochi comparabili
- **Nim**: https://en.wikipedia.org/wiki/Nim ; Bouton (sopra).
- **Dots and Boxes**: https://en.wikipedia.org/wiki/Dots_and_boxes ; https://math.berkeley.edu/~berlek/research_interests/games/dots_and_boxes.html
- **Pentago**: https://en.wikipedia.org/wiki/Pentago ; https://www.meeplemountain.com/reviews/pentago/ ; Irving 2014.
- **Khet**: https://en.wikipedia.org/wiki/Khet_(game) ; https://geekdad.com/2018/05/table-for-two-laser-chess/
- **Tiki Topple**: https://gamewright.com/product/Tiki-Topple ; https://www.geekyhobbies.com/tiki-topple-board-game-review-and-rules/ ; https://www.ultraboardgames.com/tiki-topple/index.php
- **Quixo**: regolamento Gigamic https://export.gigamic.com/wp-content/uploads/2021/01/INS-RULES_QUIXO_03-2017.pdf ; https://en.gigamic.com/game/quixo
- **Santorini**: https://en.wikipedia.org/wiki/Santorini_(game) ; https://opinionatedgamers.com/2017/01/13/santorini-game-review-by-chris-wray/
- **Onitama**: https://en.wikipedia.org/wiki/Onitama ; https://icv2.com/articles/reviews/view/35082/review-onitama-game
- **ToTem (2007)**: https://www.buffalolib.org/sites/default/files/gaming-unplugged/pdf/Totem%20Game%20Description.pdf ; https://www.boardgameoracle.com/boardgame/price/Oog1u5stmk/totem (fonti deboli: scheda di biblioteca e aggregatore di prezzi).

## 4. Limiti della ricerca
- La ricerca di originalità (giochi con pezzi impilati che ruotano fino ad allinearsi) è stata fatta con motori generalisti: non esclude
  giochi poco documentati con meccaniche simili.
- Le date di alcuni giochi (Pentago, ToTem) divergono tra le fonti; nel rapporto sono indicate come incerte dove serve.
