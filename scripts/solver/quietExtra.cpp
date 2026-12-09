// Valori e mosse vincenti delle posizioni «quasi quiete» (dal 09/12/2026): nessuno che dorme o è arrabbiato, ma figure fissate o uccelli
// non più in cima. A 6 teste il Maestro perdeva incontri in posizioni vinte che il calcolo esatto risolve in 45–60 s.
// Famiglie (stesso ordine dei blocchi in `voloQuiet.ts`):
//   0 Luna sola (o terza Luna): per ogni maschera degli uccelli (2 bit) crescente, fx 0 o con un bit crescente (escluso uccelli in cima
//     con fx 0, che è la tabella quieta), Magie tM 0–3 × tO 0–3;
//   1 prima Luna della Tre Lune, figure fissate: i blocchi di quietFxTable;
//   2 prima Luna della Tre Lune, uccelli volati: i blocchi di quietBirdTable.
// Motore della valutazione del 08/12/2026 senza modifiche; V2 e V3 come quietTable.
// Uso: quietExtra <teste> <famiglia> [primo blocco] [ultimo blocco] -> righe «V blocco bit…» (bit di indice Σ o[i]·6^i, 1 = chi muove
// vince) e «M blocco c k a b» (mossa vincente delle posizioni vinte senza rotazione vincente: prima i voli, poi le Magie)
#include "../../game-analysis/valutazione-2026-12-08/technical/engine/solver.hpp"
#include <chrono>
#include <cstring>
#include <vector>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]), fam = atoi(argv[2]);
  int total = 1; for (int i = 0; i < n; i++) total *= 6;
  struct B { int birds, fx, a, b; };
  std::vector<B> blocks;
  int top = (1 << (n - 1)) | (1 << (n - 2));
  if (fam == 0) {
    for (int bd = 0; bd < (1 << n); bd++) {
      if (__builtin_popcount(bd) != 2) continue;
      for (int fx = 0; fx < (1 << n); fx = fx ? fx << 1 : 1) {
        if (bd == top && fx == 0) continue;
        for (int a = 0; a < 4; a++) for (int b = 0; b < 4; b++) blocks.push_back({bd, fx, a, b});
      }
    }
  } else if (fam == 1) {
    for (int pc = 1; pc <= 2; pc++)
      for (int fx = 1; fx < (1 << n); fx++) {
        if (__builtin_popcount(fx) != pc) continue;
        for (int a = 3; a >= 0; a--) { int b = 6 - pc - a; if (b >= 0 && b <= 3) blocks.push_back({top, fx, a, b}); }
      }
  } else {
    for (int bd = 0; bd < (1 << n); bd++) {
      if (__builtin_popcount(bd) != 2 || bd == top) continue;
      blocks.push_back({bd, 0, 3, 3});
      for (int fx = 1; fx < (1 << n); fx <<= 1) { blocks.push_back({bd, fx, 3, 2}); blocks.push_back({bd, fx, 2, 3}); }
    }
  }
  int from = argc > 3 ? atoi(argv[3]) : 0, to = argc > 4 ? atoi(argv[4]) : (int)blocks.size() - 1;
  if (from < 0) { printf("%zu\n", blocks.size()); return 0; }
  auto t0 = std::chrono::steady_clock::now();
  auto secs = [&] { return std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(); };
  bool V3[4][4], V2[4][4];
  for (int a = 0; a < 4; a++) for (int b = 0; b < 4; b++) { V3[a][b] = a >= b; V2[a][b] = (b == 0 && a >= 1) || (a == 3 && b == 1); }
  Ctx ctx = fam == 0 ? LUNA : L1; bool A = fam != 0;
  for (int bi = from; bi <= to && bi < (int)blocks.size(); bi++) {
    B bl = blocks[bi];
    Solver S; S.ctx = ctx; S.fast = true; S.collect = false; memcpy(S.V3, V3, sizeof V3); memcpy(S.V2, V2, sizeof V2);
    std::string bits(total, '0'); long w = 0, special = 0;
    std::string mv;
    for (int c = 1; c < total; c++) {
      St s = lunaStart(n, bl.a, bl.b, true); s.open = false; s.fx = (uint8_t)bl.fx; s.birds = (uint8_t)bl.birds;
      int x = c; for (int i = 0; i < n; i++) { s.o[i] = (uint8_t)(x % 6); x /= 6; }
      if (!S.solve(s, A).win) continue;
      bits[c] = '1'; w++;
      std::vector<Mv> ms = S.moves(s, A);
      bool rot = false;
      for (const Mv& m : ms) if (m.k == ROT && S.evalMove(s, m, A).win) { rot = true; break; }
      if (rot) continue;
      for (int pass = 0; pass < 2; pass++)
        for (const Mv& m : ms) {
          if (m.k == ROT || (pass == 0) != (m.k == FLY)) continue;
          if (S.evalMove(s, m, A).win) {
            char buf[64]; snprintf(buf, sizeof buf, "M %d %d %d %d %d\n", bi, c, m.k, m.a, m.b); mv += buf; special++; pass = 2; break;
          }
        }
    }
    printf("V %d %s\n%s", bi, bits.c_str(), mv.c_str()); fflush(stdout);
    fprintf(stderr, "n=%d fam=%d blocco %d/%zu uccelli=%d fx=%d %d,%d vinte %ld/%d speciali %ld memo %zu %.0fs\n", n, fam, bi, blocks.size(),
            bl.birds, bl.fx, bl.a, bl.b, w, total - 1, special, S.memo.size(), secs());
  }
}
