// Quando si giocano le Magie? Rigioca un archivio (regole ufficiali) e, per ogni Magia, conta i legami ancora aperti.
// Uso: magie_tempo <n> <target> archivio
#include "engine.hpp"
#include <fstream>
#include <sstream>
#include <map>
using namespace mk;
static bool parseMove(const St& s, const Rules& R, const std::string& w, Mv& out) {
  Mv b[160]; int n = moves(s, R, b); char k = w[0]; int p = 0, a = 0;
  if (k == 'R') sscanf(w.c_str(), "R%d+%d", &p, &a);
  else if (k == 'S' || k == 'A') sscanf(w.c_str() + 1, "%d", &p);
  else sscanf(w.c_str() + 1, "%d>%d", &p, &a);
  if (k == 'R' && !s.opening) { Group g[6]; int ng = groups(s, g);
    for (int q = 0; q < ng; q++) if (p >= g[q].lo && p <= g[q].hi && p != s.sleeper) p = g[q].lo; }
  for (int i = 0; i < n; i++) { const Mv& m = b[i];
    bool ok = (k == 'R' && m.k == ROT && m.pos == p && m.a == a) || (k == 'S' && m.k == SLEEP && m.pos == p) || (k == 'A' && m.k == RAGE && m.pos == p) ||
              (k == 'V' && m.k == VOLO && m.pos == p && m.a == a) || (k == 'B' && m.k == BALZO && m.pos == p && m.a == a);
    if (ok) { out = m; return true; } }
  return false;
}
int main(int argc, char** argv) {
  int n = atoi(argv[1]); Rules R; R.target = atoi(argv[2]);
  std::ifstream in(argv[3]); std::string line;
  std::map<int, long> magie, tutte;  // legami aperti -> conteggio
  while (std::getline(in, line)) {
    if (line.empty() || line[0] != '#') continue;
    std::string body = line.substr(line.find(" : ") + 3);
    St s = start(n, 0, R); std::istringstream is(body); std::string w;
    while (is >> w) {
      if (w[0] == '|' || w[0] == '~') continue;
      Mv m; if (!parseMove(s, R, w, m)) { fprintf(stderr, "illegale %s\n", w.c_str()); break; }
      if (!s.opening) {
        int open = 0; for (int l = 0; l < n; l++) open += !linkClosed(s.o, l);
        tutte[open]++; if (m.k == SLEEP || m.k == RAGE) magie[open]++;
      }
      s = apply(s, m, R); if (s.over) break;
    }
  }
  long tm = 0; for (auto& [k, v] : magie) tm += v;
  printf("legami_aperti,mosse,magie,quota_delle_magie,magie_per_100_mosse\n");
  for (auto& [k, v] : tutte) printf("%d,%ld,%ld,%.3f,%.1f\n", k, v, magie[k], (double)magie[k] / tm, 100.0 * magie[k] / v);
}
