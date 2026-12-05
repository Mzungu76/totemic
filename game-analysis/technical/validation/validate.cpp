// Confronta il motore indipendente (makoka.hpp) con il dump del motore TypeScript: stato, mosse legali e transizioni.
// Uso: ./validate dump.txt
#include <algorithm>
#include <fstream>
#include <iostream>
#include <sstream>

#include "../engine/makoka.hpp"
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
  Rules R;
  State s;
  long steps = 0, games = 0, bad = 0, lapsWake = 0, lapsStuck = 0, skips = 0;
  while (std::getline(in, line)) {
    if (line[0] == 'G') {
      int n, t, st;
      sscanf(line.c_str(), "G %d %d %d", &n, &t, &st);
      R = Rules();
      R.target = t;
      s = initial(R, n, st);
      games++;
      continue;
    }
    if (line[0] == 'E') {
      std::string ts = line.substr(2);
      if (stateStr(s) != ts) {
        if (bad++ < 20) std::cout << "FINE diversa: TS[" << ts << "] C++[" << stateStr(s) << "]\n";
      }
      continue;
    }
    auto a = line.find(" | "), b = line.rfind(" | ");
    std::string ts = line.substr(2, a - 2), mvs = line.substr(a + 3, b - a - 3), chosen = line.substr(b + 3);
    steps++;
    if (stateStr(s) != ts) {
      if (bad++ < 20) std::cout << "STATO diverso al passo " << steps << ": TS[" << ts << "] C++[" << stateStr(s) << "]\n";
    }
    Move ms[MAXMOVES];
    int k = legal(R, s, ms);
    std::vector<std::string> mine;
    for (int i = 0; i < k; i++) mine.push_back(moveStr(ms[i]));
    std::sort(mine.begin(), mine.end());
    std::string joined;
    for (size_t i = 0; i < mine.size(); i++) joined += (i ? "," : "") + mine[i];
    if (joined != mvs) {
      if (bad++ < 20) std::cout << "MOSSE diverse in [" << ts << "]\n  TS : " << mvs << "\n  C++: " << joined << "\n";
    }
    s = apply(R, s, parseMove(chosen));
    if (s.lapHow == 2) lapsWake++;
    if (s.lapHow == 3) lapsStuck++;
    if (s.skipped) skips++;
  }
  std::cout << "partite " << games << ", passi " << steps << ", discrepanze " << bad << ", Lune vinte col Sonno " << lapsWake
            << ", Lune vinte per blocco da Rabbia " << lapsStuck << ", turni saltati " << skips << "\n";
  return bad ? 1 : 0;
}
