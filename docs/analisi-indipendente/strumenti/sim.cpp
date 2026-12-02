// Tornei tra agenti. Uso: sim n target agentA agentB games seed [restrA restrB invInit logfile]
// Il giocatore A inizia il primo giro nelle partite pari, B nelle dispari (ruoli alternati).
#include "agents.hpp"
#include <cstdio>
#include <fstream>
using namespace mk;

static Solver* gSolver = nullptr;
static Solver* solverFor(int) { if (!gSolver) { gSolver = new Solver(); gSolver->full = !getenv("WL"); } return gSolver; }

std::unique_ptr<Agent> make(const std::string& sp, int n) {
  if (sp == "rand") return std::make_unique<RandomAgent>();
  if (sp == "greedy") return std::make_unique<GreedyAgent>();
  if (sp == "tact") return std::make_unique<TacticalAgent>();
  if (sp.rfind("ab", 0) == 0 && sp.find('t') == std::string::npos) return std::make_unique<AlphaBetaAgent>(std::stoi(sp.substr(2)));
  if (sp.rfind("abt", 0) == 0) return std::make_unique<AlphaBetaAgent>(60, std::stod(sp.substr(3)));
  if (sp.rfind("mcts", 0) == 0) return std::make_unique<MCTSAgent>(std::stoi(sp.substr(4)));
  if (sp == "perf") return std::make_unique<PerfectAgent>(solverFor(n));
  if (sp.rfind("eps", 0) == 0) return std::make_unique<PerfectAgent>(solverFor(n), std::stod(sp.substr(3)));
  fprintf(stderr, "agente sconosciuto %s\n", sp.c_str()); exit(1);
}

