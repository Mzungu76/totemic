// Tornei tra agenti: partite accoppiate (stesso seme, ruoli scambiati), Tre Lune (target 2) o Scintilla (target 1).
// Uso: sim <teste> <target> <agenteA> <agenteB> <partite> <seme> <file_csv> <file_partite> [giudice 0|1] [thread]
// Con giudice = 1 (solo a 4 teste) ogni mossa è giudicata dall'oracolo esatto: errore decisivo = da posizione vinta a posizione persa.
#include "agents.hpp"
#include <thread>
#include <mutex>
#include <fstream>
#include <sstream>
#include <atomic>
using namespace mk;
using clk = std::chrono::steady_clock;

static std::unique_ptr<Agent> make(const std::string& nm0, Oracle* O) {
  // agenti ristretti (restricted play): abD-nofly, abD-nomagic, abD-nosleep, abD-norage, abD-onlyrot, abD-step1, abD-step2
  size_t dash = nm0.find('-');
  if (dash != std::string::npos) {
    std::string base = nm0.substr(0, dash), r = nm0.substr(dash + 1);
    auto a = std::make_unique<ABAgent>(std::stoi(base.substr(2)));
    a->restricted = true; a->name = nm0;
    if (r == "nofly") a->R.noFly = true; else if (r == "nomagic") a->R.noMagic = true; else if (r == "nosleep") a->R.noSleep = true;
    else if (r == "norage") a->R.noRage = true; else if (r == "onlyrot") { a->R.noFly = true; a->R.noMagic = true; a->R.noHunt = true; }
    else if (r == "nohunt") a->R.noHunt = true; else if (r == "step1") a->R.maxSteps = 1; else if (r == "step2") a->R.maxSteps = 2; else { fprintf(stderr, "restrizione sconosciuta %s\n", r.c_str()); exit(2); }
    return a;
  }
  const std::string& nm = nm0;
  if (nm == "rand") return std::make_unique<RandomAgent>();
  if (nm == "greedy") return std::make_unique<GreedyAgent>();
  if (nm == "tact") { auto a = std::make_unique<ABAgent>(3); a->name = "tact"; return a; }
  if (nm.rfind("ab", 0) == 0) return std::make_unique<ABAgent>(std::stoi(nm.substr(2)));
  if (nm.rfind("mcts", 0) == 0) return std::make_unique<MCTSAgent>(std::stoi(nm.substr(4)));
  if (nm == "perf") return std::make_unique<PerfectAgent>(O, 0.0);
  if (nm.rfind("eps", 0) == 0) return std::make_unique<PerfectAgent>(O, std::stoi(nm.substr(3)) / 100.0);
  fprintf(stderr, "agente sconosciuto %s\n", nm.c_str()); exit(2);
}
static bool needsOracle(const std::string& a) { return a == "perf" || a.rfind("eps", 0) == 0; }

struct GameRes {
  int gid; int starter; int winner; std::string lunas; int plies = 0; double ms[2] = {0, 0}; long nodes[2] = {0, 0};
  int fly[2] = {0, 0}, slp[2] = {0, 0}, rag[2] = {0, 0}, hunt[2] = {0, 0}, err[2] = {0, 0}, errOpen[2] = {0, 0}, judged[2] = {0, 0};
  int closerWins = 0, closerLunas = 0, skips = 0, stuck = 0, wake = 0;
  std::string record;
};

