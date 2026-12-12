// Analisi degli errori con l'oracolo esatto (n=4, Tre Lune): rigioca le partite di un archivio e, per ogni mossa, dice se chi muoveva
// era in posizione vinta e se la mossa scelta conservava la vittoria. Distingue apertura / dopo l'apertura e il tipo di mossa.
// Uso: errors <n> <target> <bits> archivio... ; stampa CSV per archivio e scrive le posizioni critiche (con scelta reale) su stdout.
#include "solver.hpp"
#include <fstream>
#include <iostream>
#include <map>
#include <array>
#include <sstream>
using namespace mk;

static bool parseMove(const St& s, const Rules& R, const std::string& w, Mv& out) {
  Mv b[160]; int n = moves(s, R, b);
  char k = w[0];
  int p = 0, a = 0;
  if (k == 'R') sscanf(w.c_str(), "R%d+%d", &p, &a);
  else if (k == 'S' || k == 'A') sscanf(w.c_str() + 1, "%d", &p);
  else sscanf(w.c_str() + 1, "%d>%d", &p, &a);
  if (k == 'R' && !s.opening) {  // normalizza alla testa più bassa del gruppo
    Group g[6]; int ng = groups(s, g);
    for (int q = 0; q < ng; q++) if (p >= g[q].lo && p <= g[q].hi && p != s.sleeper) p = g[q].lo;
  }
  for (int i = 0; i < n; i++) {
    const Mv& m = b[i];
    bool ok = (k == 'R' && m.k == ROT && m.pos == p && m.a == a) || (k == 'S' && m.k == SLEEP && m.pos == p) || (k == 'A' && m.k == RAGE && m.pos == p) ||
              (k == 'V' && m.k == VOLO && m.pos == p && m.a == a) || (k == 'B' && m.k == BALZO && m.pos == p && m.a == a);
    if (ok) { out = m; return true; }
  }
  return false;
}

int main(int argc, char** argv) {
  int n = atoi(argv[1]), target = atoi(argv[2]), bits = atoi(argv[3]);
  Rules R; R.target = target;
  if (const char* v = getenv("VARIANTE")) {  // aggiunta del 12/12: varianti senza Magie
    std::string w = v;
    if (w.size() > 7 && w.compare(w.size() - 7, 7, "_chiude") == 0) { R.closerStarts = true; w.resize(w.size() - 7); }
    if (w != "ufficiale") R.tokens = 0;
    if (w == "base") { R.volo = false; R.balzo = false; }
    else if (w == "solovolo") R.balzo = false;
    else if (w == "solobalzo") R.volo = false;
  }
  Solver S(R, bits);
  printf("archivio,agente,fase,mosse,in_vinta,errori,tasso_errore,critiche,scelte_medie,vincenti_medie\n");
  for (int f = 4; f < argc; f++) {
    std::ifstream in(argv[f]);
    std::string line;
    // per agente (A/B) e fase: mosse, mosse in posizione vinta, errori (vinta -> persa)
    std::map<std::string, std::array<double, 6>> acc;
    while (std::getline(in, line)) {
      if (line.empty() || line[0] != '#') continue;
      size_t c = line.find(" : ");
      std::string head = line.substr(0, c), body = line.substr(c + 3);
      bool aStarts = head.find("starter=A") != std::string::npos;
      std::string An = head.substr(head.find("A=") + 2); An = An.substr(0, An.find(' '));
      std::string Bn = head.substr(head.find("B=") + 2); Bn = Bn.substr(0, Bn.find(' '));
      St s = start(n, 0, R);
      std::istringstream is(body);
      std::string w;
      while (is >> w) {
        if (w[0] == '|' || w[0] == '~') continue;
        Mv m;
        if (!parseMove(s, R, w, m)) { fprintf(stderr, "mossa illegale %s in %s\n", w.c_str(), argv[f]); break; }
        bool isA = (s.cur == 0) == aStarts;
        Mv b[160]; int nm = moves(s, R, b), nw = 0;
        for (int i = 0; i < nm; i++) nw += S.moveWins(s, b[i]);
        bool won = nw > 0, keeps = S.moveWins(s, m);
        std::string ph = s.opening ? "apertura" : "dopo";
        for (std::string key : {(isA ? An : Bn) + "|" + ph, (isA ? An : Bn) + "|tutte"}) {
          auto& x = acc[key];
          x[0]++; x[1] += won; x[2] += (won && !keeps); x[3] += (nw > 0 && nw < nm); x[4] += nm; x[5] += nw;
        }
        s = apply(s, m, R);
        if (s.over) break;
      }
    }
    for (auto& [k, x] : acc) {
      std::string ag = k.substr(0, k.find('|')), ph = k.substr(k.find('|') + 1);
      printf("%s,%s,%s,%.0f,%.0f,%.0f,%.4f,%.0f,%.2f,%.2f\n", argv[f], ag.c_str(), ph.c_str(), x[0], x[1], x[2], x[1] ? x[2] / x[1] : 0, x[3], x[4] / x[0], x[5] / x[0]);
    }
    fflush(stdout);
  }
  fprintf(stderr, "nodi %ld tabella %zu\n", S.nodes, S.T.used);
}
