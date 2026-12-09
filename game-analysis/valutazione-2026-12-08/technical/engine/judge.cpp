// Giudica con l'oracolo esatto (4 teste, Tre Lune) le partite dei bot del gioco scritte da validation/repobots.ts.
// Per ogni mossa: la posizione era vinta per chi muoveva? la mossa la conserva? Scrive un CSV per partita.
#include "agents.hpp"
#include <fstream>
#include <sstream>
using namespace mk;
int main(int argc, char** argv) {
  std::ifstream in(argv[1]); std::ofstream out(argv[2]);
  const int n = 4; Oracle O(n); O.build();
  out << "game,levelA,levelB,starter,winner,msA,msB,movesA,movesB,errA,errB,errOpenA,errOpenB,winPosA,winPosB,flyA,flyB,magicA,magicB,lunas\n";
  std::string line; int gid = 0;
  while (std::getline(in, line)) {
    if (line.rfind("G ", 0)) continue;
    std::istringstream is(line); std::string t, mvs; int la, lb, st, wn; long msA, msB;
    is >> t >> la >> lb >> st >> wn >> msA >> msB >> mvs;
    std::vector<Mv> seq; std::stringstream ss(mvs); std::string tok;
    while (std::getline(ss, tok, ';')) { int k, a, b; sscanf(tok.c_str(), "%d,%d,%d", &k, &a, &b); seq.push_back({(uint8_t)k, (uint8_t)a, (uint8_t)b}); }
    int tokn[2] = {tokFull(n), tokFull(n)}, pts[2] = {0, 0}, cur = st, lap = 1, mv[2] = {0, 0}, err[2] = {0, 0}, eo[2] = {0, 0}, wp[2] = {0, 0}, fl[2] = {0, 0}, mg[2] = {0, 0};
    std::string lunas;
    St s = lunaStart(n, tokFull(n), tokFull(n)); size_t i = 0; int winner = -1;
    while (i < seq.size()) {
      MatchInfo mi{lap, pts[cur], pts[1 - cur], 2};
      Mv m = seq[i++];
      auto before = O.value(s, mi); bool A; Solver& S = O.ctxSolver(mi, A); auto after = S.evalMove(s, m, A);
      mv[cur]++; if (before.win) { wp[cur]++; if (!after.win) { err[cur]++; if (s.open) eo[cur]++; } }
      if (m.k == FLY) fl[cur]++; if (isMagic(m)) mg[cur]++;
      Next nx = apply(s, m);
      if (nx.res) {
        int w = nx.res > 0 ? cur : 1 - cur; tokn[cur] = nx.kMover; tokn[1 - cur] = nx.kOther; pts[w]++; lunas += char('0' + w);
        if (pts[w] >= 2) { winner = w; break; }
        if (pts[0] == 1 && pts[1] == 1) { tokn[0] = tokRecharge(tokn[0]); tokn[1] = tokRecharge(tokn[1]); }
        cur = 1 - w; lap++; s = lunaStart(n, tokn[cur], tokn[1 - cur]); continue;
      }
      if (!nx.again) cur = 1 - cur;
      s = nx.s;
    }
    if (winner != wn) fprintf(stderr, "partita %d: vincitore diverso dall'app (%d vs %d)\n", gid, winner, wn);
    out << gid++ << ',' << la << ',' << lb << ',' << st << ',' << winner << ',' << msA << ',' << msB << ',' << mv[0] << ',' << mv[1] << ',' << err[0] << ',' << err[1] << ',' << eo[0] << ',' << eo[1] << ',' << wp[0] << ',' << wp[1] << ',' << fl[0] << ',' << fl[1] << ',' << mg[0] << ',' << mg[1] << ',' << lunas << '\n';
  }
  return 0;
}
