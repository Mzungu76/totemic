// Giudica con il solutore esatto le partite giocate dai bot del gioco (validation/repoBots.ts).
// Per ogni mossa: era una posizione vinta? la mossa la conserva? (errore = da vinta a persa). Errori per livello e per fase.
// Uso: ./judge file.txt > out.csv
#include <cstdio>
#include <fstream>
#include <iostream>
#include <map>
#include <memory>
#include <sstream>

#include "solver.hpp"
using namespace mk;

static Move parseMove(const std::string& t) {
  if (t[0] == 'S') return {(int8_t)std::stoi(t.substr(1)), 0};
  if (t[0] == 'R') return {(int8_t)std::stoi(t.substr(1)), -1};
  auto p = t.find('+');
  return {(int8_t)std::stoi(t.substr(0, p)), (int8_t)std::stoi(t.substr(p + 1))};
}

int main(int argc, char** argv) {
  std::ifstream in(argv[1]);
  std::string line;
  std::map<std::pair<int, int>, std::unique_ptr<Solver>> solvers;
  printf("game,n,levelA,levelB,starterA,winnerA,plies,secs,movesA,movesB,winPosA,winPosB,errA,errB,errA_open,errB_open,fxA,fxB,valueStartA\n");
  int g = 0;
  while (std::getline(in, line)) {
    if (line.empty() || line[0] != 'G') continue;
    int n, t, la, lb;
    char st, wn;
    double secs;
    sscanf(line.c_str(), "G %d %d A=%d B=%d starter=%c winner=%c secs=%lf", &n, &t, &la, &lb, &st, &wn, &secs);
    auto key = std::make_pair(n, t);
    if (!solvers.count(key)) {
      Rules R;
      R.target = t;
      solvers[key].reset(new Solver(R, n));
    }
    Solver& S = *solvers[key];
    Rules R = S.R;
    std::istringstream ss(line.substr(line.find(" : ") + 3));
    std::string tok;
    State s = initial(R, n, 0);
    bool aIs0 = st == 'A';
    int mv[2] = {0, 0}, winPos[2] = {0, 0}, err[2] = {0, 0}, errOpen[2] = {0, 0}, fx[2] = {0, 0}, plies = 0;
    int v0 = S.win(s) ? 0 : 1;
    while (ss >> tok && !s.over) {
      Move m = parseMove(tok);
      int me = s.cur;
      bool w = S.win(s);
      State nx = apply(R, s, m);
      bool keeps = S.moverWins(s, nx);
      mv[me]++;
      if (m.steps <= 0) fx[me]++;
      if (w) {
        winPos[me]++;
        if (!keeps) err[me]++, errOpen[me] += s.opening;
      }
      s = nx;
      plies++;
    }
    int pA = aIs0 ? 0 : 1, pB = 1 - pA;
    printf("%d,%d,%d,%d,%d,%d,%d,%.1f,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d\n", g++, n, la, lb, aIs0 ? 1 : 0, wn == 'A', plies, secs, mv[pA], mv[pB], winPos[pA],
           winPos[pB], err[pA], err[pB], errOpen[pA], errOpen[pB], fx[pA], fx[pB], (v0 == pA) ? 1 : 0);
  }
}
