// 12/12: com'è fatta l'apertura con la regola attuale e con «chi chiude l'apertura muove ancora» (senza Magie, Scintilla).
// Per ogni posizione d'apertura raggiungibile: vince chi muove? quante mosse vincenti? chiudere conviene?
// Uso: apertura_regola <n> <variante> (magie0 | magie0_chiude | base | base_chiude)
#include "solver.hpp"
#include <array>
#include <map>
#include <set>
#include <string>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]); std::string v = argv[2];
  Rules R; R.target = 1; R.tokens = 0;
  if (v.size() > 5 && v.compare(v.size() - 5, 5, "_link") == 0) { R.deny[0] |= D_OPEN_MAXLINK; R.deny[1] |= D_OPEN_MAXLINK; R.maxLink = n == 6 ? 2 : 1; v.resize(v.size() - 5); }
  if (v.size() > 9 && v.compare(v.size() - 9, 9, "_distinte") == 0) { R.deny[0] |= D_OPEN_REPEAT | D_OPEN_DISTINCT; R.deny[1] |= D_OPEN_REPEAT | D_OPEN_DISTINCT; v.resize(v.size() - 9); }
  if (v.size() > 6 && v.compare(v.size() - 6, 6, "_noall") == 0) { R.deny[0] |= D_OPEN_NOALIGN; R.deny[1] |= D_OPEN_NOALIGN; v.resize(v.size() - 6); }
  if (v.size() > 6 && v.compare(v.size() - 6, 6, "_fuoco") == 0) { R.deny[0] |= D_OPEN_REPEAT; R.deny[1] |= D_OPEN_REPEAT; v.resize(v.size() - 6); }
  if (v.size() > 7 && v.compare(v.size() - 7, 7, "_chiude") == 0) { R.closerStarts = true; v.resize(v.size() - 7); }
  if (v == "base") { R.volo = false; R.balzo = false; }
  Solver S(R, getenv("BITS") ? atoi(getenv("BITS")) : 26);
  std::set<uint64_t> seen; std::vector<St> st{start(n, 0, R)};
  // per numero di teste ancora davanti al Fuoco
  std::map<int, std::array<long, 8>> by; // pos, vinte_da_chi_muove, mosse, mosse_vincenti, una_sola, chiusura_possibile, chiusura_vince, vinte_dove_si_deve_chiudere
  while (!st.empty()) {
    St s = st.back(); st.pop_back();
    if (!s.opening || s.over) continue;
    uint64_t k = key(s); if (!seen.insert(k).second) continue;
    int left = 0; for (int i = 0; i < n; i++) left += s.o[i] == 0;
    Mv b[160]; int nm = moves(s, R, b), nw = 0; bool canClose = false, closeWins = false, otherWins = false;
    for (int i = 0; i < nm; i++) {
      St t = apply(s, b[i], R); bool wm = S.moveWins(s, b[i]);
      nw += wm;
      if (!t.opening) { canClose = true; closeWins |= wm; } else { otherWins |= wm; st.push_back(t); }
    }
    auto& a = by[left]; a[0]++; a[1] += nw > 0; a[2] += nm; a[3] += nw; a[4] += nw == 1; a[5] += canClose; a[6] += closeWins; a[7] += (nw > 0 && !otherWins);
  }
  printf("variante,teste_al_fuoco,posizioni,vince_chi_muove,mosse_medie,vincenti_medie_nelle_vinte,una_sola_vincente,chiusura_possibile,chiudere_vince,vinte_solo_chiudendo\n");
  for (auto& [l, a] : by)
    printf("%s,%d,%ld,%.4f,%.2f,%.2f,%.4f,%ld,%.4f,%ld\n", argv[2], l, a[0], (double)a[1] / a[0], (double)a[2] / a[0], a[1] ? (double)a[3] / a[1] : 0, a[1] ? (double)a[4] / a[1] : 0, a[5], a[5] ? (double)a[6] / a[5] : 0, a[7]);
}
