// Tornei tra agenti a posti alternati (partite accoppiate: la partita 2k e la 2k+1 hanno lo stesso seme e i posti scambiati).
// Uso: tourney <n> <target> <agenteA> <agenteB> <partite> <seme> <csv> [archivio] [variante] [denyA]
// Agenti: rand, greedy, tact, abD (es. ab4), mctsN (es. mcts2000), perf, epsX (es. eps0.05; solo n=4).
// CSV: una riga per partita. Archivio: una riga per partita con tutte le mosse.
#include "agents.hpp"
#include <chrono>
#include <fstream>
#include <map>
#include <sstream>
using namespace mk;

static Solver* gSolver = nullptr;
static Rules gRules;
static bool gFuoco = false;  // regola _fuoco: vale per entrambi, quindi anche per l'oracolo

static std::unique_ptr<Agent> make(const std::string& a, int n) {
  if (a == "rand") return std::make_unique<RandomAgent>();
  if (a == "greedy") return std::make_unique<GreedyAgent>();
  if (a == "tact") return std::make_unique<TacticalAgent>();
  if (a.rfind("ab", 0) == 0) return std::make_unique<ABAgent>(atoi(a.c_str() + 2));
  if (a.rfind("mcts", 0) == 0) return std::make_unique<MCTSAgent>(atoi(a.c_str() + 4));
  if (a == "perf" || a.rfind("eps", 0) == 0) {
    if (!gSolver) { Rules R0 = gRules; R0.deny[0] = R0.deny[1] = gFuoco ? (uint32_t)D_OPEN_REPEAT : 0; gSolver = new Solver(R0, R0.tokens == 0 ? 26 : (n == 4 ? 29 : 30)); }
    return std::make_unique<PerfectAgent>(gSolver, a == "perf" ? 0.0 : atof(a.c_str() + 3));
  }
  fprintf(stderr, "agente sconosciuto %s\n", a.c_str());
  exit(1);
}

static int runMatch(int argc, char** argv);
// modalità batch: tourney batch <file> (una riga per incontro, con gli stessi argomenti; l'oracolo perfetto si calcola una volta sola)
int main(int argc, char** argv) {
  if (std::string(argv[1]) != "batch") return runMatch(argc, argv);
  std::ifstream in(argv[2]); std::string line;
  while (std::getline(in, line)) {
    if (line.empty() || line[0] == '#') continue;
    std::vector<std::string> tok; std::istringstream is(line); std::string w; tok.push_back("tourney");
    while (is >> w) tok.push_back(w);
    std::vector<char*> av; for (auto& t : tok) av.push_back((char*)t.c_str());
    runMatch((int)av.size(), av.data());
    fprintf(stderr, "fatto: %s\n", line.c_str());
  }
}
static int runMatch(int argc, char** argv) {
  int n = atoi(argv[1]), target = atoi(argv[2]);
  std::string A = argv[3], B = argv[4];
  int games = atoi(argv[5]);
  uint64_t seed = strtoull(argv[6], 0, 10);
  std::string csv = argv[7], arch = argc > 8 ? argv[8] : "";
  std::string var = argc > 9 ? argv[9] : "ufficiale";
  uint32_t denyA = argc > 10 ? (uint32_t)atoi(argv[10]) : 0;
  Rules R;
  R.target = target;
  bool fuoco = var.size() > 6 && var.compare(var.size() - 6, 6, "_fuoco") == 0; if (fuoco) var.resize(var.size() - 6);
  if (var.size() > 7 && var.compare(var.size() - 7, 7, "_chiude") == 0) { R.closerStarts = true; var.resize(var.size() - 7); }
  if (var == "senzabalzo") R.balzo = false;
  else if (var == "senzavolo") { R.balzo = false; R.volo = false; }
  else if (var == "solovolo") { R.balzo = false; R.tokens = 0; }
  else if (var == "solobalzo") { R.volo = false; R.tokens = 0; }
  else if (var == "base") { R.balzo = false; R.volo = false; R.tokens = 0; }
  else if (var.rfind("magie", 0) == 0) R.tokens = atoi(var.c_str() + 5);
  if (fuoco) { R.deny[0] = R.deny[1] = D_OPEN_REPEAT; gFuoco = true; }
  gRules = R;
  auto a = make(A, n), b = make(B, n);
  FILE* f = fopen(csv.c_str(), "w");
  FILE* g = arch.empty() ? nullptr : fopen(arch.c_str(), "w");
  fprintf(f, "partita,n,target,variante,A,B,inizia,agente_inizia,vincitore,agente_vincitore,mosse,lune,magie_A,magie_B,voli,balzi,rotazioni,risvegli,blocchi,salti,secondi_A,secondi_B,nodi_A,nodi_B,mosse_legali_medie\n");
  for (int gi = 0; gi < games; gi++) {
    Rng r(seed * 1000003ULL + (uint64_t)(gi / 2));
    int starter = gi % 2;  // 0 = A inizia
    Rules RR = R;
    // denyA: restrizioni dell'agente A (restricted play), applicate al suo posto
    int seatA = starter == 0 ? 0 : 1;
    RR.deny[seatA] |= denyA;
    St s = start(n, 0, RR);
    Agent* who[2] = {starter == 0 ? a.get() : b.get(), starter == 0 ? b.get() : a.get()};
    int mag[2] = {0, 0}, voli = 0, balzi = 0, rot = 0, wake = 0, stuck = 0, skips = 0;
    double tsec[2] = {0, 0};
    long n0[2] = {a->nodes, b->nodes};
    long legal = 0, dec = 0;
    std::string rec;
    while (!s.over) {
      Mv bb[160]; int nm = moves(s, RR, bb); legal += nm; dec++;
      auto t0 = std::chrono::steady_clock::now();
      Mv m = who[s.cur]->choose(s, RR, r);
      tsec[(s.cur == 0) == (starter == 0) ? 0 : 1] += std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
      int seatAgent = (s.cur == 0) == (starter == 0) ? 0 : 1;  // 0 = A
      if (isMagic(m)) mag[seatAgent]++;
      if (m.k == VOLO) voli++;
      if (m.k == BALZO) balzi++;
      if (m.k == ROT) rot++;
      int before = s.cur;
      rec += mvStr(m) + " ";
      s = apply(s, m, RR);
      if (s.lapEnded) { rec += std::string("|") + char('0' + s.lapWinner) + " "; if (s.lapEndKind == 1) wake++; if (s.lapEndKind == 2) stuck++; }
      else if (s.cur == before) { skips++; rec += "~ "; }
    }
    int wAgent = (s.winner == 0) == (starter == 0) ? 0 : 1;
    fprintf(f, "%d,%d,%d,%s,%s,%s,%d,%s,%d,%s,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%.4f,%.4f,%ld,%ld,%.2f\n", gi, n, target, var.c_str(), A.c_str(), B.c_str(), 0,
            starter == 0 ? A.c_str() : B.c_str(), s.winner, wAgent == 0 ? A.c_str() : B.c_str(), s.ply, s.lap, mag[0], mag[1], voli, balzi, rot, wake, stuck, skips,
            tsec[0], tsec[1], a->nodes - n0[0], b->nodes - n0[1], (double)legal / dec);
    if (g) fprintf(g, "#%d n=%d target=%d A=%s B=%s starter=%s winner=%s : %s\n", gi, n, target, A.c_str(), B.c_str(), starter == 0 ? "A" : "B", wAgent == 0 ? "A" : "B", rec.c_str());
    fflush(f);
  }
  fclose(f);
  if (g) fclose(g);
  return 0;
}
