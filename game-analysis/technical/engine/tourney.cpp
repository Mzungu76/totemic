// Tornei tra agenti con ruoli alternati e semi riproducibili. Scrive una riga CSV per partita e l'archivio delle mosse.
// Uso: ./tourney n target agentA agentB partite seme out.csv games.txt [oracle=1] [tokens=3 refill=1 sleep=1 rage=1 winnerStarts=0]
// Con oracle=1 il solutore esatto giudica ogni mossa: errori (da posizione vinta a persa), fase dell'errore, cambi di esito.
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <memory>

#include "agents.hpp"
using namespace mk;

static std::unique_ptr<Solver> gSolver;

std::unique_ptr<Agent> make(const std::string& spec0, Solver* S) {
  std::string spec = spec0;
  uint32_t r = 0;
  auto c = spec.find(":r");
  if (c != std::string::npos) r = strtoul(spec.substr(c + 2).c_str(), 0, 0), spec = spec.substr(0, c);
  std::unique_ptr<Agent> a;
  if (spec == "rand") a.reset(new RandomAgent());
  else if (spec == "greedy") a.reset(new GreedyAgent());
  else if (spec == "tact") a.reset(new TacticalAgent());
  else if (spec.rfind("ab", 0) == 0) a.reset(new ABAgent(atoi(spec.c_str() + 2)));
  else if (spec.rfind("mctsh", 0) == 0) a.reset(new MCTSAgent(atoi(spec.c_str() + 5), true));
  else if (spec.rfind("mcts", 0) == 0) a.reset(new MCTSAgent(atoi(spec.c_str() + 4)));
  else if (spec == "perf") a.reset(new PerfectAgent(S));
  else if (spec.rfind("eps", 0) == 0) a.reset(new PerfectAgent(S, atof(spec.c_str() + 3)));
  else {
    fprintf(stderr, "agente sconosciuto %s\n", spec.c_str());
    exit(1);
  }
  a->name = spec0;
  a->restr = r;
  return a;
}

