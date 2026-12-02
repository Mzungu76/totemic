# Fonti esterne del rapporto conclusivo

Consultate il 2 dicembre 2026. Per ogni fonte è indicato a cosa è servita. Dove le fonti non concordano, il rapporto lo dichiara.

## Teoria dei giochi e metodo

- [F1] C. L. Bouton, «Nim, a Game with a Complete Mathematical Theory», *Annals of Mathematics*, 2ª serie, vol. 3, n. 1/4 (1901–1902), pp. 35–39. PDF: https://webdocs.cs.ualberta.ca/~hayward/cgt/asn/bouton1901.pdf — teoria completa del Nim (somma XOR); usata per il confronto con il nucleo di rotazioni.
- [F2] A. Jaffe, A. Miller, E. Andersen, Y.-E. Liu, A. Karlin, Z. Popović, «Evaluating Competitive Game Balance with Restricted Play», *AIIDE 2012*, AAAI Press, pp. 26–31. https://ojs.aaai.org/index.php/AIIDE/article/view/12513 — metodologia del restricted play.
- [F3] G. Irving, «Pentago is a First Player Win: Strongly Solving a Game Using Parallel In-Core Retrograde Analysis», 2014. https://arxiv.org/abs/1404.0743 — Pentago risolto, vince il primo (le aperture d'angolo pareggiano).
- [F4] «Connect Four», Wikipedia: https://en.wikipedia.org/wiki/Connect_Four ; «Solved game»: https://en.wikipedia.org/wiki/Solved_game ; J. Tromp, «John's Connect Four Playground»: https://tromp.github.io/c4/c4.html — Forza 4 risolto nel 1988 (J. D. Allen, V. Allis), vince il primo.
- [F5] «Pie rule», Wikipedia: https://en.wikipedia.org/wiki/Pie_rule ; «Hex (board game)»: https://en.wikipedia.org/wiki/Hex_(board_game) — regola della torta e suo uso in Hex, TwixT, Gomoku (Swap2), komi nel Go.

## Giochi di confronto

- [G1] Pentago — Wikipedia: https://en.wikipedia.org/wiki/Pentago ; scheda The Dice Tower: https://dicetower.com/board-game/19841 ; regole (IMA): https://cdn.ima.org.uk/wp/wp-content/uploads/2017/12/Pentago.docx ; recensione Meeple Mountain: https://www.meeplemountain.com/reviews/pentago/ — autore Tomas Flodén, 2005; biglia + rotazione di un quadrante di 90°; durata indicata circa 5 minuti.
- [G2] Quoridor — regolamento Gigamic: https://export.gigamic.com/wp-content/uploads/2021/01/INS-RULES-QUORIDOR_10-2016.pdf ; Wikipedia: https://en.wikipedia.org/wiki/Quoridor ; guida alle regole Geeky Hobbies: https://www.geekyhobbies.com/quoridor-rules/ — Mirko Marchesi, Gigamic 1997; 20 barriere in scatola (10 a testa in due: da fonti secondarie, il foglio ufficiale dà solo il totale).
- [G3] Pylos — Wikipedia: https://en.wikipedia.org/wiki/Pylos_(board_game) ; regolamento Gigamic: https://export.gigamic.com/wp-content/uploads/2021/01/INS_PYLOS_03-2017.pdf ; GamesCrafters (Berkeley): https://gamescrafters.berkeley.edu/site-legacy-archive-sp20/games.php?game=pylos — David G. Royffe; Gigamic; 15 sfere a testa; si vince ponendo l'ultima sfera in cima o se l'avversario esaurisce le sfere (regola dell'esaurimento confermata da Wikipedia, non trovata nell'estratto del regolamento). Data della presentazione a Essen: 1993 o 1994 secondo la fonte.
- [G4] Santorini — Wikipedia: https://en.wikipedia.org/wiki/Santorini_(game) ; Roxley: https://roxley.com/santorini ; recensioni: https://opinionatedgamers.com/2017/01/13/santorini-game-review-by-chris-wray/ , https://www.meeplemountain.com/reviews/santorini-review-dr-gordon-hamilton/ — Gordon Hamilton (ideato 1985, autoprodotto 2004), edizione Roxley 2016 con poteri divini; 2–4 giocatori; i recensori divergono sull'equilibrio dei poteri.
- [G5] Onitama — Wikipedia: https://en.wikipedia.org/wiki/Onitama ; recensione ICv2: https://icv2.com/articles/reviews/view/35082/review-onitama-game ; regole: https://chessvariants.org/rules/onitama — Shimpei Sato, 2014; 2 giocatori; 5 carte movimento estratte da 16 per partita; 10–20 minuti secondo la fonte.
- [G6] Nim — vedi [F1]; scheda divulgativa AMS: https://www.ams.org/publicoutreach/feature-column/games4.html
- [G7] Forza 4 (Connect Four) — vedi [F4]; Milton Bradley, 1974.
- [G8] Gwent (gioco di carte digitale di CD Projekt RED, riferimento solo per la struttura «al meglio di tre manche con risorse che non si rinnovano»): manuale ufficiale https://cdn-l-thewitcher.cdprojektred.com/media/TW3/Pdf/GwentManuals/en-Manual-Gwent-ONLINE.pdf ; regole: https://gwent.fandom.com/wiki/Rules ; guide sul «passare la prima manche»: https://www.gamepressure.com/gwent-the-witcher-card-game/general-tips/z59e5b , https://www.redbull.com/gb-en/Witcher-3-gwent-guide-2018 — le guide discordano su quando conviene cedere la prima manche.
- [G9] ToTem (riferimento tematico, verifica parziale): https://boardgamematcher.com/game/totem , https://analog.games/gameItem/show/419cd83f96780f17019679c2dcee2119 — pezzi formati da quattro cubi impilati girevoli; 2007; autore non confermato con certezza (un'inserzione Noble Knight attribuisce un «Totem» Queen Games a P. des Pallières e P. Pillet, senza legarlo esplicitamente a questo titolo). Non usato per conclusioni.

## Fonti interne

- Repository `mzungu76/totemic`, commit `616d59d`: codice (`src/domain/interlock/sleep.ts`, `model.ts`, `src/online/match.ts`, `src/features/incastro/*`) e documenti (`README.md`, `docs/*.md`).
- Rapporto tecnico `01-analisi-scientifica.html` e dati grezzi in `dati/` (questa cartella).

## Limiti delle fonti

- Le pagine BoardGameGeek non sono state raggiungibili dagli strumenti di ricerca usati; i dati anagrafici dei giochi vengono da regolamenti degli editori, Wikipedia, The Dice Tower e recensioni.
- Nessun dato di mercato (vendite, prezzi, valutazioni medie del pubblico) è stato raccolto: il rapporto non fa previsioni commerciali.
