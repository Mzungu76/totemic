#include "solver.hpp"
#include <fstream>
#include <sstream>
#include <iostream>
using namespace mk;
int main(int, char** argv) {
  std::ifstream f(argv[1]); std::string line; long ok = 0, bad = 0, pOk = 0;
  Solver so; so.full = true;
  while (std::getline(f, line)) {
    std::istringstream is(line); std::string tag, o, arrow; int n, op, sl, an, inv, slm, t0, pm, po, tg, who, w, pl;
    is >> tag >> n >> o >> op >> sl >> an >> inv >> slm >> t0 >> pm >> po >> tg >> who >> arrow >> w >> pl;
    S s; s.n = n; for (int i = 0; i < n; i++) s.o[i] = o[i] - '0'; s.op = 0; s.sl = sl; s.an = an; s.inv = inv; s.slm = slm; s.t0 = t0; s.target = 1;
    uint32_t v = so.solve(s);
    if (int(v & 1) == w) ok++; else { bad++; if (bad < 5) std::cerr << line << " mio " << (v & 1) << "\n"; }
    if (int(v >> 1) == pl) pOk++;
  }
  printf("esiti uguali %ld, diversi %ld; mezzi turni uguali %ld\n", ok, bad, pOk);
}
