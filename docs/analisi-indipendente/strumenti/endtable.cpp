// Finale: tutte le posizioni del classico con k collegamenti aperti, raggruppate per «forma» (valori dei collegamenti aperti, dal basso).
// L'esito dipende solo dalla forma? Uso: endtable n k [inv|all]  (inv 63 = nessun effetto; all = tutte le 64 combinazioni di effetti)
#include "solver.hpp"
#include <map>
#include <string>
#include <cstdio>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]), k = atoi(argv[2]); std::string iv = argc > 3 ? argv[3] : "63";
  std::vector<int> invs; if (iv == "all") for (int i = 0; i < 64; i++) invs.push_back(i); else invs.push_back(atoi(iv.c_str()));
  Solver so;
  std::map<std::string, std::pair<int, int>> shape, shapeSz, shapeInv; // vince chi muove / totale
  long tot = 0, win = 0;
  int P = 1; for (int i = 0; i < n; i++) P *= 6;
  for (int inv : invs) for (int c = 0; c < P; c++) {
    S s = initial(n, 1, 0, 0, inv); s.t0 = 0; s.op = 0;
    int x = c; for (int i = 0; i < n; i++) { s.o[i] = x % 6; x /= 6; }
    if (allZero(s) || openLinks(s) != k) continue;
    bool w = so.solve(s) & 1;
    std::string sh, sz; int last = -1;
    for (int l = 0; l < n; l++) if (!linkClosed(s.o, l)) { sh += char('0' + m6((l ? s.o[l - 1] : 0) - s.o[l])); if (l) sz += char('0' + (l - (last < 0 ? 0 : last))); last = l; }
    sz += char('0' + (n - (last < 0 ? 0 : last)));
    auto& a = shape[sh]; a.first += w; a.second++;
    auto& b = shapeSz[sh + "|" + sz]; b.first += w; b.second++;
    auto& d = shapeInv[sh + "|" + std::to_string(inv)]; d.first += w; d.second++;
    tot++; win += w;
  }
  auto purity = [](std::map<std::string, std::pair<int, int>>& m) { long p = 0, t = 0; for (auto& [_, v] : m) { p += std::max(v.first, v.second - v.first); t += v.second; } return 100.0 * p / t; };
  printf("n=%d k=%d inv=%s CAP=%d: posizioni %ld (vince chi muove %.1f%%); forme %zu, purezza %.1f%%; forme+dimensioni dei gruppi %zu, purezza %.1f%%; forme+effetti %zu, purezza %.1f%%\n",
         n, k, iv.c_str(), g_cap, tot, 100.0 * win / tot, shape.size(), purity(shape), shapeSz.size(), purity(shapeSz), shapeInv.size(), purity(shapeInv));
  if (k == 2 && invs.size() == 1) {
    printf("  tabella (riga = collegamento basso, colonna = alto; V = vince chi muove, p = perde, ? = dipende)\n     ");
    for (int b = 1; b <= 5; b++) printf("%3d", b); printf("\n");
    for (int a = 1; a <= 5; a++) { printf("  %d  ", a); for (int b = 1; b <= 5; b++) { std::string sh{char('0' + a), char('0' + b)}; auto it = shape.find(sh); printf("%3s", it == shape.end() ? "." : it->second.first == it->second.second ? "V" : it->second.first == 0 ? "p" : "?"); } printf("\n"); }
  }
}
