// Oracolo per il banco di prova TS: legge stati canonici, risponde con il valore esatto di ogni mossa legale.
#include "solver.hpp"
#include <iostream>
#include <sstream>
using namespace mk;
static std::string ms(const Move& m){ char b[40]; int steps = m.type==0? m.steps : m.type==1?0: m.type==2?-1:-2; snprintf(b,40,"%d,%d,%d,%d",m.type,m.pos,steps,m.type==3?m.to:-1); return b; }
int main(int argc, char** argv) {
  Solver so; so.full = true;
  { S s0 = initial(atoi(argv[1]), atoi(argv[2]), 0, 0, g_invEnv); so.solve(s0); }
  std::cout << "ready" << std::endl;
  std::string line; std::vector<Move> mv;
  while (std::getline(std::cin, line)) {
    std::istringstream is(line); int n, op, sl, an, inv, slm, t0, pm, po, tg; std::string o;
    is >> n >> o >> op >> sl >> an >> inv >> slm >> t0 >> pm >> po >> tg;
    S s; s.n = n; for (int i = 0; i < n; i++) s.o[i] = o[i] - '0'; s.op = op; s.sl = sl; s.an = an; s.inv = inv; s.slm = slm; s.t0 = t0; s.pm = pm; s.po = po; s.target = tg;
    uint32_t v = so.solve(s);
    genMoves(s, mv, false);
    std::cout << (v & 1);
    for (auto& m : mv) { uint32_t c = Solver::child(apply(s, m), &Solver::solve, &so); std::cout << ' ' << ms(m) << ':' << (c & 1) << ':' << (c >> 1); }
    std::cout << std::endl;
  }
}
