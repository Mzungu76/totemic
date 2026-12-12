# Fonti consultate (11/12/2026)

## Metodologia (riferimenti richiesti)
- J. von Neumann, O. Morgenstern, *Theory of Games and Economic Behavior*, Princeton University Press, 1944.
- C. E. Shannon, «Programming a Computer for Playing Chess», *Philosophical Magazine*, 41(314), 1950.
- L. V. Allis, *Searching for Solutions in Games and Artificial Intelligence*, tesi di dottorato, Università di Maastricht, 1994 (definizioni di ultra-weakly / weakly / strongly solved).
- J. Schaeffer et al., «Checkers Is Solved», *Science* 317(5844), 2007.
- A. Jaffe, A. Miller, E. Andersen, Y.-E. Liu, A. Karlin, Z. Popović, «Evaluating Competitive Game Balance with Restricted Play», AIIDE 2012. https://ojs.aaai.org/index.php/AIIDE/article/view/12513
- M. E. Glickman, A. C. Jones, «Models and Rating Systems for Head-to-Head Competition», *Annual Review of Statistics and Its Application* 12:259–282 (citato come 2024/2025; pagina dell'articolo non consultata direttamente, riferimento verificato tramite la bibliografia di arXiv:2506.11354).
- M. H. Phan, J. R. Keebler, B. S. Chaparro, «The Development and Validation of the Game User Experience Satisfaction Scale (GUESS)», *Human Factors* 58(8), 2016. https://commons.erau.edu/publication/1508
- D. R. Hunter, «MM algorithms for generalized Bradley-Terry models», *Annals of Statistics* 32(1), 2004 (algoritmo usato per Bradley-Terry).
- C. L. Bouton, «Nim, A Game with a Complete Mathematical Theory», *Annals of Mathematics* 3, 1901–1902. https://webdocs.cs.ualberta.ca/~hayward/cgt/asn/bouton1901.pdf

## Giochi comparabili
- Pentago: https://en.wikipedia.org/wiki/Pentago ; G. Irving, «Pentago is a First Player Win», 2014, https://arxiv.org/abs/1404.0743
- Quarto: regolamento Gigamic https://export.gigamic.com/wp-content/uploads/2021/01/INS-RULE_QUARTO-CLASSIC_11-2016.pdf ; https://en.wikipedia.org/wiki/Quarto_(board_game)
- Onitama: https://en.wikipedia.org/wiki/Onitama ; https://www.chessvariants.org/rules/onitama
- Santorini: https://en.wikipedia.org/wiki/Santorini_(game) ; regolamento Roxley https://cdn.shopify.com/s/files/1/0246/2190/8043/files/Santorini_Rulebooks_Base.pdf
- Tiki Topple: https://gamewright.com/product/Tiki-Topple ; regolamento https://fgbradleys.com/wp-content/uploads/rules/Tiki%20Topple%20-%20rules.pdf ; https://www.geekyhobbies.com/tiki-topple-board-game-review-and-rules/
- Ricerca di originalità (rotazione di teste/orientamento): https://boardgamegeek.com/boardgame/458862/rotate ; https://drericsilverman.com/tag/abstract-games/ (Permute) ; https://boardgamegeek.com/boardgame/118587/totem

## Limiti
- BoardGameGeek non è stato consultato pagina per pagina (accesso automatico limitato): durate e anni sono presi dalle fonti sopra; dove
  discordano (es. durata di Tiki Topple 20 o 30 minuti) è indicato nel rapporto.
- Nessun dato di vendita o di popolarità è usato per giudicare la qualità.

## Fonti interne (repository, in sola lettura)
- `README.md`, `docs/versioni.md`, `docs/passaggio-di-consegne.md`, `docs/backlog.md`, `public/regolamento/index.html` (regolamento v1.1),
  `src/domain/interlock/sleep.ts` (motore), `src/domain/interlock/voloBot.ts` (bot), `src/online/match.ts` (server), test in `src/domain/test/`.
- Valutazione precedente: `game-analysis/valutazione-2026-12-08/` e `game-analysis/reports/` (all'inizio ne è stata letta solo la sintesi
  finale; motore, solutore, agenti e dati di questa valutazione sono nuovi e indipendenti: vedi rapporto, § Metodo).