int main(int argc, char** argv) {
  int n = atoi(argv[1]), target = atoi(argv[2]);
  std::string sa = argv[3], sb = argv[4];
  int games = atoi(argv[5]); uint64_t seed = strtoull(argv[6], 0, 10);
  int rA = argc > 7 ? atoi(argv[7]) : 0, rB = argc > 8 ? atoi(argv[8]) : 0, invInit = argc > 9 ? atoi(argv[9]) : 0;
  std::string logf = argc > 10 ? argv[10] : "";
  if (argc > 11) g_winnerStarts = atoi(argv[11]);
  auto A = make(sa, n), B = make(sb, n);
  std::ofstream log; if (!logf.empty()) log.open(logf, std::ios::app);
  int winsA = 0, startWins = 0; long plies = 0; int laps3 = 0; int lapStartWin = 0, lapsTot = 0;
  Solver* oracle = getenv("ORACLE") ? solverFor(n) : nullptr;
  long oWin[2] = {0, 0}, oErr[2] = {0, 0}, oLose[2] = {0, 0}, oOnly[2] = {0, 0}; double oFrac[2] = {0, 0};
  // finale: statistiche per numero di collegamenti aperti (0 = apertura, 1..3, 4 = quattro o più)
  long bPly[5] = {0}, bErr[5] = {0}, bOne[5] = {0}, bRot[5] = {0}; long lapsEnt = 0, lapsFlip = 0, plyAfter = 0, lapPlies = 0, lapsCount = 0; double entryFrac = 0;
  bool adj = getenv("ADJ"); Solver* lapSolver = adj ? new Solver() : nullptr; long adjCount = 0;
  long fxUsed[2][3] = {{0}}; long fxOpen = 0, fxTot = 0;
  for (int g = 0; g < games; g++) {
    Rng r(seed * 1000003ULL + g);
    bool aFirst = g % 2 == 0;
    // A ha restrizioni rA e inventario iniziale (bit 0-2 per A, 3-5 per B)
    uint8_t invA = invInit & 7, invB = invInit >> 3 & 7;
    S s = initial(n, target, aFirst ? rA : rB, aFirst ? rB : rA, aFirst ? (invA | invB << 3) : (invB | invA << 3));
    s.who = aFirst ? 0 : 1; // who 0 = A
    std::string rec; int lapStarter = s.who; int laps = 1; bool over = false; int winner = -1;
    std::vector<Move> mv;
    int lapPly = 0, entry = -1, flipsAfter = 0;
    for (int ply = 0; ply < 5000 && !over; ply++) {
      int ol = openLinks(s); int bk = s.op ? 0 : std::min(ol, 4);
      if (!s.op && ol <= 2 && entry < 0) entry = lapPly;
      if (adj && !s.op && ol <= 2 && (s.inv & 63) == 63 && s.sl < 0 && s.an < 0) {
        S ls = s; ls.target = 1; ls.pm = ls.po = 0; ls.rm = ls.ro = 0;
        bool mw = lapSolver->solve(ls) & 1;
        Out o = endLap(s, mw, g_winnerStarts); adjCount++;
        int lw = mw ? s.who : 1 - s.who;
        lapsTot++; if (lw == lapStarter) lapStartWin++;
        rec += lw == 0 ? "| A* " : "| B* ";
        lapsCount++; lapPlies += lapPly; if (entry >= 0) { lapsEnt++; entryFrac += lapPly ? (double)entry / lapPly : 1; }
        lapPly = 0; entry = -1; flipsAfter = 0;
        if (o.over) { over = true; winner = o.prevWins ? s.who : 1 - s.who; break; }
        laps++; lapStarter = o.s.who; s = o.s; continue;
      }
      genMoves(s, mv);
      Agent* ag = s.who == 0 ? A.get() : B.get();
      Move m = ag->pick(s, mv, r);
      if (oracle) {
        uint32_t v = oracle->solve(s);
        if (v & 1) {
          int nw = 0; bool mw = false;
          for (auto& x : mv) { uint32_t c = Solver::child(apply(s, x), &Solver::solve, oracle); if (c & 1) { nw++; if (x == m) mw = true; } }
          if (!mw) { bErr[bk]++; if (entry >= 0) flipsAfter++; }
          oWin[s.who]++; oErr[s.who] += !mw; oFrac[s.who] += (double)nw / mv.size(); if (nw == 1) oOnly[s.who]++;
        } else oLose[s.who]++;
      }
      if (m.type >= 1 && m.type <= 3) { fxUsed[s.who][m.type - 1]++; fxTot++; if (s.op) fxOpen++; }
      char buf[32]; snprintf(buf, 32, "%c%c%c%d%c%d ", s.who ? 'b' : 'a', s.op ? 'o' : 'c', "RZGFP"[m.type], m.pos, m.type == 3 ? '>' : '.', m.type == 3 ? m.to : m.steps); rec += buf;
      bPly[bk]++; if (m.type == 0) { bRot[bk]++; if (m.steps == 1) bOne[bk]++; } if (entry >= 0) plyAfter++;
      lapPly++;
      Out o = apply(s, m); plies++;
      if (o.lapEnd >= 0 || o.over) {
        int lw = o.lapEnd == 1 || (o.over && o.prevWins) ? s.who : 1 - s.who;
        lapsTot++; if (lw == lapStarter) lapStartWin++;
        rec += lw == 0 ? "| A " : "| B ";
        lapsCount++; lapPlies += lapPly; if (entry >= 0) { lapsEnt++; entryFrac += (double)entry / lapPly; if (flipsAfter) lapsFlip++; }
        lapPly = 0; entry = -1; flipsAfter = 0;
      }
      if (o.over) { over = true; winner = o.prevWins ? s.who : 1 - s.who; break; }
      if (o.lapEnd >= 0) { laps++; lapStarter = o.s.who; }
      s = o.s;
    }
    if (winner == 0) winsA++;
    if (winner == (aFirst ? 0 : 1)) startWins++;
    if (laps == 3) laps3++;
    if (log.is_open()) log << sa << " " << sb << " n" << n << " t" << target << " g" << g << " seed" << seed << " first=" << (aFirst ? "A" : "B") << " win=" << (winner == 0 ? "A" : "B") << " : " << rec << "\n";
  }
  double p = (double)winsA / games, se = std::sqrt(p * (1 - p) / games);
  double q = (double)startWins / games, sq = std::sqrt(q * (1 - q) / games);
  printf("%s vs %s n=%d t=%d rA=%d rB=%d inv=%d: A %d/%d = %.3f ±%.3f | chi inizia vince %.3f ±%.3f | giri: chi inizia il giro lo vince %.3f | 3 giri %.2f | mezzi turni medi %.1f | effetti/partita A %.2f B %.2f (S/R/P A %ld/%ld/%ld B %ld/%ld/%ld) in apertura %.0f%%\n",
         A->name.c_str(), B->name.c_str(), n, target, rA, rB, invInit, winsA, games, p, 1.96 * se, q, 1.96 * sq, (double)lapStartWin / lapsTot, (double)laps3 / games, (double)plies / games,
         (fxUsed[0][0] + fxUsed[0][1] + fxUsed[0][2]) / (double)games, (fxUsed[1][0] + fxUsed[1][1] + fxUsed[1][2]) / (double)games, fxUsed[0][0], fxUsed[0][1], fxUsed[0][2], fxUsed[1][0], fxUsed[1][1], fxUsed[1][2], fxTot ? 100.0 * fxOpen / fxTot : 0.0);
  if (getenv("ENDG")) {
    const char* nm[5] = {"apertura", "1 aperto", "2 aperti", "3 aperti", "4+ aperti"};
    printf("  finale: giri %ld (aggiudicati %ld), mezzi turni per giro %.1f; giri che arrivano a <=2 aperti %.1f%%, ingresso al %.0f%% del giro; mezzi turni dopo l'ingresso %.1f%% del totale; giri con errori decisivi dopo l'ingresso %.1f%%\n",
      lapsCount, adjCount, (double)lapPlies / std::max(1L, lapsCount), 100.0 * lapsEnt / std::max(1L, lapsCount), 100.0 * entryFrac / std::max(1L, lapsEnt), 100.0 * plyAfter / std::max(1L, plies), 100.0 * lapsFlip / std::max(1L, lapsEnt));
    long te = 0; for (int b = 0; b < 5; b++) te += bErr[b];
    for (int b = 0; b < 5; b++) printf("    %-9s mezzi turni %5.1f%%  rotazioni di 1 scatto %5.1f%%  errori decisivi %5.1f%% del totale (%.2f per 100 mosse)\n", nm[b], 100.0 * bPly[b] / std::max(1L, plies), 100.0 * bOne[b] / std::max(1L, bRot[b]), 100.0 * bErr[b] / std::max(1L, te), 100.0 * bErr[b] / std::max(1L, bPly[b]));
  }
  if (oracle) for (int w = 0; w < 2; w++) printf("  oracolo %s: posizioni vinte %ld, errori (vinta->persa) %.1f%%, frazione media di mosse vincenti %.3f, posizioni con una sola mossa vincente %.1f%%, posizioni perse %ld\n", (w ? B : A)->name.c_str(), oWin[w], 100.0 * oErr[w] / std::max(1L, oWin[w]), oFrac[w] / std::max(1L, oWin[w]), 100.0 * oOnly[w] / std::max(1L, oWin[w]), oLose[w]);
}
