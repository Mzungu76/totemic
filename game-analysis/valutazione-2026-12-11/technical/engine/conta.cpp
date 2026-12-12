// Conta, per una Luna (Scintilla), le posizioni raggiungibili e il numero esatto di partite distinte (albero di gioco completo).
// Uso: conta <n> <variante: magie0|base|solovolo|solobalzo>
#include "engine.hpp"
#include <unordered_map>
#include <cstdio>
#include <cstring>
#include <cmath>
using namespace mk;
static Rules R;
static std::unordered_map<uint64_t, double> memo;
static long nOpen = 0, nAfter = 0;
static double maxDepth = 0, sumLen = 0;
// restituisce il numero di partite distinte a partire da s (s non terminale)
static double paths(const St& s) {
  uint64_t k = key(s);
  auto it = memo.find(k);
  if (it != memo.end()) return it->second;
  (s.opening ? nOpen : nAfter)++;
  Mv b[160]; int nm = moves(s, R, b);
  double c = 0;
  for (int i = 0; i < nm; i++) {
    St t = apply(s, b[i], R);
    c += (t.lapEnded || t.over) ? 1.0 : paths(t);
  }
  memo.emplace(k, c);
  return c;
}
int main(int argc, char** argv) {
  int n = atoi(argv[1]); std::string v = argv[2];
  R.target = 1; R.tokens = 0;
  if (v == "base") { R.volo = false; R.balzo = false; }
  else if (v == "solovolo") R.balzo = false;
  else if (v == "solobalzo") R.volo = false;
  memo.reserve(n >= 5 ? 60000000 : 2000000);
  St s = start(n, 0, R);
  double p = paths(s);
  printf("%d,%s,posizioni,%ld,apertura,%ld,dopo,%ld,partite_distinte,%.4g,log10,%.2f\n", n, v.c_str(), nOpen + nAfter, nOpen, nAfter, p, log10(p));
}
