// Frequenza dell'incongruenza C1 (uccello «allineato» solo con una testa addormentata): Lune casuali e Lune di AB4.
// Uso: c1freq <teste> <lune> <seme> <agente: rand|ab4>
#include "makoka.hpp"
#include "agents.hpp"
#include <cstdio>
#include <random>
#include <memory>
using namespace mk;
static bool c1(const St& s) {
  if (s.sl < 0 || s.open) return false;
  for (int b = 0; b < s.n; b++) {
    if (!(s.birds >> b & 1) || b == s.sl || b == 0) continue;
    bool withSl = alignedAt(s.o, s.n, b);
    uint8_t o2[6]; memcpy(o2, s.o, 6);
    // senza la testa che dorme: l'allineamento con lei non conta
    bool below = b > 0 && b - 1 != s.sl && s.o[b - 1] == s.o[b];
    bool above = b < s.n - 1 && b + 1 != s.sl && s.o[b + 1] == s.o[b];
    if (withSl && !below && !above) return true;
  }
  return false;
}
int main(int argc, char** argv) {
  int n = atoi(argv[1]), L = atoi(argv[2]); uint64_t seed = atoll(argv[3]); std::string ag = argv[4];
  std::mt19937_64 rng(seed);
  std::unique_ptr<Agent> A; if (ag == "rand") A.reset(new RandomAgent()); else A.reset(new ABAgent(4));
  long pos = 0, sleepPos = 0, hit = 0, lunaHit = 0;
  for (int l = 0; l < L; l++) {
    St s = lunaStart(n, tokFull(n), tokFull(n)); bool any = false;
    for (int ply = 0; ply < 2000; ply++) {
      if (!s.open) { pos++; if (s.sl >= 0) sleepPos++; if (c1(s)) { hit++; any = true; } }
      MatchInfo mi{1, 0, 0, 1};
      Mv m = A->choose(s, mi, rng); Next nx = apply(s, m);
      if (nx.res) break; s = nx.s;
    }
    lunaHit += any;
  }
  printf("%d teste, %d Lune (%s): posizioni di gioco %ld, con una testa addormentata %ld, caso C1 %ld (%.3f%% delle posizioni, %.2f%% di quelle con Sonno); Lune con almeno un caso %ld (%.1f%%)\n",
         n, L, ag.c_str(), pos, sleepPos, hit, 100.0 * hit / pos, 100.0 * hit / std::max(1L, sleepPos), lunaHit, 100.0 * lunaHit / L);
}
