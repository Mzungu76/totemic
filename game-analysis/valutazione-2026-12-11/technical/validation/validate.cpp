// Rigioca le partite scritte da dumpGames.ts con il motore indipendente e confronta, stato per stato, lo stato completo e
// l'insieme delle mosse legali. Uscita: numero di stati controllati e differenze (le prime 10 in dettaglio).
#include "../engine/engine.hpp"
#include <cstdio>
#include <iostream>
#include <map>
#include <set>
#include <sstream>
using namespace mk;

static std::string stStr(const St& s) {
  std::ostringstream os;
  os << "o=";
  for (int i = 0; i < s.n; i++) os << (int)s.o[i];
  os << " perm=";
  for (int i = 0; i < s.n; i++) os << (int)s.perm[i];
  os << " cur=" << (int)s.cur << " tok=" << (int)s.tok[0] << "," << (int)s.tok[1] << " pts=" << (int)s.pts[0] << "," << (int)s.pts[1]
     << " lap=" << s.lap << " open=" << (s.opening ? 1 : 0) << " sl=" << (int)s.sleeper << " an=" << (int)s.angry << " fx=";
  bool f = true;
  for (int a = 0; a < s.n; a++) if (s.fx >> a & 1) { os << (f ? "" : ",") << a; f = false; }
  os << " jp=";
  f = true;
  for (int a = 0; a < s.n; a++) if (s.jumped >> a & 1) { os << (f ? "" : ",") << a; f = false; }
  os << " over=" << (s.over ? 1 : 0) << " win=" << (int)(s.over ? s.winner : -1);
  return os.str();
}

int main() {
  std::string line;
  St s;
  Rules R;
  long states = 0, diffs = 0, games = 0, moveTotal = 0;
  std::map<std::string, long> kinds;
  while (std::getline(std::cin, line)) {
    if (line.rfind("GAME", 0) == 0) {
      int gi, n, target, starter;
      sscanf(line.c_str(), "GAME %d n=%d target=%d starter=%d", &gi, &n, &target, &starter);
      R = Rules();
      R.target = target;
      s = start(n, starter, R);
      games++;
      continue;
    }
    if (line.rfind("S ", 0) == 0 || line.rfind("END ", 0) == 0) {
      bool end = line[0] == 'E';
      std::string body = line.substr(end ? 4 : 2);
      std::string stPart = body, movesPart, chosen;
      if (!end) {
        size_t a = body.find(" | ");
        size_t b = body.rfind(" | ");
        stPart = body.substr(0, a);
        movesPart = body.substr(a + 3, b - a - 3);
        chosen = body.substr(b + 3);
      }
      states++;
      std::string mine = stStr(s);
      bool bad = mine != stPart;
      Mv buf[200];
      int c = moves(s, R, buf);
      std::set<std::string> ms, ts;
      for (int i = 0; i < c; i++) ms.insert(mvStr(buf[i]));
      std::istringstream is(movesPart);
      std::string w;
      while (is >> w) ts.insert(w);
      if (!end && ms != ts) bad = true;
      if (bad) {
        diffs++;
        if (diffs <= 10) {
          std::cerr << "DIFF\n app : " << stPart << "\n mio : " << mine << "\n mosse app:";
          for (auto& x : ts) std::cerr << " " << x;
          std::cerr << "\n mosse mie:";
          for (auto& x : ms) std::cerr << " " << x;
          std::cerr << "\n";
        }
      }
      if (end) continue;
      moveTotal += c;
      Mv pick{};
      bool found = false;
      for (int i = 0; i < c; i++) if (mvStr(buf[i]) == chosen) { pick = buf[i]; found = true; }
      if (!found) { std::cerr << "mossa non trovata " << chosen << "\n"; return 2; }
      kinds[chosen.substr(0, 1)]++;
      { int before = s.cur; St t = apply(s, pick, R); if (t.lapEnded) kinds[t.lapEndKind==1?"~fine Luna per risveglio":t.lapEndKind==2?"~fine Luna per blocco da Rabbia":"~fine Luna normale"]++; else if (t.cur == before) kinds["~turno saltato"]++; s = t; }
    }
  }
  printf("partite %ld, stati confrontati %ld, differenze %ld, mosse legali confrontate %ld\n", games, states, diffs, moveTotal);
  for (auto& [k, v] : kinds) printf("  mosse giocate di tipo %s: %ld\n", k.c_str(), v);
  return diffs ? 1 : 0;
}
