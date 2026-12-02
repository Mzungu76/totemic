// Valore di un singolo giro (morte improvvisa) dal totem allineato, in funzione degli effetti rimasti a chi inizia il giro (A) e all'altro (B).
#include "solver.hpp"
#include <cstdio>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]); int t0 = argc > 2 ? atoi(argv[2]) : 0;
  const char* nm[8] = {"SRP", "RP", "SP", "P", "SR", "R", "S", "-"}; // effetti RIMASTI (bit = usato)
  printf("n=%d t0=%d: riga = effetti rimasti a chi inizia il giro, colonna = effetti rimasti all'altro; A = vince chi inizia\n      ", n, t0);
  for (int b = 0; b < 8; b++) printf("%5s", nm[b]); printf("\n");
  Solver so; // una sola tabella: le chiavi includono l'inventario
  for (int a = 0; a < 8; a++) {
    printf("%5s ", nm[a]);
    for (int b = 0; b < 8; b++) { S s = initial(n, 1, 0, 0, a | b << 3); s.t0 = t0; uint32_t v = so.solve(s); printf("%5s", (v & 1) ? "A" : "b"); fflush(stdout); }
    printf("\n");
  }
  fprintf(stderr, "stati %zu\n", so.T.n);
}
