// 12/12: con la regola attuale (senza Magie, Scintilla), quanto è grande la «strategia d'apertura sempre uguale» di chi inizia?
// Repertorio minimo: chi inizia sceglie una mossa vincente per ogni sua posizione; deve rispondere a TUTTE le mosse dell'avversario
// fino alla chiusura. Conta le posizioni (distinte) in cui chi inizia deve sapere cosa fare, e le chiusure a cui arriva.
// Poi: partenze con ordine degli animali diverso (uccelli in posizioni diverse): cambia chi vince e quali prime mosse vincono?
// Uso: repertorio <n> <bits>
#include "solver.hpp"
#include <algorithm>
#include <map>
#include <set>
#include <string>
#include <unordered_map>
using namespace mk;
Rules R; Solver* S;
std::unordered_map<uint64_t, double> memo;
double cost(const St& s, int me) {  // righe (albero) da conoscere; s vinto per me
  if (!s.opening || s.over) return 0;
  uint64_t k = key(s); auto it = memo.find(k); if (it != memo.end()) return it->second;
  Mv b[160]; int nm = moves(s, R, b); double c;
  if (s.cur == me) { c = 1e300; for (int i = 0; i < nm; i++) if (S->moveWins(s, b[i])) c = std::min(c, 1 + cost(apply(s, b[i], R), me)); }
  else { c = 0; for (int i = 0; i < nm; i++) c += cost(apply(s, b[i], R), me); }
  return memo[k] = c;
}
std::set<uint64_t> mine, clos;
void walk(const St& s, int me) {  // posizioni distinte della strategia scelta
  if (s.over) return;
  if (!s.opening) { clos.insert(key(s)); return; }
  Mv b[160]; int nm = moves(s, R, b);
  if (s.cur == me) {
    if (!mine.insert(key(s)).second) return;
    double bc = 1e300; int bi = -1;
    for (int i = 0; i < nm; i++) if (S->moveWins(s, b[i])) { double c = cost(apply(s, b[i], R), me); if (c < bc) { bc = c; bi = i; } }
    walk(apply(s, b[bi], R), me);
  } else for (int i = 0; i < nm; i++) walk(apply(s, b[i], R), me);
}
int main(int argc, char** argv) {
  int n = atoi(argv[1]); R.target = 1; R.tokens = 0;
  S = new Solver(R, atoi(argv[2]));
  St s0 = start(n, 0, R);
  int me = S->win(s0) ? 0 : 1;
  printf("REPERTORIO,n%d,vince,%s,righe,%.0f,posizioni_da_sapere,", n, me == 0 ? "inizia" : "secondo", me == 0 ? cost(s0, 0) : -1.0);
  if (me == 0) { walk(s0, 0); printf("%zu,chiusure_raggiunte,%zu\n", mine.size(), clos.size()); } else printf("-\n");
  // partenze diverse: ogni disposizione degli animali
  int p[6]; for (int i = 0; i < n; i++) p[i] = i;
  std::map<std::string, int> firsts; int wins = 0, tot = 0; std::set<std::string> pat;
  do {
    { std::string b; for (int i = 0; i < n; i++) b += p[i] >= n - 2 ? 'U' : 'a'; if (!pat.insert(b).second) continue; }  // a 4 teste conta solo dove stanno gli uccelli
    St s = start(n, 0, R); for (int i = 0; i < n; i++) s.perm[i] = (int8_t)p[i];
    bool w = S->win(s); tot++; wins += w;
    Mv b[160]; int nm = moves(s, R, b); std::string f;
    for (int i = 0; i < nm; i++) if (S->moveWins(s, b[i])) f += mvStr(b[i]) + " ";
    std::string birds; for (int i = 0; i < n; i++) birds += p[i] >= n - 2 ? 'U' : 'a';
    printf("PARTENZA,n%d,%s,%s,%s\n", n, birds.c_str(), w ? "inizia" : "secondo", f.c_str());
    firsts[f]++;
  } while (std::next_permutation(p, p + n));
  printf("RIASSUNTO,n%d,posizioni_degli_uccelli,%d,vince_chi_inizia,%d,insiemi_di_prime_mosse_diversi,%zu\n", n, tot, wins, firsts.size());
}