int main(int argc, char** argv) {
  int n = atoi(argv[1]), target = atoi(argv[2]);
  std::string an[2] = {argv[3], argv[4]};
  int games = atoi(argv[5]); uint64_t seed = strtoull(argv[6], 0, 10);
  std::string csv = argv[7], rec = argv[8];
  bool judge = argc > 9 && atoi(argv[9]);
  int threads = argc > 10 ? atoi(argv[10]) : 3;
  bool oracle = judge || needsOracle(an[0]) || needsOracle(an[1]);
  std::vector<GameRes> res(games);
  std::atomic<int> next{0};
  std::unique_ptr<Oracle> O; if (oracle) { O = std::make_unique<Oracle>(n); O->build(); }
  auto worker = [&]() {
    std::unique_ptr<Agent> ag[2] = {make(an[0], O.get()), make(an[1], O.get())};
    while (true) {
      int g = next++; if (g >= games) break;
      GameRes R; R.gid = g;
      std::mt19937_64 rng(seed * 1000003ULL + (uint64_t)(g / 2) * 7919ULL);
      int starter = g % 2;  // agente che inizia la partita: A nelle partite pari, B nelle dispari
      R.starter = starter;
      int tok[2] = {tokFull(n), tokFull(n)}, pts[2] = {0, 0}; int lunaStarter = starter, lap = 1;
      std::ostringstream os;
      while (true) {
        int cur = lunaStarter; St s = lunaStart(n, tok[cur], tok[1 - cur]);
        int closer = -1; int w = -1;
        for (int ply = 0; ply < 2000; ply++) {
          MatchInfo mi{lap, pts[cur], pts[1 - cur], target};
          auto t0 = clk::now(); long nd0 = ag[cur]->nodes;
          Mv m = ag[cur]->choose(s, mi, rng);
          R.ms[cur] += std::chrono::duration<double, std::milli>(clk::now() - t0).count(); R.nodes[cur] += ag[cur]->nodes - nd0;
          if (judge) {
            auto before = O->value(s, mi);
            bool A; Solver& S = O->ctxSolver(mi, A); auto after = S.evalMove(s, m, A);
            R.judged[cur]++;
            if (before.win && !after.win) { R.err[cur]++; if (s.open) R.errOpen[cur]++; }
          }
          if (m.k == FLY) R.fly[cur]++; else if (m.k == SLP) R.slp[cur]++; else if (m.k == RAG) R.rag[cur]++; else if (m.k == CAC || m.k == ORM || m.k == BLZ) R.hunt[cur]++;  // (con il Balzo: colonne hunt = Balzi)
          Next nx = apply(s, m); R.plies++;
          os << mvStr(m) << ' ';
          if (s.open && !nx.s.open && !nx.res) closer = cur;
          if (nx.skip) { R.skips++; os << "(salta) "; }
          if (nx.res) {
            w = nx.res > 0 ? cur : 1 - cur; if (nx.res < 0) R.wake++; if (nx.stuck) R.stuck++;
            tok[cur] = nx.kMover; tok[1 - cur] = nx.kOther; break;
          }
          if (!nx.again) cur = 1 - cur;
          s = nx.s;
        }
        if (w < 0) { w = 0; }  // non succede (le Lune finiscono sempre)
        if (closer >= 0) { R.closerLunas++; R.closerWins += (closer == w); }
        pts[w]++; R.lunas += char('0' + (w == starter ? 0 : 1));  // 0 = vince chi ha iniziato la partita
        os << "|" << (w == starter ? 0 : 1) << ' ';
        if (pts[w] >= target) { R.winner = w; break; }
        if (target == 2 && pts[0] == 1 && pts[1] == 1) { tok[0] = tokRecharge(tok[0]); tok[1] = tokRecharge(tok[1]); }
        lunaStarter = 1 - w; lap++;
      }
      R.record = os.str();
      res[g] = R;
    }
  };
  std::vector<std::thread> th; for (int i = 0; i < threads; i++) th.emplace_back(worker);
  for (auto& t : th) t.join();
  std::ofstream c(csv); std::ofstream r(rec);
  c << "game,n,target,agentA,agentB,starter,winner,starter_won,lunas,plies,msA,msB,nodesA,nodesB,flyA,flyB,sleepA,sleepB,rageA,rageB,errA,errB,errOpenA,errOpenB,judgedA,judgedB,closer_lunas,closer_wins,skips,stuck,wake_wins,huntA,huntB\n";
  for (auto& R : res) {
    c << R.gid << ',' << n << ',' << target << ',' << an[0] << ',' << an[1] << ',' << (R.starter ? "B" : "A") << ',' << (R.winner ? "B" : "A") << ',' << (R.winner == R.starter) << ','
      << R.lunas << ',' << R.plies << ',' << R.ms[0] << ',' << R.ms[1] << ',' << R.nodes[0] << ',' << R.nodes[1] << ',' << R.fly[0] << ',' << R.fly[1] << ',' << R.slp[0] << ',' << R.slp[1] << ','
      << R.rag[0] << ',' << R.rag[1] << ',' << R.err[0] << ',' << R.err[1] << ',' << R.errOpen[0] << ',' << R.errOpen[1] << ',' << R.judged[0] << ',' << R.judged[1] << ','
      << R.closerLunas << ',' << R.closerWins << ',' << R.skips << ',' << R.stuck << ',' << R.wake << ',' << R.hunt[0] << ',' << R.hunt[1] << '\n';
    r << "#" << R.gid << " n=" << n << " A=" << an[0] << " B=" << an[1] << " starter=" << (R.starter ? "B" : "A") << " winner=" << (R.winner ? "B" : "A") << " : " << R.record << '\n';
  }
  int aw = 0, sw = 0; for (auto& R : res) { aw += R.winner == 0; sw += R.winner == R.starter; }
  printf("%d teste, target %d: %s contro %s, %d partite: %s vince %d (%.1f%%), chi inizia vince %d (%.1f%%)\n", n, target, an[0].c_str(), an[1].c_str(), games, an[0].c_str(), aw, 100.0 * aw / games, sw, 100.0 * sw / games);
  return 0;
}
