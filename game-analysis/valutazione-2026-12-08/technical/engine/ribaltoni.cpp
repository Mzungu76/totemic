// Ribaltoni nelle partite giocate (4 teste, con l'oracolo esatto: nella Tre Lune il valore è quello della partita, nella Scintilla della Luna).
// Una posizione è «svantaggiosa a due collegamenti» se mancano due collegamenti, chi muove ha una Magia giocabile e nessuna mossa
// senza Magia gli fa vincere (la partita, nella Tre Lune) con gioco perfetto. È «ribaltabile» se una Magia vince.
// Per ogni Luna e giocatore conta la PRIMA posizione svantaggiosa (un episodio): era ribaltabile? chi muoveva ha giocato una Magia
// (vincente o no)? ha poi vinto la Luna? e la partita? Uso: ribaltoni <file partite> [<file partite> ...]  (stampa una riga per file)
#include "agents.hpp"
#include <fstream>
#include <sstream>
using namespace mk;
int main(int argc, char** argv) {
  const int n = 4; Oracle O(n); O.build();
  printf("file,partite,episodi,ribaltabili,rib_magia_giocata,rib_magia_vincente,rib_luna_vinta,rib_partita_vinta,non_rib,non_rib_magia_giocata,non_rib_luna_vinta,non_rib_partita_vinta,posizioni_svantaggiose,posizioni_ribaltabili\n");
  std::vector<Mv> v;
  for (int f = 1; f < argc; f++) {
    std::ifstream in(argv[f]); std::string fname = argv[f]; fname = fname.substr(fname.find_last_of('/') + 1);
    long games = 0, ep = 0, rib = 0, ribMg = 0, ribMgW = 0, ribWon = 0, ribMatch = 0, non = 0, nonMg = 0, nonWon = 0, nonMatch = 0, pos = 0, posR = 0, bad = 0;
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
      std::vector<std::pair<int, int>> eps;  // (giocatore, 1 = ribaltabile / 2 = no) per assegnare l'esito della partita alla fine
      for (size_t L = 0; L < lunas.size() && good; L++) {
        int cur = lunaStarter; St s = lunaStart(n, tk[cur], tk[1 - cur]); int w = -1;
        int epKind[2] = {0, 0};  // 0 = nessun episodio, 1 = ribaltabile, 2 = non ribaltabile
        bool epMg[2] = {false, false}, epMgW[2] = {false, false};
        for (auto& t : lunas[L]) {
          gen(s, v);
          const Mv* m = nullptr; for (auto& x : v) if (mvStr(x) == t) { m = &x; break; }
          if (!m) { good = false; break; }
          if (!s.open) {
            int kOpen = 0; for (int l = 0; l < s.n; l++) kOpen += !linkClosed(s.o, l);
            bool hasM = false; for (auto& x : v) hasM |= isMagic(x);
            if (kOpen == 2 && hasM) {
              bool winNon = false, winMag = false;
              MatchInfo mi{(int)L + 1, pts[cur], pts[1 - cur], target}; bool A; Solver& S = O.ctxSolver(mi, A);
              for (auto& x : v) { bool wv = S.evalMove(s, x, A).win; if (isMagic(x)) winMag |= wv; else winNon |= wv; }
              if (!winNon) {
                pos++; posR += winMag;
                if (!epKind[cur]) { epKind[cur] = winMag ? 1 : 2; epMg[cur] = isMagic(*m); epMgW[cur] = isMagic(*m) && S.evalMove(s, *m, A).win; }
              }
            }
          }
          Next nx = apply(s, *m);
          if (nx.res) { w = nx.res > 0 ? cur : 1 - cur; tk[cur] = nx.kMover; tk[1 - cur] = nx.kOther; break; }
          if (!nx.again) cur = 1 - cur;
          s = nx.s;
        }
        if (!good || w < 0 || (w == starter ? 0 : 1) != recW[L]) { good = false; break; }
        for (int p = 0; p < 2; p++) {
          if (!epKind[p]) continue;
          ep++; eps.push_back({p, epKind[p]});
          if (epKind[p] == 1) { rib++; ribMg += epMg[p]; ribMgW += epMgW[p]; ribWon += (w == p); }
          else { non++; nonMg += epMg[p]; nonWon += (w == p); }
        }
        pts[w]++;
        if (target == 2 && pts[0] == 1 && pts[1] == 1) { tk[0] = tokRecharge(tk[0]); tk[1] = tokRecharge(tk[1]); }
        lunaStarter = 1 - w;
      }
      if (!good) { bad++; continue; }
      int mw = pts[0] > pts[1] ? 0 : 1;
      for (auto& e : eps) (e.second == 1 ? ribMatch : nonMatch) += (e.first == mw);
    }
    printf("%s,%ld,%ld,%ld,%ld,%ld,%ld,%ld,%ld,%ld,%ld,%ld,%ld,%ld\n", fname.c_str(), games - bad, ep, rib, ribMg, ribMgW, ribWon, ribMatch, non, nonMg, nonWon, nonMatch, pos, posR);
    if (bad) fprintf(stderr, "%s: %ld partite scartate\n", fname.c_str(), bad);
  }
  return 0;
}
