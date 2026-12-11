// Come si arriva ai collegamenti finali? Per ogni Luna e per K = 4, 3, 2 collegamenti aperti: la PRIMA posizione (dopo l'apertura) con K collegamenti
// aperti, e chi muove lì è: A = in vantaggio (una mossa senza Magia vince), B = vince solo con una Magia, C = perso comunque (valore esatto, 4 teste,
// della partita nella Tre Lune). Poi: chi muove ha giocato una Magia? ha vinto la Luna? E, da K = 2 in poi, il vincitore della Luna ha giocato Magie?
// Uso: finale <file partite> [<file partite> ...]  (una riga per file e per K)
#include "agents.hpp"
#include <fstream>
#include <sstream>
using namespace mk;
int main(int argc, char** argv) {
  const int n = 4; Oracle O(n); O.build();
  printf("file,K,lune,A,B,C,A_magia,B_magia,C_magia,A_luna,B_luna,C_luna,lune_con_k2,vincitore_magia_dopo_k2\n");
  std::vector<Mv> v;
  for (int f = 1; f < argc; f++) {
    std::ifstream in(argv[f]); std::string fname = argv[f]; fname = fname.substr(fname.find_last_of('/') + 1);
    long cnt[5][3] = {}, mg[5][3] = {}, wn[5][3] = {}, nL[5] = {}, withK2 = 0, winMagAfter = 0, bad = 0, games = 0;
    std::string line;
    while (std::getline(in, line)) {
      if (line.empty() || line[0] != '#') continue;
      std::istringstream hs(line.substr(0, line.find(" : "))); std::string tok; int nn = 0, starter = 0;
      while (hs >> tok) { if (tok.rfind("n=", 0) == 0) nn = std::stoi(tok.substr(2)); else if (tok.rfind("starter=", 0) == 0) starter = tok.substr(8) == "A" ? 0 : 1; }
      if (nn != n) continue;
      std::istringstream ms(line.substr(line.find(" : ") + 3));
      std::vector<std::vector<std::string>> lunas(1); std::vector<int> recW;
      while (ms >> tok) { if (tok == "(salta)") continue; if (tok[0] == '|') { recW.push_back(std::stoi(tok.substr(1))); lunas.emplace_back(); continue; } lunas.back().push_back(tok); }
      lunas.pop_back();
      const int target = (int)recW.size() == 1 ? 1 : 2;
      int tk[2] = {tokFull(n), tokFull(n)}, pts[2] = {0, 0}, lunaStarter = starter; bool good = true;
      games++;
      struct Rec { int K, cls, mover; bool mag; };
      for (size_t L = 0; L < lunas.size() && good; L++) {
        int cur = lunaStarter; St s = lunaStart(n, tk[cur], tk[1 - cur]); int w = -1;
        bool seen[5] = {}; std::vector<Rec> recs; bool afterK2 = false; bool magAfter[2] = {false, false};
        for (auto& t : lunas[L]) {
          gen(s, v);
          const Mv* m = nullptr; for (auto& x : v) if (mvStr(x) == t) { m = &x; break; }
          if (!m) { good = false; break; }
          if (!s.open) {
            int kOpen = 0; for (int l = 0; l < s.n; l++) kOpen += !linkClosed(s.o, l);
            if (kOpen >= 2 && kOpen <= 4 && !seen[kOpen]) {
              seen[kOpen] = true;
              bool winNon = false, winMag = false;
              MatchInfo mi{(int)L + 1, pts[cur], pts[1 - cur], target}; bool A; Solver& S = O.ctxSolver(mi, A);
              for (auto& x : v) { bool wv = S.evalMove(s, x, A).win; if (isMagic(x)) winMag |= wv; else winNon |= wv; }
              recs.push_back({kOpen, winNon ? 0 : winMag ? 1 : 2, cur, isMagic(*m)});
              if (kOpen == 2) afterK2 = true;
            }
            if (afterK2 && isMagic(*m)) magAfter[cur] = true;
          }
          Next nx = apply(s, *m);
          if (nx.res) { w = nx.res > 0 ? cur : 1 - cur; tk[cur] = nx.kMover; tk[1 - cur] = nx.kOther; break; }
          if (!nx.again) cur = 1 - cur;
          s = nx.s;
        }
        if (!good || w < 0 || (w == starter ? 0 : 1) != recW[L]) { good = false; break; }
        for (auto& r : recs) { nL[r.K]++; cnt[r.K][r.cls]++; mg[r.K][r.cls] += r.mag; wn[r.K][r.cls] += (w == r.mover); }
        if (seen[2]) { withK2++; winMagAfter += magAfter[w]; }
        pts[w]++;
        if (target == 2 && pts[0] == 1 && pts[1] == 1) { tk[0] = tokRecharge(tk[0]); tk[1] = tokRecharge(tk[1]); }
        lunaStarter = 1 - w;
      }
      if (!good) bad++;
    }
    for (int K = 4; K >= 2; K--)
      printf("%s,%d,%ld,%ld,%ld,%ld,%ld,%ld,%ld,%ld,%ld,%ld,%ld,%ld\n", fname.c_str(), K, nL[K], cnt[K][0], cnt[K][1], cnt[K][2], mg[K][0], mg[K][1], mg[K][2], wn[K][0], wn[K][1], wn[K][2], withK2, winMagAfter);
    if (bad) fprintf(stderr, "%s: %ld partite scartate\n", fname.c_str(), bad);
  }
  return 0;
}
