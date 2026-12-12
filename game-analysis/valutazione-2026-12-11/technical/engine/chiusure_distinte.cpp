// 12/12: regola «teste in posizioni tutte diverse» (a 6 teste una resta al Fuoco). Tutti i totem possibili a fine apertura:
// quanti sono, quanti vinti da chi muove dopo la chiusura. Uso: chiusure_distinte <n> <bits>
#include "solver.hpp"
#include <algorithm>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]); Rules R; R.target = 1; R.tokens = 0; Solver S(R, atoi(argv[2]));
  int v[6] = {0, 1, 2, 3, 4, 5}; long tot = 0, win = 0;
  // valori: n=4 -> 4 dei 5 valori in ogni ordine; n=5 -> permutazioni di 1..5; n=6 -> permutazioni di 0..5
  int lo = n == 6 ? 0 : 1;
  int pool[6], m = 0; for (int x = lo; x <= 5; x++) pool[m++] = x;
  std::sort(pool, pool + m);
  do {
    St s = start(n, 0, R); s.opening = false;
    for (int i = 0; i < n; i++) s.o[i] = (int8_t)pool[i];
    // a 4 teste: le permutazioni di 5 valori presi 4 a 4 compaiono 1 volta ciascuna (l'ultimo valore resta fuori)
    tot++; win += S.win(s);
  } while (std::next_permutation(pool, pool + m));
  if (n == 4) { tot /= 1; }
  printf("n%d,totem_di_chiusura,%ld,vince_chi_muove,%ld,%.4f\n", n, tot, win, (double)win / tot);
  (void)v;
}
