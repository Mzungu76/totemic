# Fonti utilizzate

Consultate il 5 dicembre 2026. Dove BoardGameGeek non è stato raggiungibile direttamente, i dati (anno, giocatori, durata) sono presi da
Wikipedia, dagli editori o da aggregatori che riportano i dati di BGG: sono indicati come tali e vanno considerati indicativi.

## Fonti primarie del progetto analizzato
- Repository `mzungu76/totemic`, ramo `main`, commit `b2ab60d` (5/12/2026): `README.md`, `docs/passaggio-di-consegne.md`, `docs/versioni.md`,
  `src/domain/interlock/model.ts`, `src/domain/interlock/sleep.ts`, `src/features/incastro/HowTo.tsx`, `src/online/match.ts`,
  `docs/analisi-indipendente/` (analisi precedenti, usate solo come termine di confronto: nessun loro strumento è stato riutilizzato).

## Riferimenti metodologici (verificati)
- J. von Neumann, O. Morgenstern, *Theory of Games and Economic Behavior*, Princeton University Press, 1944.
- C. E. Shannon, «Programming a Computer for Playing Chess», *Philosophical Magazine*, s. 7, vol. 41, n. 314, 1950. Verifica: https://en.wikipedia.org/wiki/Shannon_number
- L. V. Allis, *Searching for Solutions in Games and Artificial Intelligence*, tesi di dottorato, Rijksuniversiteit Limburg (Maastricht), 1994, doi:10.26481/dis.19940923la. https://project.dke.maastrichtuniversity.nl/games/files/phd/SearchingForSolutions.pdf
- J. Schaeffer et al., «Checkers Is Solved», *Science* 317 (5844), 1518–1522, 2007, doi:10.1126/science.1144079. https://webdocs.cs.ualberta.ca/~chinook/publications/solving_checkers.html
- A. Jaffe, A. Miller, E. Andersen, Y.-E. Liu, A. Karlin, Z. Popović, «Evaluating Competitive Game Balance with Restricted Play», *AIIDE-12*, AAAI Press, pp. 26–31, 2012, doi:10.1609/aiide.v8i1.12513. https://ojs.aaai.org/index.php/AIIDE/article/view/12513
- M. E. Glickman, A. C. Jones, «Models and Rating Systems for Head-to-Head Competition», *Annual Review of Statistics and Its Application* 12, 259–282. Il prompt lo data 2025; un riferimento che lo cita lo data 2024 (vol. 12, uscito nel 2025). Non è stato possibile consultare il testo integrale. Citazione trovata in: https://arxiv.org/pdf/2506.11354
- M. E. Glickman, «Example of the Glicko-2 system», 2012 (algoritmo usato per Glicko-2, implementato da zero).
- D. R. Hunter, «MM algorithms for generalized Bradley–Terry models», *Annals of Statistics* 32(1), 2004 (algoritmo MM usato per Bradley–Terry).
- M. H. Phan, J. R. Keebler, B. S. Chaparro, «The Development and Validation of the Game User Experience Satisfaction Scale (GUESS)», *Human Factors* 58(8), 1217–1247, 2016. https://commons.erau.edu/publication/1508
- W. A. IJsselsteijn, Y. A. W. de Kort, K. Poels, *The Game Experience Questionnaire*, TU Eindhoven, 2013; validazione critica: E. L.-C. Law, F. Brühlmann, E. D. Mekler, «Systematic Review and Validation of the Game Experience Questionnaire (GEQ)», *CHI PLAY 2018*, 257–270, doi:10.1145/3242671.3242683. https://dblp.org/rec/conf/chiplay/LawBM18
- C. L. Bouton, «Nim, a game with a complete mathematical theory», *Annals of Mathematics* 3(1/4), 35–39, 1901–1902. https://webdocs.cs.ualberta.ca/~hayward/cgt/asn/bouton1901.pdf
- E. R. Berlekamp, J. H. Conway, R. K. Guy, *Winning Ways for your Mathematical Plays*, Academic Press, 1982 (vol. 2, Dots-and-Boxes, regola delle catene). https://math.berkeley.edu/~berlek/cgt/dots.html
- G. Irving, «Pentago is a First Player Win: Strongly Solving a Game Using Parallel In-Core Retrograde Analysis», arXiv:1404.0743, 2014. https://arxiv.org/abs/1404.0743
- L. Goossens, soluzione di Quarto (1998, patta con gioco perfetto): https://en.wikipedia.org/wiki/Quarto_(board_game) ; https://en.wikipedia.org/wiki/Solved_game

## Giochi comparabili
- Nim: https://en.wikipedia.org/wiki/Nim ; Bouton 1901 (sopra).
- Dots and Boxes (Lucas, «La Pipopipette», *L'arithmétique amusante*, 1895 secondo Wikipedia; spesso datato 1889): https://en.wikipedia.org/wiki/Dots_and_boxes ; https://math.berkeley.edu/~berlek/research_interests/games/dots_and_boxes.html
- Pentago (Tomas Flodén, 2005): https://en.wikipedia.org/wiki/Pentago ; https://www.meeplemountain.com/reviews/pentago/ ; https://boardgamematcher.com/game/pentago
- Quarto (Blaise Müller, Gigamic): https://en.wikipedia.org/wiki/Quarto_(board_game)
- Pylos (David G. Royffe, Gigamic, 1993–94): https://en.wikipedia.org/wiki/Pylos_(board_game) ; https://en.gigamic.com/game/pylos ; https://gamescrafters.berkeley.edu/site-legacy-archive-sp20/games.php?game=pylos
- Onitama (Shimpei Sato, 2014; Arcane Wonders): https://en.wikipedia.org/wiki/Onitama ; https://icv2.com/articles/reviews/view/35082/review-onitama-game
- Santorini (Gordon Hamilton; 2004, edizione Roxley 2016 con i poteri degli dei): https://en.wikipedia.org/wiki/Santorini_(game) ; https://opinionatedgamers.com/2017/01/13/santorini-game-review-by-chris-wray/
- Tiki Topple (Keith Meyers, Gamewright, 2008): https://gamewright.com/product/Tiki-Topple ; https://www.geekyhobbies.com/tiki-topple-board-game-review-and-rules/ ; https://www.ultraboardgames.com/tiki-topple/index.php
- Ricerca di giochi con «teste/pezzi impilati che ruotano fino ad allinearsi» (nessun riscontro diretto trovato; risultati più vicini: Splay, Tak, Stakko, Quantum, DVONN, nessuno con rotazione): https://boardgamegeek.com/boardgame/102960/splay ; https://en.wikipedia.org/wiki/Tak_(game) ; https://helvetiq.com/products/stakko
- Rotazione come meccanica (Pentago, varianti «twist»): https://drericsilverman.com/2020/10/04/permute-a-game-about-twisting-things/

## Limiti della ricerca
- BoardGameGeek non è stato consultato direttamente (pagine non restituite dal motore di ricerca): voti e classifiche BGG non sono usati nel giudizio.
- La ricerca di originalità è stata fatta con motori generalisti e su BGG per parole chiave: non esclude giochi poco documentati con meccaniche simili.
