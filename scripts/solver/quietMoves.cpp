// Mossa vincente delle posizioni quiete vinte in cui nessuna rotazione vince (serve una Magia o un volo): sono poche (2–4% delle vinte,
// valutazione del 08/12/2026) ma a 6 teste il calcolo esatto del Maestro non le risolve nel tempo di una mossa (misure del 09/12/2026).
// Stessi blocchi di quietTable (0–15 Luna, 16 prima Luna della Tre Lune, 17–48 seconda); motore della valutazione senza modifiche.
// Uso: quietMoves <teste> [primo blocco] [ultimo blocco] -> righe «blocco c k a b» (c = Σ o[i]·6^i; mossa come nel motore: k 2 Sonno,
// 3 Rabbia, 4 volo; a, b come in Mv)
#include "../../game-analysis/valutazione-2026-12-08/technical/engine/solver.hpp"
#include <chrono>
#include <cstring>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]);
  int from = argc > 2 ? atoi(argv[2]) : 0, to = argc > 3 ? atoi(argv[3]) : 48;
  int total = 1; for (int i = 0; i < n; i++) total *= 6;
  auto t0 = std::chrono::steady_clock::now();
  auto secs = [&] { return std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(); };
  bool V3[4][4], V2[4][4];
  for (int a = 0; a < 4; a++) for (int b = 0; b < 4; b++) { V3[a][b] = a >= b; V2[a][b] = (b == 0 && a >= 1) || (a == 3 && b == 1); }
  for (int block = from; block <= to && block <= 48; block++) {
    Ctx ctx; bool A; int a, b;
    if (block < 16) { ctx = LUNA; A = false; a = block / 4; b = block % 4; }
    else if (block == 16) { ctx = L1; A = true; a = 3; b = 3; }
    else { int r = block - 17; ctx = L2; A = r >= 16; a = (r % 16) / 4; b = r % 4; }
    Solver S; S.ctx = ctx; S.fast = true; S.collect = false; memcpy(S.V3, V3, sizeof V3); memcpy(S.V2, V2, sizeof V2);
    long special = 0, won = 0;
    for (int c = 1; c < total; c++) {
      St s = lunaStart(n, a, b, true); s.open = false;
      int x = c; for (int i = 0; i < n; i++) { s.o[i] = (uint8_t)(x % 6); x /= 6; }
      if (!S.solve(s, A).win) continue;
      won++;
      std::vector<Mv> mv = S.moves(s, A);
      bool rot = false;
      for (const Mv& m : mv) if (m.k == ROT && S.evalMove(s, m, A).win) { rot = true; break; }
      if (rot) continue;
      for (int pass = 0; pass < 2; pass++)  // prima i voli, poi le Magie
        for (const Mv& m : mv) {
          if (m.k == ROT || (pass == 0) != (m.k == FLY)) continue;
          if (S.evalMove(s, m, A).win) { printf("%d %d %d %d %d\n", block, c, m.k, m.a, m.b); special++; pass = 2; break; }
        }
    }
    fflush(stdout);
    fprintf(stderr, "n=%d blocco %d: vinte %ld, senza rotazione vincente %ld, %.0fs\n", n, block, won, special, secs());
  }
}
