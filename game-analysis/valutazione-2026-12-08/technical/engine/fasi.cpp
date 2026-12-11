// Quanto dura ogni fase di una Luna e con che mosse si gioca. Fasi: apertura; «prima» = dalla fine dell'apertura fino a quando restano 2 collegamenti
// aperti o meno (esclusa); «finale» = da quella posizione (inclusa) alla fine della Luna. Si contano i mezzi turni e le mosse per tipo
// (rotazione, volo, balzo, Sonno, Rabbia), di chi vince e di chi perde la Luna. Non usa il calcolo esatto: va bene a ogni numero di teste.
// Uso: fasi <file partite> [<file partite> ...]  (una riga per file)
#include "agents.hpp"
#include <fstream>
#include <sstream>
using namespace mk;
int main(int argc, char** argv) {
  printf("file,n,lune,lune_con_finale,ap,prima,finale");
  const char* ph[2] = {"prima", "finale"}; const char* who[2] = {"vinc", "perd"}; const char* kd[5] = {"rot", "volo", "balzo", "sonno", "rabbia"};
  for (int p = 0; p < 2; p++) for (int w = 0; w < 2; w++) for (int k = 0; k < 5; k++) printf(",%s_%s_%s", ph[p], who[w], kd[k]);
  printf(",ultima_rot,ultima_altro\n");
  std::vector<Mv> v;
  for (int f = 1; f < argc; f++) {
    std::ifstream in(argv[f]); std::string fname = argv[f]; fname = fname.substr(fname.find_last_of('/') + 1);
    long lune = 0, withF = 0, ap = 0, pr = 0, fi = 0, cnt[2][2][5] = {}, lastRot = 0, lastOther = 0, bad = 0; int nSeen = 0;
    std::string line;
    while (std::getline(in, line)) {
      if (line.empty() || line[0] != '#') continue;
      std::istringstream hs(line.substr(0, line.find(" : "))); std::string tok; int n = 0, starter = 0;
      while (hs >> tok) { if (tok.rfind("n=", 0) == 0) n = std::stoi(tok.substr(2)); else if (tok.rfind("starter=", 0) == 0) starter = tok.substr(8) == "A" ? 0 : 1; }
      if (!n) continue; nSeen = n;
      std::istringstream ms(line.substr(line.find(" : ") + 3));
      std::vector<std::vector<std::string>> lunas(1); std::vector<int> recW;
      while (ms >> tok) { if (tok == "(salta)") continue; if (tok[0] == '|') { recW.push_back(std::stoi(tok.substr(1))); lunas.emplace_back(); continue; } lunas.back().push_back(tok); }
      lunas.pop_back();
      const int target = (int)recW.size() == 1 ? 1 : 2;
      int tk[2] = {tokFull(n), tokFull(n)}, pts[2] = {0, 0}, lunaStarter = starter; bool good = true;
      for (size_t L = 0; L < lunas.size() && good; L++) {
        int cur = lunaStarter; St s = lunaStart(n, tk[cur], tk[1 - cur]); int w = -1;
        struct R { int ph, who, kind; }; std::vector<R> rs; long a = 0, p = 0, q = 0; bool fin = false; int lastKind = 0;
        for (auto& t : lunas[L]) {
          gen(s, v);
          const Mv* m = nullptr; for (auto& x : v) if (mvStr(x) == t) { m = &x; break; }
          if (!m) { good = false; break; }
          int kind = m->k == FLY ? 1 : m->k == BLZ ? 2 : m->k == SLP ? 3 : m->k == RAG ? 4 : 0;
          if (s.open) a++;
          else {
            int kOpen = 0; for (int l = 0; l < s.n; l++) kOpen += !linkClosed(s.o, l);
            if (kOpen <= 2) fin = true;
            (fin ? q : p)++; rs.push_back({fin ? 1 : 0, cur, kind});
          }
          lastKind = kind;
          Next nx = apply(s, *m);
          if (nx.res) { w = nx.res > 0 ? cur : 1 - cur; tk[cur] = nx.kMover; tk[1 - cur] = nx.kOther; break; }
          if (!nx.again) cur = 1 - cur;
          s = nx.s;
        }
        if (!good || w < 0 || (w == starter ? 0 : 1) != recW[L]) { good = false; break; }
        lune++; ap += a; pr += p; fi += q; if (fin) { withF++; (lastKind == 0 ? lastRot : lastOther)++; }
        for (auto& r : rs) cnt[r.ph][r.who == w ? 0 : 1][r.kind]++;
        pts[w]++;
        if (target == 2 && pts[0] == 1 && pts[1] == 1) { tk[0] = tokRecharge(tk[0]); tk[1] = tokRecharge(tk[1]); }
        lunaStarter = 1 - w;
      }
      if (!good) bad++;
    }
    printf("%s,%d,%ld,%ld,%ld,%ld,%ld", fname.c_str(), nSeen, lune, withF, ap, pr, fi);
    for (int p = 0; p < 2; p++) for (int w = 0; w < 2; w++) for (int k = 0; k < 5; k++) printf(",%ld", cnt[p][w][k]);
    printf(",%ld,%ld\n", lastRot, lastOther);
    if (bad) fprintf(stderr, "%s: %ld partite scartate\n", fname.c_str(), bad);
  }
  return 0;
}
