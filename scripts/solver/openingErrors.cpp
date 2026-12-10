// Ripercorre le partite scritte da repobots.ts (4 teste, Tre Lune) e, per ogni mossa d'apertura che l'oracolo della valutazione giudica un
// errore (posizione vinta per l'incontro, persa dopo la mossa), dice se la mossa teneva almeno la Luna (contesto LUNA, stesse Magie).
#include "../../game-analysis/valutazione-2026-12-08/technical/engine/agents.hpp"
#include <fstream>
#include <sstream>
using namespace mk;
int main(int argc, char** argv) {
  std::ifstream in(argv[1]);
  const int n = 4; Oracle O(n); O.build();
  std::string line; int gid = 0, errs = 0, keptLuna = 0, lunaLost = 0;
  while (std::getline(in, line)) {
    if (line.rfind("G ", 0)) continue;
    std::istringstream is(line); std::string t, mvs; int la, lb, st, wn; long msA, msB;
    is >> t >> la >> lb >> st >> wn >> msA >> msB >> mvs;
    std::vector<Mv> seq; std::stringstream ss(mvs); std::string tok;
    while (std::getline(ss, tok, ';')) { int k, a, b; sscanf(tok.c_str(), "%d,%d,%d", &k, &a, &b); seq.push_back({(uint8_t)k, (uint8_t)a, (uint8_t)b}); }
    int tokn[2] = {3, 3}, pts[2] = {0, 0}, cur = st, lap = 1; St s = lunaStart(n, 3, 3); size_t i = 0;
    int lv[2] = {la, lb};
    while (i < seq.size()) {
      MatchInfo mi{lap, pts[cur], pts[1 - cur], 2};
      Mv m = seq[i++];
      if (s.open) {
        auto before = O.value(s, mi); bool A; Solver& S = O.ctxSolver(mi, A); auto after = S.evalMove(s, m, A);
        auto lb4 = O.S3.solve(s, false); auto la4 = O.S3.evalMove(s, m, false);
        if (!lb4.win == false && !la4.win) lunaLost++;
        if (before.win && !after.win) {
          errs++; keptLuna += la4.win;
          printf("partita %d livello %d Luna %d punti %d-%d Magie %d-%d o=%d%d%d%d mossa %s | Luna prima %d dopo %d\n", gid, lv[cur], lap, pts[cur], pts[1-cur], s.tM, s.tO, s.o[0], s.o[1], s.o[2], s.o[3], mvStr(m).c_str(), lb4.win, la4.win);
        }
      }
      Next nx = apply(s, m);
      if (nx.res) {
        int w = nx.res > 0 ? cur : 1 - cur; tokn[cur] = nx.kMover; tokn[1 - cur] = nx.kOther; pts[w]++;
        if (pts[w] >= 2) break;
        if (pts[0] == 1 && pts[1] == 1) { tokn[0] = std::min(3, tokn[0] + 1); tokn[1] = std::min(3, tokn[1] + 1); }
        cur = 1 - w; lap++; s = lunaStart(n, tokn[cur], tokn[1 - cur]); continue;
      }
      if (!nx.again) cur = 1 - cur;
      s = nx.s;
    }
    gid++;
  }
  printf("errori d'apertura (incontro) %d, di cui con la Luna tenuta %d; mosse d'apertura che perdono una Luna vinta %d\n", errs, keptLuna, lunaLost);
}
