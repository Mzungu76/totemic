// Tabella esatta dei totem che chiudono l'apertura (usa il motore indipendente della valutazione del 08/12/2026, senza modificarlo).
// Per ogni coppia di Magie (tM = di chi muove DOPO la chiusura, tO = di chi ha chiuso) e ogni totem con tutte le teste su 1..5:
// bit = 1 se chi muove dopo la chiusura vince la Luna con gioco perfetto.
// Uso: closingTable <teste> [tM tO]  -> stampa "tM tO" e poi 5^n cifre 0/1 (indice = sum (o[i]-1)*5^i)
#include "../../game-analysis/valutazione-2026-12-08/technical/engine/solver.hpp"
#include <chrono>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]);
  int total = 1; for (int i = 0; i < n; i++) total *= 5;
  auto t0 = std::chrono::steady_clock::now();
  std::vector<std::pair<int,int>> pairs;
  if (argc > 3) pairs.push_back({atoi(argv[2]), atoi(argv[3])});
  else for (int a = 0; a <= 3; a++) for (int b = 0; b <= 3; b++) pairs.push_back({a, b});
  for (auto [a, b] : pairs) {
    Solver S; S.ctx = LUNA; S.fast = true; S.collect = false;
    std::string bits(total, '0'); long w = 0;
    for (int c = 0; c < total; c++) {
      St s = lunaStart(n, a, b, true); s.open = false;
      int x = c; for (int i = 0; i < n; i++) { s.o[i] = (uint8_t)(1 + x % 5); x /= 5; }
      if (S.solve(s, false).win) { bits[c] = '1'; w++; }
    }
    double t = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
    printf("%d %d %s\n", a, b, bits.c_str());
    fprintf(stderr, "n=%d tM=%d tO=%d vinti %ld/%d  memo %zu  %.1fs\n", n, a, b, w, total, S.memo.size(), t);
    fflush(stdout);
  }
}
