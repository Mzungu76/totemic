// Valore esatto delle posizioni «quiete» dopo l'apertura: nessuna Magia ancora ricevuta in questa Luna, uccelli al loro posto di partenza,
// nessuno che dorme o è arrabbiato; Magie in mano = quelle di inizio Luna. Usa il motore della valutazione del 08/12/2026 senza modificarlo.
// Contesti come closingMatch: 0 = Luna (16 coppie di Magie), 1 = prima Luna della Tre Lune (3, 3), 2 = seconda Luna (A = chi muove è avanti).
// V2 e V3 sono quelle calcolate dalla valutazione (uguali a 4, 5 e 6 teste), scritte qui per non ricalcolarle.
// Uso: quietTable <teste> [luna|match] -> righe «ctx A tM tO bit…», bit di indice Σ o[i]·6^i (1 = chi muove vince; il totem tutto a 0 vale 0)
#include "../../game-analysis/valutazione-2026-12-08/technical/engine/solver.hpp"
#include <chrono>
#include <cstring>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]);
  const char* what = argc > 2 ? argv[2] : "all";
  int total = 1; for (int i = 0; i < n; i++) total *= 6;
  auto t0 = std::chrono::steady_clock::now();
  auto secs = [&] { return std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(); };
  bool V3[4][4], V2[4][4];
  for (int a = 0; a < 4; a++) for (int b = 0; b < 4; b++) { V3[a][b] = a >= b; V2[a][b] = (b == 0 && a >= 1) || (a == 3 && b == 1); }
  auto run = [&](Ctx ctx, int ctxId, bool A, int a, int b) {
    Solver S; S.ctx = ctx; S.fast = true; S.collect = false; memcpy(S.V3, V3, sizeof V3); memcpy(S.V2, V2, sizeof V2);
    std::string bits(total, '0'); long w = 0;
    for (int c = 1; c < total; c++) {
      St s = lunaStart(n, a, b, true); s.open = false;
      int x = c; for (int i = 0; i < n; i++) { s.o[i] = (uint8_t)(x % 6); x /= 6; }
      if (S.solve(s, A).win) { bits[c] = '1'; w++; }
    }
    printf("%d %d %d %d %s\n", ctxId, (int)A, a, b, bits.c_str()); fflush(stdout);
    fprintf(stderr, "n=%d ctx=%d A=%d %d,%d vinte %ld/%d memo %zu %.0fs\n", n, ctxId, (int)A, a, b, w, total - 1, S.memo.size(), secs());
  };
  if (strcmp(what, "match")) for (int a = 3; a >= 0; a--) for (int b = 3; b >= 0; b--) run(LUNA, 0, false, a, b);
  if (strcmp(what, "luna")) {
    run(L1, 1, true, 3, 3);
    for (int a = 3; a >= 0; a--) for (int b = 3; b >= 0; b--) for (int A = 0; A <= 1; A++) run(L2, 2, A, a, b);
  }
}
