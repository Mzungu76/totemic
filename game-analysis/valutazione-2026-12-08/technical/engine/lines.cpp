// Scelte reali lungo le partite (4 teste, oracolo esatto della Tre Lune): per ogni posizione giocata da due agenti registra le mosse
// legali, se chi muove è in posizione vinta e quante (e di che tipo) sono le mosse che conservano la vittoria.
// Uso: lines <agente> <partite> <seme> <file_csv>
#include "agents.hpp"
#include <fstream>
using namespace mk;

int main(int argc, char** argv) {
  const int n = 4;
  std::string an = argv[1]; int games = atoi(argv[2]); uint64_t seed = strtoull(argv[3], 0, 10);
  std::ofstream out(argv[4]);
  out << "game,lap,ply,phase,legal,legal_rot,legal_fly,legal_magic,mover_wins,win_moves,win_rot,win_fly,win_magic,played\n";
  Oracle O(n); O.build();
  std::unique_ptr<Agent> ag;
  if (an == "perf") ag = std::make_unique<PerfectAgent>(&O, 0.0);
  else if (an.rfind("eps", 0) == 0) ag = std::make_unique<PerfectAgent>(&O, std::stoi(an.substr(3)) / 100.0);
  else if (an.rfind("ab", 0) == 0) ag = std::make_unique<ABAgent>(std::stoi(an.substr(2)));
  else if (an == "greedy") ag = std::make_unique<GreedyAgent>();
  else ag = std::make_unique<RandomAgent>();
  for (int g = 0; g < games; g++) {
    std::mt19937_64 rng(seed * 7777 + g);
    int tok[2] = {tokFull(n), tokFull(n)}, pts[2] = {0, 0}, starter = 0, lap = 1;
    while (true) {
      int cur = starter; St s = lunaStart(n, tok[cur], tok[1 - cur]); int w = -1;
      for (int ply = 0; ply < 2000; ply++) {
        MatchInfo mi{lap, pts[cur], pts[1 - cur], 2};
        auto mv = O.moveVals(s, mi);
        int lr = 0, lf = 0, lm = 0, wr = 0, wf = 0, wm = 0, nw = 0;
        for (auto& x : mv) {
          if (x.first.k == FLY) lf++; else if (isMagic(x.first)) lm++; else lr++;
          if (x.second.win) { nw++; if (x.first.k == FLY) wf++; else if (isMagic(x.first)) wm++; else wr++; }
        }
        Mv m = ag->choose(s, mi, rng);
        out << g << ',' << lap << ',' << ply << ',' << (s.open ? "apertura" : "gioco") << ',' << mv.size() << ',' << lr << ',' << lf << ',' << lm << ',' << (nw > 0) << ',' << nw << ',' << wr << ',' << wf << ',' << wm << ',' << mvStr(m) << '\n';
        Next nx = apply(s, m);
        if (nx.res) { w = nx.res > 0 ? cur : 1 - cur; tok[cur] = nx.kMover; tok[1 - cur] = nx.kOther; break; }
        if (!nx.again) cur = 1 - cur;
        s = nx.s;
      }
      pts[w]++;
      if (pts[w] >= 2) break;
      if (pts[0] == 1 && pts[1] == 1) { tok[0] = tokRecharge(tok[0]); tok[1] = tokRecharge(tok[1]); }
      starter = 1 - w; lap++;
    }
  }
  return 0;
}
