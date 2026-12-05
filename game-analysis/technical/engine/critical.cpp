// Struttura delle decisioni nelle partite registrate (simulations/games/*.txt), giudicata con il solutore esatto.
// Per ogni posizione: mosse legali k, mosse vincenti w (per chi muove). Posizione «critica» = 0 < w < k (si può sbagliare);
// «unica» = w == 1. Entropia delle prime mosse e delle sequenze d'apertura. Uso: ./critical n target file1.txt [file2.txt ...]
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <fstream>
#include <map>
#include <sstream>

#include "solver.hpp"
using namespace mk;

static Move parseMove(const std::string& t) {
  if (t[0] == 'S') return {(int8_t)std::stoi(t.substr(1)), 0};
  if (t[0] == 'R') return {(int8_t)std::stoi(t.substr(1)), -1};
  auto p = t.find('+');
  return {(int8_t)std::stoi(t.substr(0, p)), (int8_t)std::stoi(t.substr(p + 1))};
}
static double entropy(const std::map<std::string, int>& h) {
  double n = 0, e = 0;
  for (auto& [k, v] : h) n += v;
  for (auto& [k, v] : h) e -= v / n * std::log2(v / n);
  return e;
}

int main(int argc, char** argv) {
  int n = atoi(argv[1]);
  Rules R;
  R.target = atoi(argv[2]);
  Solver S(R, n);
  for (int f = 3; f < argc; f++) {
    std::ifstream in(argv[f]);
    std::string line;
    long pos = 0, critical = 0, unique = 0, won = 0, decided = 0, openPos = 0, openCrit = 0, fxPos = 0, fxBest = 0;
    double sumK = 0, sumWfrac = 0;
    std::map<std::string, int> first, seq3, firstLap2;
    long games = 0;
    while (std::getline(in, line)) {
      auto c = line.find(" : ");
      if (c == std::string::npos) continue;
      games++;
      std::istringstream ss(line.substr(c + 3));
      std::string tok, s3;
      State s = initial(R, n, 0);
      int ply = 0, lapPly = 0;
      while (ss >> tok && !s.over) {
        if (tok[0] == '|') continue;
        Move m = parseMove(tok);
        Move ms[MAXMOVES];
        int k = legal(R, s, ms);
        int w = 0;
        bool fxWin = false, rotWin = false;
        for (int i = 0; i < k; i++) {
          bool v = S.moverWins(s, apply(R, s, ms[i]));
          w += v;
          if (v) (ms[i].steps <= 0 ? fxWin : rotWin) = true;
        }
        pos++;
        sumK += k;
        if (w) won++, sumWfrac += (double)w / k;
        if (w > 0 && w < k) critical++, openCrit += s.opening;
        if (w == 1) unique++;
        if (w == 0 || w == k) decided++;
        if (s.opening) openPos++;
        if (effectsAllowedNow(R, s)) {
          fxPos++;
          if (fxWin && !rotWin) fxBest++;
        }
        if (ply == 0) first[tok]++;
        if (lapPly < 3) s3 += tok + " ";
        if (lapPly == 2 && s.lap == 1) seq3[s3]++;
        if (s.lap == 2 && lapPly == 0) firstLap2[tok]++;
        int lapBefore = s.lap;
        s = apply(R, s, m);
        ply++;
        lapPly = s.lap != lapBefore ? 0 : lapPly + 1;
      }
    }
    printf("FILE %s partite=%ld posizioni=%ld mosse_legali_medie=%.2f\n", argv[f], games, pos, sumK / pos);
    printf("  critiche(0<w<k)=%.4f di_cui_in_apertura=%.4f  mossa_vincente_unica=%.4f  gia_decise(w=0 o w=k)=%.4f  quota_mosse_vincenti_nelle_vinte=%.4f\n",
           (double)critical / pos, (double)openCrit / std::max(1L, critical), (double)unique / pos, (double)decided / pos, sumWfrac / std::max(1L, won));
    printf("  posizioni_con_Magie_disponibili=%ld in_cui_solo_una_Magia_vince=%.4f\n", fxPos, (double)fxBest / std::max(1L, fxPos));
    printf("  prima_mossa: distinte=%zu entropia=%.3f bit (massimo %.3f)  sequenze_3_mosse_distinte=%zu entropia=%.3f bit\n", first.size(), entropy(first),
           std::log2(5.0 * n), seq3.size(), entropy(seq3));
    std::vector<std::pair<int, std::string>> top;
    for (auto& [k, v] : first) top.push_back({v, k});
    std::sort(top.rbegin(), top.rend());
    printf("  prime_mosse_piu_frequenti:");
    for (size_t i = 0; i < top.size() && i < 6; i++) printf(" %s(%.1f%%)", top[i].second.c_str(), 100.0 * top[i].first / games);
    printf("\n");
  }
}
