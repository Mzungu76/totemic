// 12/12: con «chi chiude muove ancora» l'apertura è un gioco di conteggio? Confronta il valore esatto di ogni posizione d'apertura
// con un modello semplice: f = teste al Fuoco, h_i = scatti ancora disponibili (5 - rotazione) per ogni testa già girata.
// Regole del modello: muovi = togli 1..h_i da una testa girata, oppure gira una testa al Fuoco di k (f-1, nuova h = 5-k);
// chi si trova a muovere con f = 1 vince (chiude e sceglie la chiusura). Varianti: magie0_chiude, base_chiude.
#include "solver.hpp"
#include <algorithm>
#include <array>
#include <map>
#include <set>
#include <string>
#include <vector>
using namespace mk;
std::map<std::vector<int>, bool> memo;
bool model(int f, std::vector<int> h) {  // vince chi muove?
  if (f == 1) return true;
  std::sort(h.begin(), h.end()); std::vector<int> k = h; k.push_back(100 + f);
  auto it = memo.find(k); if (it != memo.end()) return it->second;
  bool w = false;
  for (size_t i = 0; i < h.size() && !w; i++) for (int t = 1; t <= h[i] && !w; t++) { auto g = h; g[i] -= t; if (!model(f, g)) w = true; }
  for (int t = 1; t <= 5 && !w; t++) { auto g = h; g.push_back(5 - t); if (!model(f - 1, g)) w = true; }
  return memo[k] = w;
}
int main(int argc, char** argv) {
  int n = atoi(argv[1]); std::string v = argv[2];
  Rules R; R.target = 1; R.tokens = 0;
  if (v.size() > 7 && v.compare(v.size() - 7, 7, "_chiude") == 0) { R.closerStarts = true; v.resize(v.size() - 7); }
  if (v == "base") { R.volo = false; R.balzo = false; }
  Solver S(R, 26);
  std::set<uint64_t> seen; std::vector<St> st{start(n, 0, R)};
  long tot = 0, agree = 0, nimAgree = 0, f2 = 0;
  while (!st.empty()) {
    St s = st.back(); st.pop_back();
    if (!s.opening || s.over) continue;
    if (!seen.insert(key(s)).second) continue;
    int f = 0; std::vector<int> h; int x = 0;
    for (int i = 0; i < n; i++) { if (s.o[i] == 0) f++; else { h.push_back(5 - s.o[i]); x ^= 5 - s.o[i]; } }
    bool w = S.win(s); tot++; agree += w == model(f, h);
    if (f == 2) { f2++; nimAgree += w == (x != 0); }
    Mv b[160]; int nm = moves(s, R, b);
    for (int i = 0; i < nm; i++) st.push_back(apply(s, b[i], R));
  }
  printf("%s,n%d,posizioni_apertura,%ld,modello_esatto,%ld,con_2_teste_al_fuoco,%ld,regola_xor,%ld\n", argv[2], n, tot, agree, f2, nimAgree);
}
