#include "solver.hpp"
#include <chrono>
#include <string>
#include <cmath>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]), target = atoi(argv[2]); bool full = std::string(argv[3]) == "full";
  int rA = argc > 4 ? atoi(argv[4]) : 0, rB = argc > 5 ? atoi(argv[5]) : 0, inv = argc > 6 ? atoi(argv[6]) : 0;
  g_winnerStarts = argc > 7 && atoi(argv[7]);
  bool paths = argc > 8 && atoi(argv[8]);
  auto t = std::chrono::steady_clock::now();
  Solver so; so.full = full;
  S s = initial(n, target, rA, rB, inv);
  uint32_t v = so.solve(s);
  double sec = std::chrono::duration<double>(std::chrono::steady_clock::now() - t).count();
  printf("n=%d target=%d mode=%s rA=%d rB=%d inv=%d winnerStarts=%d -> chi inizia %s, mezzi turni %u, stati %zu, %.1fs\n", n, target, argv[3], rA, rB, inv, (int)g_winnerStarts, (v & 1) ? "VINCE" : "PERDE", v >> 1, so.T.n, sec);
  if (full) for (int ph = 0; ph < 2; ph++) {
    auto& a = so.st[ph];
    printf("  %s: stati %.0f, vinti per chi muove %.1f%%, branching medio %.2f (min %d max %d), mosse vincenti medie nelle posizioni vinte %.2f (%.1f%% delle mosse), mosse effetto %.1f%%\n", ph ? "classico" : "apertura", a.states, 100 * a.winStates / a.states, a.moves / a.states, a.minB, a.maxB, a.winMoves / std::max(1.0, a.winStates), 0.0, 100 * a.fxMoves / a.moves);
  }
  if (paths) { PathCounter pc; long double c = pc.count(s); printf("  partite distinte: %.4Le (log10 %.2f), nodi DAG %zu\n", c, (double)log10l(c), pc.T.n); }
}