int main(int argc, char** argv) {
  int n = atoi(argv[1]);
  Rules R;
  R.target = atoi(argv[2]);
  std::string A = argv[3], B = argv[4];
  int G = atoi(argv[5]);
  uint64_t seed = strtoull(argv[6], 0, 10);
  std::string outCsv = argv[7], outGames = argv[8];
  bool oracle = argc > 9 && atoi(argv[9]);
  if (argc > 10) R.tokens = atoi(argv[10]);
  if (argc > 11) R.refill = atoi(argv[11]);
  if (argc > 12) R.sleep = atoi(argv[12]);
  if (argc > 13) R.rage = atoi(argv[13]);
  if (argc > 14) R.winnerStarts = atoi(argv[14]);
  bool needSolver = oracle || A.find("perf") != std::string::npos || A.find("eps") != std::string::npos || B.find("perf") != std::string::npos ||
                    B.find("eps") != std::string::npos;
  if (needSolver) gSolver.reset(new Solver(R, n));
  auto a = make(A, gSolver.get()), b = make(B, gSolver.get());
  Agent* ag[2] = {a.get(), b.get()};
  FILE* csv = fopen(outCsv.c_str(), "w");
  FILE* gl = fopen(outGames.c_str(), "w");
  fprintf(csv,
          "game,n,target,tokens,refill,agentA,agentB,seed,starterA,winnerA,laps,plies,"
          "lap1_winA,lap2_winA,lap3_winA,lap1_startA,lap2_startA,lap3_startA,lap1_how,lap2_how,lap3_how,"
          "lap1_plies,lap2_plies,lap3_plies,lap1_openplies,lap2_openplies,lap3_openplies,lap1_closerA,lap2_closerA,lap3_closerA,"
          "fxA_lap1,fxB_lap1,fxA_lap2,fxB_lap2,fxA_lap3,fxB_lap3,sleepA,rageA,sleepB,rageB,tokA_lap3,tokB_lap3,skips,"
          "errA,errB,errA_open,errB_open,swings,lastSwingPly,valueStartA,timeA,timeB,nodesA,nodesB,branchSum,branchCnt\n");
  for (int g = 0; g < G; g++) {
    uint64_t gs = seed + g / 2;
    int starterAgent = g % 2;  // 0: A inizia; 1: B inizia
    // giocatore 0 = chi inizia la prima Luna
    Agent* P[2] = {ag[starterAgent], ag[1 - starterAgent]};
    auto isA = [&](int player) { return (player == 0) == (starterAgent == 0); };
    Rng rng(gs * 2654435761ULL + (uint64_t)starterAgent);
    State s = initial(R, n, 0);
    int laps = 1, plies = 0, lapPlies[3] = {0, 0, 0}, openPlies[3] = {0, 0, 0}, closer[3] = {-1, -1, -1}, lapStart[3] = {0, -1, -1};
    int lapWin[3] = {-1, -1, -1}, lapHow[3] = {0, 0, 0}, fx[3][2] = {{0, 0}, {0, 0}, {0, 0}}, nSleep[2] = {0, 0}, nRage[2] = {0, 0};
    int tok3[2] = {-1, -1}, skips = 0, err[2] = {0, 0}, errOpen[2] = {0, 0}, swings = 0, lastSwing = -1;
    double tsec[2] = {0, 0};
    long branchSum = 0, branchCnt = 0;
    int curVal = -1;  // giocatore che vince con gioco perfetto (oracolo)
    if (oracle) curVal = gSolver->win(s) ? s.cur : 1 - s.cur;
    int valueStart = curVal;
    std::string rec;
    while (!s.over) {
      int li = s.lap - 1;
      Move all[MAXMOVES];
      branchSum += legal(R, s, all);
      branchCnt++;
      int me = s.cur;
      auto t0 = std::chrono::steady_clock::now();
      Move m = P[me]->choose(R, s, rng);
      tsec[me] += std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
      bool wasOpening = s.opening;
      State t = apply(R, s, m);
      rec += (rec.empty() ? "" : " ") + moveStr(m);
      plies++;
      lapPlies[li]++;
      if (wasOpening) {
        openPlies[li]++;
        if (!t.opening && t.lapWinner < 0) closer[li] = me;
      }
      if (m.steps <= 0) {
        fx[li][me]++;
        (m.steps == 0 ? nSleep : nRage)[me]++;
      }
      if (t.skipped) skips++;
      if (oracle) {
        int nv = t.over ? t.winner : (gSolver->win(t) ? t.cur : 1 - t.cur);
        if (nv != curVal) {
          swings++;
          lastSwing = plies;
          if (curVal == me) {
            err[me]++;
            if (wasOpening) errOpen[me]++;
          }
        }
        curVal = nv;
      }
      if (t.lapWinner >= 0) {
        lapWin[li] = t.lapWinner;
        lapHow[li] = t.lapHow;
        rec += t.lapWinner == 0 ? " |0" : " |1";
        if (!t.over) {
          laps++;
          lapStart[li + 1] = t.cur;
          if (t.lap == 3) tok3[0] = t.tok[0], tok3[1] = t.tok[1];
        }
      }
      s = t;
      if (plies > 3000) break;
    }
    auto A01 = [&](int pl) { return pl < 0 ? -1 : (isA(pl) ? 1 : 0); };
    int pA = starterAgent == 0 ? 0 : 1, pB = 1 - pA;
    fprintf(csv, "%d,%d,%d,%d,%d,%s,%s,%llu,%d,%d,%d,%d,", g, n, R.target, R.tokens, R.refill, A.c_str(), B.c_str(), (unsigned long long)gs,
            starterAgent == 0, A01(s.winner), laps, plies);
    for (int i = 0; i < 3; i++) fprintf(csv, "%d,", A01(lapWin[i]));
    for (int i = 0; i < 3; i++) fprintf(csv, "%d,", A01(lapStart[i]));
    for (int i = 0; i < 3; i++) fprintf(csv, "%d,", lapHow[i]);
    for (int i = 0; i < 3; i++) fprintf(csv, "%d,", lapPlies[i]);
    for (int i = 0; i < 3; i++) fprintf(csv, "%d,", openPlies[i]);
    for (int i = 0; i < 3; i++) fprintf(csv, "%d,", A01(closer[i]));
    for (int i = 0; i < 3; i++) fprintf(csv, "%d,%d,", fx[i][pA], fx[i][pB]);
    fprintf(csv, "%d,%d,%d,%d,%d,%d,%d,", nSleep[pA], nRage[pA], nSleep[pB], nRage[pB], tok3[pA], tok3[pB], skips);
    fprintf(csv, "%d,%d,%d,%d,%d,%d,%d,%.4f,%.4f,%llu,%llu,%ld,%ld\n", err[pA], err[pB], errOpen[pA], errOpen[pB], swings, lastSwing, A01(valueStart),
            tsec[pA], tsec[pB], (unsigned long long)ag[0]->st.nodes, (unsigned long long)ag[1]->st.nodes, branchSum, branchCnt);
    fprintf(gl, "#%d n=%d A=%s B=%s starter=%s winner=%s : %s\n", g, n, A.c_str(), B.c_str(), starterAgent == 0 ? "A" : "B",
            A01(s.winner) == 1 ? "A" : "B", rec.c_str());
    fflush(csv);
  }
  fclose(csv);
  fclose(gl);
}
