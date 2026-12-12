#include "solver.hpp"
#include <chrono>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]), target = atoi(argv[2]), bits = atoi(argv[3]);
  Rules R; R.target = target;
  if (argc > 4) { R.balzo = atoi(argv[4]); }
  Solver S(R, bits);
  auto t0 = std::chrono::steady_clock::now();
  St s = start(n, 0, R);
  bool w = S.win(s);
  double sec = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
  printf("n=%d target=%d balzo=%d: chi inizia %s; nodi %ld, tabella %zu, %.1fs\n", n, target, R.balzo, w ? "VINCE" : "PERDE", S.nodes, S.T.used, sec);
}
