// Complessità dell'albero di gioco (stima di Allis 1994) sulle partite archiviate in simulations/games/.
// Rigioca ogni partita mossa per mossa con il motore, controlla che ogni mossa sia legale e che il vincitore di ogni Luna coincida con
// quello registrato, e somma log10(numero di mosse legali) a ogni mezzo turno: per Luna e per partita intera.
// Uso: tree <file_partite> <file_csv>   (aggiunge righe al csv; scrive l'intestazione se il file è vuoto)
#include "makoka.hpp"
#include <fstream>
#include <sstream>
#include <cmath>
using namespace mk;

int main(int argc, char** argv) {
  std::ifstream in(argv[1]);
  std::string fname = argv[1]; fname = fname.substr(fname.find_last_of('/') + 1);
  std::ifstream chk(argv[2]); bool empty = !chk.good() || chk.peek() == std::ifstream::traits_type::eof(); chk.close();
  std::ofstream out(argv[2], std::ios::app);
  if (empty) out << "file,game,n,target,agentA,agentB,lunas,plies,plies_per_luna,log10_per_luna,log10_match,branching_mean\n";
  std::string line; long bad = 0, ok = 0;
  std::vector<Mv> v;
  while (std::getline(in, line)) {
    if (line.empty() || line[0] != '#') continue;
    std::istringstream hs(line.substr(0, line.find(" : ")));
    std::string tok, agA, agB; int gid = -1, n = 0, starter = 0;
    while (hs >> tok) {
      if (tok[0] == '#') gid = std::stoi(tok.substr(1));
      else if (tok.rfind("n=", 0) == 0) n = std::stoi(tok.substr(2));
      else if (tok.rfind("A=", 0) == 0) agA = tok.substr(2);
      else if (tok.rfind("B=", 0) == 0) agB = tok.substr(2);
      else if (tok.rfind("starter=", 0) == 0) starter = tok.substr(8) == "A" ? 0 : 1;
    }
    std::istringstream ms(line.substr(line.find(" : ") + 3));
    std::vector<std::vector<std::string>> lunas(1); std::vector<int> recW;
    while (ms >> tok) {
      if (tok == "(salta)") continue;
      if (tok[0] == '|') { recW.push_back(std::stoi(tok.substr(1))); lunas.emplace_back(); continue; }
      lunas.back().push_back(tok);
    }
    lunas.pop_back();
    const int target = (int)recW.size() == 1 ? 1 : 2;  // la Scintilla ha una sola Luna; nelle Tre Lune ce ne sono almeno due
    int tk[2] = {tokFull(n), tokFull(n)}, pts[2] = {0, 0}, lunaStarter = starter; bool good = true;
    std::ostringstream ppl, lpl; double total = 0; long plies = 0, legalSum = 0;
    for (size_t L = 0; L < lunas.size() && good; L++) {
      int cur = lunaStarter; St s = lunaStart(n, tk[cur], tk[1 - cur]); int w = -1; double lg = 0; int pl = 0;
      for (auto& t : lunas[L]) {
        gen(s, v);
        const Mv* m = nullptr; for (auto& x : v) if (mvStr(x) == t) { m = &x; break; }
        if (!m) { good = false; break; }
        lg += std::log10((double)v.size()); pl++; legalSum += (long)v.size();
        Next nx = apply(s, *m);
        if (nx.res) { w = nx.res > 0 ? cur : 1 - cur; tk[cur] = nx.kMover; tk[1 - cur] = nx.kOther; break; }
        if (!nx.again) cur = 1 - cur;
        s = nx.s;
      }
      if (!good || w < 0 || (w == starter ? 0 : 1) != recW[L]) { good = false; break; }
      pts[w]++; total += lg; plies += pl;
      ppl << (L ? ";" : "") << pl; lpl << (L ? ";" : "") << lg;
      if (target == 2 && pts[0] == 1 && pts[1] == 1) { tk[0] = tokRecharge(tk[0]); tk[1] = tokRecharge(tk[1]); }
      lunaStarter = 1 - w;
    }
    if (!good) { bad++; continue; }
    ok++;
    out << fname << ',' << gid << ',' << n << ',' << target << ',' << agA << ',' << agB << ',' << lunas.size() << ',' << plies << ','
        << ppl.str() << ',' << lpl.str() << ',' << total << ',' << (double)legalSum / plies << '\n';
  }
  fprintf(stderr, "%s: %ld partite rigiocate, %ld scartate (mossa non legale o vincitore diverso)\n", fname.c_str(), ok, bad);
  return bad ? 1 : 0;
}
