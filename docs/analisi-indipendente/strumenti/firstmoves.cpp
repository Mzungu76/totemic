// Quali prime mosse mantengono la vittoria per chi inizia (valore esatto di ogni mossa d'apertura).
#include "solver.hpp"
#include <cstdio>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]), t = atoi(argv[2]);
  Solver so; S s = initial(n, t, 0, 0, g_invEnv);
  std::vector<Move> mv; genMoves(s, mv);
  int w = 0;
  for (auto& m : mv) {
    uint32_t c = Solver::child(apply(s, m), &Solver::solve, &so);
    if (c & 1) { w++; printf("  vincente: testa %d di %d scatti\n", m.pos, m.steps); }
    fflush(stdout);
  }
  printf("n=%d t=%d: prime mosse %zu, vincenti %d (stati %zu)\n", n, t, mv.size(), w, so.T.n);
}
