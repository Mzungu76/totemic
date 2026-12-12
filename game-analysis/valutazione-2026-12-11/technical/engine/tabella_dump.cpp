// Tabella completa di una Luna senza Magie, per i bot dell'app (12/12/2026). Per ogni posizione dopo l'apertura un bit: chi muove vince la
// Luna con gioco perfetto. Indice = ((rango(perm) * 2^(n-2) + balzati) * 6^n + somma o[i]*6^i), i = 0 la testa più bassa; perm[i] = animale
// in posizione i (uccelli = n-2, n-1), rango lessicografico; balzati = maschera degli animali di terra (0..n-3) che hanno già balzato.
// Il valore non dipende da chi muove (Lune indipendenti, niente Magie). Totem completo (tutto 0): bit 0, non si usa.
// Uso: tabella_dump <n> <bits> <file.bin> (SCIOLTO=1: variante libera)
#include "solver.hpp"
#include <algorithm>
#include <string>
#include <vector>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]), bits = atoi(argv[2]);
  Rules R; R.target = 1; R.tokens = 0;
  if (getenv("SCIOLTO") && atoi(getenv("SCIOLTO"))) R.shiftAligned = true;
  Solver S(R, bits);
  int p6 = 1; for (int i = 0; i < n; i++) p6 *= 6;
  int land = 1 << (n - 2);
  std::vector<int> perm(n); for (int i = 0; i < n; i++) perm[i] = i;
  long nperm = 0; { std::vector<int> q = perm; do nperm++; while (std::next_permutation(q.begin(), q.end())); }
  long total = nperm * land * p6;
  std::vector<uint8_t> out((total + 7) / 8, 0);
  long idx = 0, wins = 0;
  do {
    for (int jm = 0; jm < land; jm++)
      for (int c = 0; c < p6; c++, idx++) {
        St s = start(n, 0, R); s.opening = false;
        int x = c, zero = 1;
        for (int i = 0; i < n; i++) { s.o[i] = (int8_t)(x % 6); x /= 6; zero &= s.o[i] == 0; s.perm[i] = (int8_t)perm[i]; }
        s.jumped = (uint8_t)jm;
        if (zero) continue;
        if (S.win(s)) { out[idx >> 3] |= (uint8_t)(1 << (idx & 7)); wins++; }
      }
  } while (std::next_permutation(perm.begin(), perm.end()));
  FILE* f = fopen(argv[3], "wb"); fwrite(out.data(), 1, out.size(), f); fclose(f);
  // tabelle ristrette per l'app (finali con al più K collegamenti aperti), nell'ordine di `endgameIndex` (senzaEndgame.ts)
  for (int K = 2; K <= 4; K++) {
    std::vector<int> rank(p6, -1); int T = 0;
    for (int c = 0; c < p6; c++) {
      int x = c, o[6]; for (int i = 0; i < n; i++) { o[i] = x % 6; x /= 6; }
      int k = o[0] != 0; for (int i = 0; i + 1 < n; i++) k += o[i] != o[i + 1];
      if (k <= K) rank[c] = T++;
    }
    long tot = nperm * land * T;
    std::vector<uint8_t> sub((tot + 7) / 8, 0);
    for (long pj = 0; pj < nperm * land; pj++)
      for (int c = 0; c < p6; c++) if (rank[c] >= 0) {
        long i = pj * p6 + c, j = pj * T + rank[c];
        if (out[i >> 3] >> (i & 7) & 1) sub[j >> 3] |= (uint8_t)(1 << (j & 7));
      }
    std::string name = std::string(argv[3]) + ".finali" + std::to_string(K);
    FILE* g = fopen(name.c_str(), "wb"); fwrite(sub.data(), 1, sub.size(), g); fclose(g);
  }
  fprintf(stderr, "n=%d posizioni %ld vinte da chi muove %ld (%.4f) nodi %ld\n", n, total, wins, (double)wins / total, S.nodes);
}
