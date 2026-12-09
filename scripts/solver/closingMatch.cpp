// Come closingTable, ma con l'esito della Tre Lune (contesti del solutore della valutazione): L1 = prima Luna (Magie 3 e 3),
// L2 = seconda Luna (A = chi muove dopo la chiusura è in vantaggio 1-0, oppure no), terza = LUNA (già in closingTable).
// Uso: closingMatch <teste>  -> righe "ctx A tM tO bit…" (ctx 1 = prima Luna, 2 = seconda)
#include "../../game-analysis/valutazione-2026-12-08/technical/engine/solver.hpp"
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]);
  int total = 1; for (int i = 0; i < n; i++) total *= 5;
  Solver S3; S3.ctx = LUNA; S3.fast = true; S3.collect = false;
  for (int a = 0; a <= 3; a++) for (int b = 0; b <= 3; b++) S3.V3[a][b] = S3.solve(lunaStart(n, a, b), false).win;
  S3.memo = HashMap(10);
  Solver S2; S2.ctx = L2; S2.fast = true; S2.collect = false; memcpy(S2.V3, S3.V3, sizeof S3.V3);
  for (int a = 0; a <= 3; a++) for (int b = 0; b <= 3; b++) S2.V2[a][b] = S2.solve(lunaStart(n, a, b), false).win;
  fprintf(stderr, "V2/V3 pronte\n");
  auto run = [&](Solver& S, int ctx, bool A, int a, int b) {
    std::string bits(total, '0');
    for (int c = 0; c < total; c++) {
      St s = lunaStart(n, a, b); s.open = false;
      int x = c; for (int i = 0; i < n; i++) { s.o[i] = (uint8_t)(1 + x % 5); x /= 5; }
      if (S.solve(s, A).win) bits[c] = '1';
    }
    printf("%d %d %d %d %s\n", ctx, (int)A, a, b, bits.c_str()); fflush(stdout);
  };
  { Solver S1; S1.ctx = L1; S1.fast = true; S1.collect = false; memcpy(S1.V3, S3.V3, sizeof S3.V3); memcpy(S1.V2, S2.V2, sizeof S2.V2); run(S1, 1, true, 3, 3); }
  for (int a = 0; a <= 3; a++) for (int b = 0; b <= 3; b++) for (int A = 0; A <= 1; A++) {
    S2.memo = HashMap(16); run(S2, 2, A, a, b); fprintf(stderr, "L2 %d %d A=%d\n", a, b, A);
  }
}
