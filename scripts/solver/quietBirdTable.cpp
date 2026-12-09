// Valore esatto delle posizioni quiete della prima Luna della Tre Lune con gli uccelli non più al posto di partenza (qualcuno ha già
// volato): nessuno che dorme o è arrabbiato, nessuna Magia (3, 3) o una Magia ricevuta (`fx` con un bit; Magie (3, 2) o (2, 3)). A 6 teste
// il bot di prima vola presto e da lì il calcolo esatto del Maestro non finiva in tempo (misure del 09/12/2026). Motore della valutazione
// del 08/12/2026 senza modifiche; V2 e V3 come quietTable.
// Uso: quietBirdTable <teste> [primo blocco] [ultimo blocco] -> righe «birds fx tM tO bit…» (bit di indice Σ o[i]·6^i, 1 = chi muove vince)
// Blocchi in ordine: per ogni maschera degli uccelli (2 bit, non le due posizioni in cima) crescente: fx 0 con (3, 3), poi fx con un bit
// crescente × (3, 2), (2, 3).
#include "../../game-analysis/valutazione-2026-12-08/technical/engine/solver.hpp"
#include <chrono>
#include <cstring>
#include <vector>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]);
  int total = 1; for (int i = 0; i < n; i++) total *= 6;
  struct B { int birds, fx, a, b; };
  std::vector<B> blocks;
  int top = (1 << (n - 1)) | (1 << (n - 2));
  for (int bd = 0; bd < (1 << n); bd++) {
    if (__builtin_popcount(bd) != 2 || bd == top) continue;
    blocks.push_back({bd, 0, 3, 3});
    for (int fx = 1; fx < (1 << n); fx <<= 1) { blocks.push_back({bd, fx, 3, 2}); blocks.push_back({bd, fx, 2, 3}); }
  }
  int from = argc > 2 ? atoi(argv[2]) : 0, to = argc > 3 ? atoi(argv[3]) : (int)blocks.size() - 1;
  auto t0 = std::chrono::steady_clock::now();
  auto secs = [&] { return std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(); };
  bool V3[4][4], V2[4][4];
  for (int a = 0; a < 4; a++) for (int b = 0; b < 4; b++) { V3[a][b] = a >= b; V2[a][b] = (b == 0 && a >= 1) || (a == 3 && b == 1); }
  for (int bi = from; bi <= to && bi < (int)blocks.size(); bi++) {
    B bl = blocks[bi];
    Solver S; S.ctx = L1; S.fast = true; S.collect = false; memcpy(S.V3, V3, sizeof V3); memcpy(S.V2, V2, sizeof V2);
    std::string bits(total, '0'); long w = 0;
    for (int c = 1; c < total; c++) {
      St s = lunaStart(n, bl.a, bl.b, true); s.open = false; s.fx = (uint8_t)bl.fx; s.birds = (uint8_t)bl.birds;
      int x = c; for (int i = 0; i < n; i++) { s.o[i] = (uint8_t)(x % 6); x /= 6; }
      if (S.solve(s, true).win) { bits[c] = '1'; w++; }
    }
    printf("%d %d %d %d %s\n", bl.birds, bl.fx, bl.a, bl.b, bits.c_str()); fflush(stdout);
    fprintf(stderr, "n=%d blocco %d uccelli=%d fx=%d %d,%d vinte %ld/%d memo %zu %.0fs\n", n, bi, bl.birds, bl.fx, bl.a, bl.b, w, total - 1, S.memo.size(), secs());
  }
}
