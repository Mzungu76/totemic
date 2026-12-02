// Variante principale con gioco perfetto (chi vince accorcia, chi perde allunga) e numero di mosse vincenti a ogni passo.
#include "solver.hpp"
#include <cstdio>
using namespace mk;
static const char* nm(const Move& m, char* b) {
  if (m.type == 0) snprintf(b, 32, "gira testa %d di %d", m.pos, m.steps);
  else if (m.type == 1) snprintf(b, 32, "SONNO su %d", m.pos);
  else if (m.type == 2) snprintf(b, 32, "RABBIA su %d", m.pos);
  else snprintf(b, 32, "PAURA %d->%d", m.pos, m.to);
  return b;
}
int main(int argc, char** argv) {
  int n = atoi(argv[1]), t = atoi(argv[2]);
  Solver so; so.full = true; S s = initial(n, t, 0, 0, g_invEnv);
  so.solve(s);
  std::vector<Move> mv;
  for (int ply = 0; ply < 400; ply++) {
    genMoves(s, mv);
    uint32_t v = so.solve(s); bool win = v & 1;
    int nw = 0; Move best{}; uint32_t bp = win ? 1u << 30 : 0;
    for (auto& m : mv) {
      uint32_t c = Solver::child(apply(s, m), &Solver::solve, &so);
      if (c & 1) nw++;
      uint32_t p = c >> 1;
      if (win ? ((c & 1) && p < bp) : (p > bp)) { bp = p; best = m; }
    }
    char b[32], ob[8]; for (int i = 0; i < n; i++) ob[i] = '0' + s.o[i]; ob[n] = 0;
    printf("%3d %c %s %s inv=%02o pts=%d-%d | mosse %2d, vincenti %2d | %s%s\n", ply + 1, 'A' + s.who, ob, s.op ? "apertura" : "classico", s.inv, s.pm, s.po, (int)mv.size(), nw, nm(best, b), win ? "" : "  (perde)");
    Out r = apply(s, best);
    if (r.lapEnd >= 0 || r.over) printf("    --- giro vinto da %c\n", (r.lapEnd == 1 || (r.over && r.prevWins)) ? 'A' + s.who : 'A' + 1 - s.who);
    if (r.over) break;
    s = r.s;
  }
}
