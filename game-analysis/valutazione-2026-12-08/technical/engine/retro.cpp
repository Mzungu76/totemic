// Analisi retrograda con le patte (cicli): per varianti in cui una Luna può non finire (MAKOKA_VAR=balzolibero).
// Enumera tutte le posizioni raggiungibili della Scintilla (una Luna, M Magie a testa) a n teste, poi calcola per ognuna VINTA / PERSA
// per chi muove o PATTA (nessuno dei due può forzare la vittoria: con gioco perfetto la Luna non finisce). È il metodo classico dei
// finali di scacchi: si parte dalle posizioni finali e si risale. Sulle regole senza cicli deve dare gli stessi risultati di solve.
// Uso: retro <teste> [Magie a testa = 3]
#include "makoka.hpp"
#include <cstdio>
#include <chrono>
#include <unordered_map>
using namespace mk;
int main(int argc, char** argv) {
  const int n = argc > 1 ? atoi(argv[1]) : 4, M = argc > 2 ? atoi(argv[2]) : 3;
  auto t0 = std::chrono::steady_clock::now();
  auto secs = [&] { return std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(); };
  std::unordered_map<uint64_t, int> idx; std::vector<St> S;
  std::vector<uint32_t> succ; std::vector<uint64_t> off{0};  // archi: indice del successore, bit 31 = stesso giocatore (turno saltato)
  std::vector<uint8_t> winNow; std::vector<uint32_t> cnt;     // vince subito; mosse non ancora confutate
  auto id = [&](const St& s) { auto [it, ins] = idx.emplace(key(s), (int)S.size()); if (ins) S.push_back(s); return it->second; };
  id(lunaStart(n, M, M));
  std::vector<Mv> mv;
  long moves = 0, gameStates = 0, gameMoves = 0;
  for (size_t i = 0; i < S.size(); i++) {
    St s = S[i]; gen(s, mv);
    uint8_t w = 0; uint32_t c = 0;
    for (auto& m : mv) {
      Next nx = apply(s, m); moves++;
      if (nx.res > 0) { w = 1; continue; }
      if (nx.res < 0) continue;                       // questa mossa perde subito: non conta tra quelle da confutare
      int j = id(nx.s); succ.push_back((uint32_t)j | (nx.again ? 0x80000000u : 0) | (m.k == BLZ ? 0x40000000u : 0)); c++;
    }
    if (!s.open) { gameStates++; gameMoves += mv.size(); }
    off.push_back(succ.size()); winNow.push_back(w); cnt.push_back(c);
  }
  const size_t N = S.size();
  fprintf(stderr, "posizioni %zu, archi %zu (%.0f s)\n", N, succ.size(), secs());
  // predecessori
  std::vector<uint64_t> poff(N + 1, 0); for (auto e : succ) poff[(e & 0x3fffffff) + 1]++;
  for (size_t i = 0; i < N; i++) poff[i + 1] += poff[i];
  std::vector<uint32_t> pred(succ.size()); std::vector<uint64_t> fill(poff.begin(), poff.end() - 1);
  for (size_t i = 0; i < N; i++) for (uint64_t k = off[i]; k < off[i + 1]; k++) { uint32_t e = succ[k]; pred[fill[e & 0x3fffffff]++] = (uint32_t)i | (e & 0x80000000u); }
  // retrograda: val 0 = ignoto (alla fine: patta), 1 = vinta per chi muove, 2 = persa
  std::vector<uint8_t> val(N, 0); std::vector<uint32_t> q; q.reserve(N);
  for (size_t i = 0; i < N; i++) { if (winNow[i]) { val[i] = 1; q.push_back((uint32_t)i); } else if (cnt[i] == 0) { val[i] = 2; q.push_back((uint32_t)i); } }
  for (size_t h = 0; h < q.size(); h++) {
    uint32_t s = q[h];
    for (uint64_t k = poff[s]; k < poff[s + 1]; k++) {
      uint32_t p = pred[k] & 0x3fffffff; bool same = pred[k] >> 31;
      if (val[p]) continue;
      bool good = same ? val[s] == 1 : val[s] == 2;   // da p, andare in s è una vittoria per chi muove in p
      if (good) { val[p] = 1; q.push_back(p); }
      else if (--cnt[p] == 0) { val[p] = 2; q.push_back(p); }
    }
  }
  long g[3] = {0, 0, 0}, all[3] = {0, 0, 0};
  for (size_t i = 0; i < N; i++) { int v = val[i] == 1 ? 0 : val[i] == 2 ? 1 : 2; all[v]++; if (!S[i].open) g[v]++; }
  const char* nm[3] = {"VINTA per chi muove", "PERSA per chi muove", "PATTA (la Luna non finisce)"};
  printf("== retro: %d teste, Scintilla, %d Magie a testa, MAKOKA_VAR=%s ==\n", n, M, getenv("MAKOKA_VAR") ? getenv("MAKOKA_VAR") : "(regole attuali)");
  printf("posizioni raggiungibili: %zu (apertura %zu, gioco %ld); mosse medie per posizione di gioco %.2f\n", N, N - gameStates, gameStates, (double)gameMoves / std::max(1L, gameStates));
  printf("partenza: %s\n", nm[val[0] == 1 ? 0 : val[0] == 2 ? 1 : 2]);
  for (int v = 0; v < 3; v++) printf("posizioni di gioco %s: %ld (%.2f%%)\n", nm[v], g[v], 100.0 * g[v] / std::max(1L, gameStates));
  // nelle posizioni patte: la patta si tiene solo con un Balzo? (tutte le mosse che non perdono sono Balzi)
  if (g[2]) {
    long onlyB = 0, drawMovesB = 0, drawMoves = 0;
    for (size_t i = 0; i < N; i++) {
      if (val[i] || S[i].open) continue;
      bool other = false;
      for (uint64_t k = off[i]; k < off[i + 1]; k++) {
        uint32_t e = succ[k]; if (val[e & 0x3fffffff]) continue;   // va in una posizione decisa: non tiene la patta
        drawMoves++; if (e & 0x40000000u) drawMovesB++; else other = true;
      }
      if (!other) onlyB++;
    }
    printf("posizioni patte in cui la patta si tiene SOLO con un Balzo: %ld (%.1f%%); mosse che tengono la patta: %.2f per posizione, di cui Balzi %.1f%%\n",
           onlyB, 100.0 * onlyB / g[2], (double)drawMoves / g[2], 100.0 * drawMovesB / std::max(1L, drawMoves));
  }
  // prime mosse di chi inizia
  St s0 = S[0]; gen(s0, mv); int fw = 0, fd = 0, fl = 0;
  for (auto& m : mv) { Next nx = apply(s0, m); int j = idx.at(key(nx.s)); int v = val[j]; bool same = nx.again; if (v == 0) fd++; else if ((v == 1) == same) fw++; else fl++; }
  printf("prime mosse: %zu; per chi inizia vincono %d, pareggiano %d, perdono %d\n", mv.size(), fw, fd, fl);
  printf("%.1f s\n", secs());
  return 0;
}
