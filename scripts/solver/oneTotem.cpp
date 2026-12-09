// Quanto costa risolvere da zero un totem appena chiuso (motore della valutazione, modo rapido)? Uso: oneTotem <teste> <quanti> [tM tO]
#include "../../game-analysis/valutazione-2026-12-08/technical/engine/solver.hpp"
#include <chrono>
#include <random>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]), K = atoi(argv[2]), a = argc > 4 ? atoi(argv[3]) : 3, b = argc > 4 ? atoi(argv[4]) : 3;
  std::mt19937 rng(7);
  for (int k = 0; k < K; k++) {
    Solver S; S.ctx = LUNA; S.fast = true; S.collect = false;
    St s = lunaStart(n, a, b, true); s.open = false;
    for (int i = 0; i < n; i++) s.o[i] = 1 + rng() % 5;
    auto t0 = std::chrono::steady_clock::now();
    auto v = S.solve(s, false);
    double t = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
    printf("totem %d: vince chi muove %d, posizioni %zu, %.2f s\n", k, v.win, S.memo.size(), t); fflush(stdout);
  }
}
