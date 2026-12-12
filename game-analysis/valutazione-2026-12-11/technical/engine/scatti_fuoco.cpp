// 12/12: con la regola del Fuoco, girare di 5 scatti è una scelta migliore delle altre? Per ogni posizione d'apertura vinta
// per chi muove: quota di mosse vincenti per numero di scatti; e quante volte +5 è l'unica mossa vincente.
#include "solver.hpp"
#include <set>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]); Rules R; R.target = 1; R.tokens = 0; R.deny[0] = R.deny[1] = D_OPEN_REPEAT;
  Solver S(R, 28); std::set<uint64_t> seen; std::vector<St> st{start(n, 0, R)};
  long tot[6] = {0}, win[6] = {0}, won = 0, only5 = 0, no5 = 0, lost = 0, lost5 = 0;
  while (!st.empty()) {
    St s = st.back(); st.pop_back();
    if (!s.opening || s.over || !seen.insert(key(s)).second) continue;
    Mv b[160]; int nm = moves(s, R, b); bool any = false, w5 = false, wo = false;
    for (int i = 0; i < nm; i++) { bool w = S.moveWins(s, b[i]); tot[b[i].a]++; win[b[i].a] += w; any |= w; if (w) { if (b[i].a == 5) w5 = true; else wo = true; } st.push_back(apply(s, b[i], R)); }
    if (any) { won++; only5 += w5 && !wo; no5 += !w5; }
  }
  printf("n%d posizioni_vinte %ld: +5 unica vincente %ld, +5 mai vincente %ld\n", n, won, only5, no5);
  for (int k = 1; k <= 5; k++) printf("  +%d: vince %.1f%% delle volte che si gioca\n", k, 100.0 * win[k] / tot[k]);
}
