// Quante posizioni di gioco (dopo l'apertura, una Luna, senza Magie, con Volo e Balzo) si raggiungono partendo da un insieme di totem di
// chiusura? Confronto: tutti i totem (1..5 per testa) / al più 1 collegamento / nessun collegamento (teste vicine mai uguali).
// Uso: raggiungibili <n>
#include "engine.hpp"
#include <unordered_set>
#include <vector>
#include <string>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]);
  Rules R; R.target = 1; R.tokens = 0;
  int lim = 1; for (int i = 0; i < n; i++) lim *= 5;
  for (int maxl : {99, 1, 0}) {
    std::unordered_set<uint64_t> seen; seen.reserve(20000000);
    std::vector<St> st;
    int roots = 0;
    for (int c = 0; c < lim; c++) {
      St s = start(n, 0, R);
      int x = c; for (int i = 0; i < n; i++) { s.o[i] = (int8_t)(1 + x % 5); x /= 5; }
      int cl = 0; for (int i = 1; i < n; i++) cl += s.o[i] == s.o[i - 1];
      if (cl > maxl) continue;
      s.opening = false; roots++;
      for (int p = 0; p < 2; p++) { St t = s; t.cur = (int8_t)p; t.ply = 0; if (seen.insert(key(t)).second) st.push_back(t); }
    }
    while (!st.empty()) {
      St s = st.back(); st.pop_back();
      if (s.over || s.lapEnded) continue;
      Mv b[160]; int nm = moves(s, R, b);
      for (int i = 0; i < nm; i++) { St t = apply(s, b[i], R); if (t.over) continue; t.ply = 0; if (seen.insert(key(t)).second) st.push_back(t); }
    }
    printf("n=%d limite_collegamenti=%s totem_di_partenza=%d posizioni_raggiungibili=%zu\n", n, maxl == 99 ? "nessuno" : std::to_string(maxl).c_str(), roots, seen.size());
    fflush(stdout);
  }
}
