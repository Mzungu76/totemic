// Quale animale è in posizione strategicamente favorevole? Su tutte le posizioni raggiungibili di una Luna (3 Magie a testa, regole del
// 07/12/2026) il solutore esatto dice quali mosse vincono; qui si conta quale animale ciascuna mossa coinvolge:
//   rotazione: tutte le teste del gruppo che ruota; apertura: la testa ruotata; Volo: l'uccello; Sonno e Rabbia: la testa colpita.
// Gli uccelli (Gufo e Aquila) hanno regole identiche e lo stato non li distingue: sono contati insieme e divisi per 2 («per testa»).
// Uso: animali <teste>
#include "solver.hpp"
#include <cstdio>
#include <unordered_set>
using namespace mk;
static const char* NOMI[5] = {"Orso", "Bisonte", "Lupo", "Puma", "uccello (Gufo o Aquila)"};
static int classe(const St& s, int i) {
  if ((s.birds >> i) & 1) return 4;
  return 6 - s.n + __builtin_popcount((unsigned)(~s.birds) & ((1u << i) - 1));
}
static int coinvolti(const St& s, const Mv& m, int* out) {  // posizioni delle teste coinvolte
  int c = 0;
  if (m.k == ROT) {
    int lo = m.a, hi = lo, v = s.o[lo], b = (s.sl >= 0 && lo < s.sl) ? s.sl : s.n;
    while (hi + 1 < b && s.o[hi + 1] == v) hi++;
    for (int j = lo; j <= hi; j++) out[c++] = j;
  } else out[c++] = m.a;
  return c;
}
int main(int argc, char** argv) {
  int n = argc > 1 ? atoi(argv[1]) : 4;
  St s0 = lunaStart(n, 3, 3);
  std::vector<St> pos; std::unordered_set<uint64_t> seen; pos.push_back(s0); seen.insert(key(s0));
  std::vector<Mv> mv;
  for (size_t i = 0; i < pos.size(); i++) {
    St s = pos[i]; gen(s, mv);
    for (auto& m : mv) { Next nx = apply(s, m); if (nx.res) continue; if (seen.insert(key(nx.s)).second) pos.push_back(nx.s); }
  }
  Solver S; S.collect = false;
  double legal[5] = {}, win[5] = {}, wpos[5] = {}, uniq[5] = {}, chiude[5] = {}, magL[5] = {}, magW[5] = {}, opL[5] = {}, opW[5] = {};
  double rotL[5] = {}, rotW[5] = {}, livL[6] = {}, livW[6] = {}, base[5] = {};
  long nWin = 0, nUniq = 0, nGame = 0, nClose = 0;
  for (auto& s : pos) {
    gen(s, mv);
    std::vector<char> w(mv.size());
    int nw = 0;
    for (size_t j = 0; j < mv.size(); j++) { w[j] = S.evalMove(s, mv[j], true).win; nw += w[j]; }
    if (!s.open) { nGame++; base[classe(s, 0)]++; }
    bool any[5] = {}; bool clo = false;
    for (size_t j = 0; j < mv.size(); j++) {
      const Mv& m = mv[j]; int h[6]; int c = coinvolti(s, m, h);
      bool seenC[5] = {};
      for (int t = 0; t < c; t++) {
        int k = classe(s, h[t]);
        if (s.open) { opL[k]++; opW[k] += w[j]; continue; }
        if (m.k == ROT) { livL[h[t]]++; livW[h[t]] += w[j]; }
        if (seenC[k]) continue; seenC[k] = true;  // due uccelli nello stesso gruppo contano una volta per la mossa
        legal[k]++; win[k] += w[j]; if (w[j]) any[k] = true;
        if (isMagic(m)) { magL[k]++; magW[k] += w[j]; }
        if (m.k == ROT) { rotL[k]++; rotW[k] += w[j]; }
        if (w[j] && nw == 1) uniq[k]++;
        if (w[j] && m.k == ROT) { Next nx = apply(s, m); if (nx.res > 0) { chiude[k]++; clo = true; } }
      }
    }
    if (s.open || nw == 0) continue;
    nWin++; if (nw == 1) nUniq++; if (clo) nClose++;
    for (int k = 0; k < 5; k++) wpos[k] += any[k];
  }
  printf("== Animali: %d teste, Luna con 3 Magie a testa, %zu posizioni (%ld di gioco, %ld vinte da chi muove, %ld con una sola mossa vincente, %ld in cui si può chiudere subito) ==\n",
         n, pos.size(), nGame, nWin, nUniq, nClose);
  printf("(uccello: valori per testa, cioè divisi per 2)\n");
  printf("%-24s | %8s | %8s | %8s | %8s | %8s | %8s | %8s | %8s\n", "animale", "alla base", "mosse%", "vincenti%", "resa", "pos.vinte", "unica", "chiude", "Magia ok");
  double L = 0, W = 0, U = 0, C = 0; for (int k = 0; k < 5; k++) { L += legal[k]; W += win[k]; U += uniq[k]; C += chiude[k]; }
  for (int k = 6 - n; k < 5; k++) {
    double d = k == 4 ? 2 : 1;
    printf("%-24s | %7.1f%% | %7.1f%% | %7.1f%% | %8.2f | %7.1f%% | %7.1f%% | %7.1f%% | %7.1f%%\n", NOMI[k], 100 * base[k] / nGame / d,
           100 * legal[k] / L / d, 100 * win[k] / W / d, (win[k] / W) / (legal[k] / L), 100 * wpos[k] / nWin / d, 100 * uniq[k] / U / d,
           100 * chiude[k] / C / d, magL[k] ? 100 * magW[k] / magL[k] : 0.0);
  }
  printf("\nresa = quota delle mosse vincenti / quota delle mosse possibili (1 = nella media). pos.vinte = posizioni vinte in cui almeno una\n");
  printf("mossa vincente coinvolge l'animale. unica = quando c'è una sola mossa vincente, quanto spesso coinvolge l'animale. chiude = quota delle\n");
  printf("mosse che completano il totem in cui ruota l'animale. Magia ok = Sonno o Rabbia sull'animale che vincono, sul totale di quelli possibili.\n");
  printf("\nApertura: mosse vincenti per animale ruotato\n");
  for (int k = 6 - n; k < 5; k++) printf("  %-24s %6.0f su %6.0f (%.1f%%)\n", NOMI[k], opW[k], opL[k], opL[k] ? 100 * opW[k] / opL[k] : 0.0);
  printf("\nRotazioni vincenti per livello (0 = base), sul totale delle rotazioni che muovono quel livello\n");
  for (int l = 0; l < n; l++) printf("  livello %d: %.1f%%\n", l, livL[l] ? 100 * livW[l] / livL[l] : 0.0);
  printf("\nRotazioni vincenti per animale\n");
  for (int k = 6 - n; k < 5; k++) printf("  %-24s %.1f%%\n", NOMI[k], rotL[k] ? 100 * rotW[k] / rotL[k] : 0.0);
  return 0;
}
