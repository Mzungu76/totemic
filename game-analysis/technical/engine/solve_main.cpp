// Valore esatto della partita e tabella delle Lune in funzione di Magie e punteggio.
// Uso: ./solve n target tokens refill sleep rage winnerStarts [restr0 restr1]
//   es. ./solve 4 2 3 1 1 1 0          (regole attuali, Tre Lune, 4 teste)
#include <chrono>
#include <cstdio>
#include <cstdlib>

#include "solver.hpp"
using namespace mk;

int main(int argc, char** argv) {
  int n = atoi(argv[1]);
  Rules R;
  R.target = atoi(argv[2]);
  R.tokens = atoi(argv[3]);
  R.refill = atoi(argv[4]);
  R.sleep = atoi(argv[5]);
  R.rage = atoi(argv[6]);
  R.winnerStarts = atoi(argv[7]);
  uint32_t r0 = argc > 8 ? strtoul(argv[8], 0, 0) : 0, r1 = argc > 9 ? strtoul(argv[9], 0, 0) : 0;
  auto t0 = std::chrono::steady_clock::now();
  Solver S(R, n, r0, r1);
  printf("n=%d target=%d tokens=%d refill=%d sleep=%d rage=%d winnerStarts=%d restr=(%u,%u) tabella=%.0f MB\n", n, R.target, R.tokens, R.refill, R.sleep,
         R.rage, R.winnerStarts, r0, r1, S.size / 4.0 / 1e6);
  // radice: gioca per primo il giocatore 0 (eventualmente ristretto) oppure il giocatore 1
  for (int st = 0; st < 2; st++) {
    State s = initial(R, n, st);
    bool w = S.win(s);
    int p0wins = (st == 0) == w;
    printf("ROOT starter=%d: vince %s (giocatore 0 %s)\n", st, w ? "CHI INIZIA" : "CHI MUOVE PER SECONDO", p0wins ? "VINCE" : "PERDE");
  }
  if (!S.asym) {
    // tabella della Luna: chi inizia la Luna (con kM Magie, l'altro kO), al punteggio (pM, pO) dal suo punto di vista
    int ps[4][2] = {{0, 0}, {1, 0}, {0, 1}, {1, 1}};
    for (int pi = 0; pi < (R.target == 2 ? 4 : 1); pi++) {
      printf("LUNA punteggio di chi inizia %d-%d: righe = Magie di chi inizia, colonne = Magie dell'altro (W = chi inizia vince la PARTITA)\n", ps[pi][0], ps[pi][1]);
      for (int a = 0; a <= R.tokens; a++) {
        printf("  %d: ", a);
        for (int b = 0; b <= R.tokens; b++) {
          State s = initial(R, n, 0);
          s.tok[0] = a, s.tok[1] = b, s.pts[0] = ps[pi][0], s.pts[1] = ps[pi][1];
          s.lap = 1 + ps[pi][0] + ps[pi][1];
          printf("%c ", S.win(s) ? 'W' : '.');
        }
        printf("\n");
      }
    }
  }
  double sec = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
  printf("stati risolti %llu, tempo %.1f s\n", (unsigned long long)S.solvedCount, sec);
}
