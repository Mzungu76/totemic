// Confronto tra i valori esatti del solutore indipendente e quelli del solutore dell'app (validation/solvecheck.ts).
#include "solver.hpp"
#include <fstream>
#include <sstream>
using namespace mk;
int main(int argc, char** argv) {
  std::ifstream in(argv[1]); std::string line; Solver S; S.ctx = LUNA; S.collect = false;
  long tot = 0, badWin = 0, badPlies = 0, wins = 0;
  while (std::getline(in, line)) {
    std::istringstream is(line); std::string t; is >> t; if (t != "S") continue;
    St s; int n; is >> n; s.n = n; for (int i = 0; i < n; i++) { int v; is >> v; s.o[i] = v; }
    int open, birds, fx, sl, an, tM, tO, win, plies; is >> open >> birds >> fx >> sl >> an >> tM >> tO >> win >> plies;
    s.open = open; s.birds = birds; s.fx = fx; s.sl = sl; s.an = an; s.tM = tM; s.tO = tO; s.volo = true;
    auto v = S.solve(s, false); tot++; wins += win;
    if (v.win != (bool)win) { badWin++; if (badWin < 10) printf("ESITO DIVERSO: %s (mio %d/%d)\n", line.c_str(), v.win, v.plies); }
    else if (v.plies != plies) { badPlies++; if (badPlies < 10) printf("MEZZI TURNI DIVERSI: %s (mio %d)\n", line.c_str(), v.plies); }
  }
  printf("posizioni %ld (vinte da chi muove %ld): esiti diversi %ld, durate diverse %ld\n", tot, wins, badWin, badPlies);
  return badWin ? 1 : 0;
}
