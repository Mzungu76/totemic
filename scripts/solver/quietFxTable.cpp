// Valore esatto delle posizioni «quiete dopo una o due Magie» della prima Luna della Tre Lune: uccelli al loro posto di partenza, nessuno
// che dorme o è arrabbiato, `fx` = teste che hanno già ricevuto una Magia (1 o 2), Magie in mano coerenti (6 meno quelle usate, al più 3 a
// testa). Sono le posizioni in cui, a 6 teste, il calcolo esatto del Maestro non finiva in tempo (misure del 09/12/2026): di solito
// l'avversario usa una Magia nelle prime mosse. Usa il motore della valutazione del 08/12/2026 senza modificarlo; V2 e V3 come quietTable.
// Uso: quietFxTable <teste> [primo blocco] [ultimo blocco] -> righe «fx tM tO bit…», bit di indice Σ o[i]·6^i (1 = chi muove vince)
// Blocchi in ordine: fx con 1 bit crescente × (tM, tO) in {(3,2), (2,3)}, poi fx con 2 bit crescente × {(3,1), (2,2), (1,3)}.
#include "../../game-analysis/valutazione-2026-12-08/technical/engine/solver.hpp"
#include <chrono>
#include <cstring>
#include <vector>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]);
  int total = 1; for (int i = 0; i < n; i++) total *= 6;
  struct B { int fx, a, b; };
  std::vector<B> blocks;
  for (int pc = 1; pc <= 2; pc++)
    for (int fx = 1; fx < (1 << n); fx++) {
      if (__builtin_popcount(fx) != pc) continue;
      for (int a = 3; a >= 0; a--) { int b = 6 - pc - a; if (b >= 0 && b <= 3) blocks.push_back({fx, a, b}); }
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
      St s = lunaStart(n, bl.a, bl.b, true); s.open = false; s.fx = (uint8_t)bl.fx;
      int x = c; for (int i = 0; i < n; i++) { s.o[i] = (uint8_t)(x % 6); x /= 6; }
      if (S.solve(s, true).win) { bits[c] = '1'; w++; }
    }
    printf("%d %d %d %s\n", bl.fx, bl.a, bl.b, bits.c_str()); fflush(stdout);
    fprintf(stderr, "n=%d blocco %d fx=%d %d,%d vinte %ld/%d memo %zu %.0fs\n", n, bi, bl.fx, bl.a, bl.b, w, total - 1, S.memo.size(), secs());
  }
}
