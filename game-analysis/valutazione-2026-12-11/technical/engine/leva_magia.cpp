// Variante «una Magia per partita»: quanto pesa avere la Magia? Per ogni totem a fine apertura (regola dal Fuoco con
// limite dei collegamenti) e per ogni combinazione di Magie (chi muove, avversario), chi muove vince la partita?
// Uso: leva_magia <n> <bits> [no2]. Contesti: ultima Luna (1-1) e prima Luna (0-0).
#include "solver.hpp"
#include <map>
#include <array>
#include <string>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]), bits = atoi(argv[2]);
  Rules R; R.target = 2; R.tokens = 1; R.refill = 0; R.noMagic2 = argc > 3;
  R.deny[0] = R.deny[1] = D_OPEN_REPEAT | D_OPEN_MAXLINK; R.maxLink = n >= 6 ? 2 : 1;
  Solver S(R, bits);
  int lim = 1; for (int i = 0; i < n; i++) lim *= 5;
  printf("contesto,legami_aperti,totem,vince_00,vince_10,vince_01,vince_11,magia_ribalta_10,magia_ribalta_01\n");
  for (int ctx = 0; ctx < 2; ctx++) {
    std::map<int, std::array<long, 7>> agg;
    for (int c = 0; c < lim; c++) {
      St s = start(n, 0, R);
      int x = c; for (int i = 0; i < n; i++) { s.o[i] = (int8_t)(1 + x % 5); x /= 5; }
      int cl = 0; for (int i = 1; i < n; i++) cl += s.o[i] == s.o[i - 1];
      if (cl > R.maxLink) continue;
      s.opening = false;
      s.pts[0] = s.pts[1] = (int8_t)(ctx == 0 ? 1 : 0);
      int op = 0; for (int i = 0; i < n; i++) op += s.o[i] != (i ? s.o[i - 1] : 0);
      bool v[4];
      for (int k = 0; k < 4; k++) { s.tok[0] = (int8_t)(k >> 1 & 1); s.tok[1] = (int8_t)(k & 1); v[k] = S.win(s); }
      auto& a = agg[op];
      a[0]++; a[1] += v[0]; a[2] += v[2]; a[3] += v[1]; a[4] += v[3]; a[5] += v[2] && !v[0]; a[6] += v[0] && !v[1];
    }
    for (auto& [op, a] : agg)
      printf("%s,%d,%ld,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f\n", ctx == 0 ? "ultima_luna_1-1" : "prima_luna_0-0", op, a[0], (double)a[1] / a[0], (double)a[2] / a[0],
             (double)a[3] / a[0], (double)a[4] / a[0], (double)a[5] / a[0], (double)a[6] / a[0]);
    fflush(stdout);
  }
  fprintf(stderr, "nodi %ld\n", S.nodes);
}
