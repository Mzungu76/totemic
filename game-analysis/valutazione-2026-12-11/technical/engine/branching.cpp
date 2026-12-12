// Distribuzione delle mosse legali per fase (apertura / dopo) e per tipo, lungo partite tra agenti tattici e ab4 (Tre Lune).
// Uso: branching <n> <partite> <seme> <agente>  -> CSV su stdout
#include "agents.hpp"
#include <map>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]), G = atoi(argv[2]); uint64_t seed = strtoull(argv[3], 0, 10); std::string ag = argv[4];
  Rules R; Rng r(seed);
  TacticalAgent t; ABAgent a4(4); Agent* A = ag == "tact" ? (Agent*)&t : (Agent*)&a4;
  std::map<std::string, std::map<int, long>> hist; // fase -> numero mosse -> conteggio
  std::map<std::string, double> kindSum; long dec = 0, decOpen = 0;
  std::map<int,long> lunaLen; long rotOnlyMax = 0, postDec = 0;
  for (int g = 0; g < G; g++) {
    St s = start(n, g & 1, R); int lapPly = 0;
    while (!s.over) {
      Mv b[160]; int m = moves(s, R, b);
      std::string ph = s.opening ? "apertura" : "dopo";
      hist[ph][m]++; hist["tutte"][m]++; dec++;
      if (s.opening) decOpen++; else {
        postDec++;
        int k[5] = {0,0,0,0,0}; for (int i = 0; i < m; i++) k[b[i].k]++;
        kindSum["rotazione"] += k[0]; kindSum["sonno"] += k[1]; kindSum["rabbia"] += k[2]; kindSum["volo"] += k[3]; kindSum["balzo"] += k[4];
        if (k[1] + k[2] + k[3] + k[4] == 0) rotOnlyMax++;
      }
      s = apply(s, A->choose(s, R, r), R); lapPly++;
      if (s.lapEnded) { lunaLen[lapPly]++; lapPly = 0; }
    }
  }
  printf("tipo,fase,chiave,valore\n");
  for (auto& [ph, h] : hist) for (auto& [k, v] : h) printf("hist,%s,%d,%ld\n", ph.c_str(), k, v);
  for (auto& [k, v] : kindSum) printf("tipo_medio,dopo,%s,%.3f\n", k.c_str(), v / postDec);
  printf("solo_rotazioni,dopo,frazione,%.4f\n", (double)rotOnlyMax / postDec);
  for (auto& [k, v] : lunaLen) printf("lunghezza_luna,tutte,%d,%ld\n", k, v);
}
