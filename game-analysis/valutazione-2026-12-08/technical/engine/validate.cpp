// Confronto tra il motore indipendente e il motore dell'app: legge le partite scritte da validation/dump.ts e,
// posizione per posizione, confronta le mosse legali e lo stato successivo (Lune, punteggio, Magie e spareggio compresi).
#include "makoka.hpp"
#include <cstdio>
#include <iostream>
#include <sstream>
#include <fstream>
#include <set>
using namespace mk;

struct AppS { int n, o[6], open, birds, fx, sl, an, tok[2], cur, pts[2], lap, over, winner; };
static bool parseS(const std::string& line, AppS& a) {
  std::istringstream is(line); std::string t; is >> t; if (t != "S") return false;
  is >> a.n; for (int i = 0; i < a.n; i++) is >> a.o[i];
  is >> a.open >> a.birds >> a.fx >> a.sl >> a.an >> a.tok[0] >> a.tok[1] >> a.cur >> a.pts[0] >> a.pts[1] >> a.lap >> a.over >> a.winner;
  return true;
}
static St toSt(const AppS& a) {
  St s; s.n = a.n; for (int i = 0; i < 6; i++) s.o[i] = i < a.n ? a.o[i] : 0;
  s.open = a.open; s.birds = a.birds; s.fx = a.fx; s.sl = a.sl; s.an = a.an; s.tM = a.tok[a.cur]; s.tO = a.tok[1 - a.cur]; s.volo = true;
  return s;
}

int main(int argc, char** argv) {
  int target = argc > 2 ? atoi(argv[2]) : 2;
  std::ifstream in(argv[1]);
  std::vector<std::string> L; std::string line;
  while (std::getline(in, line)) L.push_back(line);
  long positions = 0, moveSets = 0, bad = 0, skips = 0, stucks = 0, flies = 0, magics = 0, lunas = 0, wakeWins = 0;
  std::vector<Mv> mv;
  for (size_t i = 0; i < L.size(); i++) {
    if (L[i].rfind("S ", 0) != 0) continue;
    AppS a; parseS(L[i], a);
    if (a.over) continue;
    positions++;
    St s = toSt(a);
    // mosse legali
    if (i + 1 >= L.size() || L[i + 1].rfind("M ", 0) != 0) { printf("formato inatteso a riga %zu\n", i); return 2; }
    std::istringstream ms(L[i + 1]); std::string tag; int cnt; ms >> tag >> cnt;
    std::multiset<Mv> appMoves;
    for (int k = 0; k < cnt; k++) { int kk, x, y; ms >> kk >> x >> y; appMoves.insert({(uint8_t)kk, (uint8_t)x, (uint8_t)y}); }
    gen(s, mv);
    std::multiset<Mv> mine(mv.begin(), mv.end());
    moveSets++;
    if (mine != appMoves) {
      bad++;
      if (bad < 15) { printf("MOSSE DIVERSE riga %zu: %s\n app %zu, mio %zu\n", i, L[i].c_str(), appMoves.size(), mine.size());
        for (auto& m : appMoves) if (!mine.count(m)) printf("  solo app: %d %d %d\n", m.k, m.a, m.b);
        for (auto& m : mine) if (!appMoves.count(m)) printf("  solo mio: %d %d %d\n", m.k, m.a, m.b); }
      continue;
    }
    std::istringstream ps(L[i + 2]); int k, x, y; ps >> tag >> k >> x >> y;
    Mv m{(uint8_t)k, (uint8_t)x, (uint8_t)y};
    if (m.k == FLY) flies++;
    if (isMagic(m)) magics++;
    Next nx = apply(s, m);
    // stato atteso dopo la mossa, nel formato dell'app
    size_t j = i + 3; bool appSkip = false, appStuck = false;
    while (j < L.size() && L[j].rfind("S ", 0) != 0) { if (L[j][0] == 'K') appSkip = true; if (L[j][0] == 'T') appStuck = true; j++; }
    AppS b; parseS(L[j], b);
    if (appSkip != nx.skip || appStuck != nx.stuck) { bad++; if (bad < 15) printf("SALTO/BLOCCO diverso riga %zu\n", i); continue; }
    skips += nx.skip; stucks += nx.stuck;
    AppS e = a;
    int me = a.cur, other = 1 - a.cur;
    if (nx.res != 0) {
      lunas++;
      if (nx.res < 0) wakeWins++;
      int w = nx.res > 0 ? me : other;
      e.pts[w]++;
      e.tok[me] = nx.kMover; e.tok[other] = nx.kOther;
      if (e.pts[w] >= target) {
        e.over = 1; e.winner = w;
        // a partita finita l'app lascia il totem com'è: confronto solo esito e punteggio
        bool ok = b.over == 1 && b.winner == w && b.pts[0] == e.pts[0] && b.pts[1] == e.pts[1] && b.tok[0] == e.tok[0] && b.tok[1] == e.tok[1];
        if (!ok) { bad++; if (bad < 15) printf("FINE PARTITA diversa riga %zu\n", i); }
        continue;
      }
      bool refill = target == 2 && e.pts[0] == 1 && e.pts[1] == 1;
      if (refill) { e.tok[0] = std::min(3, e.tok[0] + 1); e.tok[1] = std::min(3, e.tok[1] + 1); }
      e.cur = 1 - w; e.lap++;
      for (int q = 0; q < a.n; q++) e.o[q] = 0;
      e.open = 1; e.birds = (1 << (a.n - 1)) | (1 << (a.n - 2)); e.fx = 0; e.sl = -1; e.an = -1;
    } else {
      const St& t = nx.s;
      int nm = nx.again ? me : other;
      e.cur = nm; for (int q = 0; q < a.n; q++) e.o[q] = t.o[q];
      e.open = t.open; e.birds = t.birds; e.fx = t.fx; e.sl = t.sl; e.an = t.an;
      e.tok[nm] = t.tM; e.tok[1 - nm] = t.tO;
    }
    bool same = e.cur == b.cur && e.open == b.open && e.birds == b.birds && e.fx == b.fx && e.sl == b.sl && e.an == b.an && e.tok[0] == b.tok[0] && e.tok[1] == b.tok[1] && e.pts[0] == b.pts[0] && e.pts[1] == b.pts[1] && e.lap == b.lap && e.over == b.over;
    for (int q = 0; q < a.n; q++) same = same && e.o[q] == b.o[q];
    if (!same) { bad++; if (bad < 15) printf("STATO DIVERSO dopo riga %zu (%s) mossa %s\n  app: %s\n", i, L[i].c_str(), mvStr(m).c_str(), L[j].c_str()); }
  }
  printf("posizioni %ld, insiemi di mosse confrontati %ld, discrepanze %ld | Lune %ld (vinte al risveglio %ld), salti %ld, blocchi da Rabbia %ld, voli %ld, Magie %ld\n",
         positions, moveSets, bad, lunas, wakeWins, skips, stucks, flies, magics);
  return bad ? 1 : 0;
}
