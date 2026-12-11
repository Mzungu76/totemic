// Controllo indipendente della variante Balzo (MAKOKA_VAR=balzo): partite casuali; a ogni mossa ricalcolo da zero, seguendo ogni animale
// per identità, quali Balzi sono permessi, e li confronto con quelli che offre il motore; poi controllo lo scambio dopo ogni Balzo.
#include "makoka.hpp"
#include <cstdio>
#include <random>
#include <set>
using namespace mk;
int main(int argc, char** argv) {
  if (!balzo()) { fprintf(stderr, "serve MAKOKA_VAR=balzo\n"); return 2; }
  const int G = argc > 1 ? atoi(argv[1]) : 3000;
  const bool salto = balzoSalto();
  long jumpsOver = 0;
  std::mt19937 rng(12345);
  long bad = 0, jumps = 0, offered = 0, swapsBird = 0, moves = 0;
  for (int n = 4; n <= 6; n++)
    for (int g = 0; g < G; g++) {
      St s = lunaStart(n, 3, 3);
      int id[6]; for (int i = 0; i < n; i++) id[i] = i;  // id[pos] = animale (n-2, n-1 = uccelli)
      std::set<int> used;                                 // animali che hanno balzato in questa Luna
      std::vector<Mv> mv;
      for (int ply = 0; ply < 400; ply++) {
        gen(s, mv);
        if (mv.empty()) break;
        // Balzi attesi
        std::set<std::pair<int, int>> want, got;
        if (!s.open)
          for (int i = 0; i < n; i++) {
            bool bird = id[i] >= n - 2;
            bool al = (i > 0 && s.o[i - 1] == s.o[i]) || (i < n - 1 && s.o[i + 1] == s.o[i]) || (i == 0 && s.o[0] == 0);
            if (bird || al || used.count(id[i]) || i == s.sl) continue;
            for (int d : {-1, 1}) {
              int j = i + d;
              if (salto) while (j >= 0 && j < n && id[j] < n - 2 && used.count(id[j])) j += d;  // scavalca gli animali bloccati
              if (j < 0 || j >= n) continue;
              if (s.an >= 0) {  // non deve chiudere un collegamento della testa arrabbiata (prima aperto, dopo chiuso)
                uint8_t o2[6]; memcpy(o2, s.o, 6); std::swap(o2[i], o2[j]);
                int a = s.an == i ? j : s.an == j ? i : s.an;  // dove finisce la testa arrabbiata
                auto closed = [&](const uint8_t* o, int l) { return l == 0 ? o[0] == 0 : o[l] == o[l - 1]; };
                bool bad2 = false;
                for (int l = a; l <= a + 1 && l < n; l++) {
                  if (!closed(o2, l)) continue;
                  // il collegamento l (tra l-1 e l) esisteva già tra le stesse due teste?
                  int x = l == 0 ? -1 : (l - 1 == i ? j : l - 1 == j ? i : l - 1), y = l == i ? j : l == j ? i : l;
                  bool before = l == 0 ? (y == 0 && s.o[0] == 0) : (std::abs(x - y) == 1 && s.o[x] == s.o[y]);
                  if (!before) bad2 = true;
                }
                if (bad2) continue;
              }
              want.insert({i, j});
            }
          }
        for (auto& m : mv) if (m.k == BLZ) got.insert({m.a, m.b});
        offered += got.size();
        if (want != got) { if (bad < 5) fprintf(stderr, "n=%d gioco %d mossa %d: Balzi attesi %zu, offerti %zu\n", n, g, ply, want.size(), got.size()); bad++; }
        // mossa casuale (un po' più spesso un Balzo, se c'è)
        Mv m = mv[rng() % mv.size()];
        if (!got.empty() && rng() % 3 == 0) { std::vector<Mv> b; for (auto& x : mv) if (x.k == BLZ) b.push_back(x); m = b[rng() % b.size()]; }
        Next nx = apply(s, m); moves++;
        if (m.k == BLZ) {
          jumps++; if (id[m.b] >= n - 2) swapsBird++; if (std::abs(m.a - m.b) > 1) jumpsOver++;
          if (salto && id[m.b] < n - 2 && used.count(id[m.b])) bad++;  // un animale bloccato non si sposta con un Balzo
          St e = nx.again ? nx.s : nx.s;  // (gli orientamenti non dipendono dal punto di vista)
          uint8_t o2[6]; memcpy(o2, s.o, 6); std::swap(o2[m.a], o2[m.b]);
          for (int k = 0; k < n; k++) if (e.o[k] != o2[k]) { bad++; break; }
          used.insert(id[m.a]);
          std::swap(id[m.a], id[m.b]);
          int bm = 0; for (int k = 0; k < n; k++) if (id[k] >= n - 2) bm |= 1 << k;
          if (bm != e.birds) bad++;
        } else if (m.k == FLY) {
          int ids[6]; shiftIds(n, m.a, m.b, ids); int id2[6]; for (int k = 0; k < n; k++) id2[k] = id[ids[k]]; memcpy(id, id2, sizeof id);
        }
        if (nx.res) {  // nuova Luna: tutti i Balzi tornano
          s = lunaStart(n, 3, 3); for (int i = 0; i < n; i++) id[i] = i; used.clear(); continue;
        }
        s = nx.s;
      }
    }
  printf("Balzo%s, controllo indipendente: %ld mosse, %ld Balzi offerti, %ld giocati (%ld scambi con un uccello, %ld scavalcando animali bloccati), errori %ld\n",
         salto ? " con scavalcamento" : "", moves, offered, jumps, swapsBird, jumpsOver, bad);
  return bad != 0;
}
