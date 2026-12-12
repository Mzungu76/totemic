// Solutore esatto (ricerca in profondità con memoria, valore vinto/perso per chi muove) per la partita intera: Scintilla o Tre Lune,
// con il passaggio da una Luna all'altra (punti, gettoni rimasti, ricarica allo spareggio, chi inizia). Il gioco è finito (vedi rapporto,
// § formalizzazione) e senza patte, quindi ogni stato ha valore vinto o perso.
#pragma once
#include "engine.hpp"
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <unordered_set>

namespace mk {

struct Table {
  std::vector<uint64_t> t;
  uint64_t mask;
  size_t used = 0;
  explicit Table(int bits) : t((size_t)1 << bits, 0), mask(((uint64_t)1 << bits) - 1) {}
  static uint64_t h(uint64_t k) {
    k ^= k >> 33; k *= 0xff51afd7ed558ccdULL; k ^= k >> 33; k *= 0xc4ceb9fe1a85ec53ULL; k ^= k >> 33;
    return k;
  }
  // valore: -1 sconosciuto, 0 perso, 1 vinto
  int get(uint64_t k) const {
    uint64_t i = h(k) & mask;
    for (;;) {
      uint64_t e = t[i];
      if (!e) return -1;
      if ((e & ((1ULL << 60) - 1)) == k) return (int)((e >> 61) & 1);
      i = (i + 1) & mask;
    }
  }
  void put(uint64_t k, int v) {
    uint64_t i = h(k) & mask;
    for (;;) {
      uint64_t e = t[i];
      if (!e || (e & ((1ULL << 60) - 1)) == k) {
        if (!e) used++;
        t[i] = k | (1ULL << 63) | ((uint64_t)v << 61);
        if (used * 10 > t.size() * 8) { fprintf(stderr, "tabella piena\n"); exit(3); }
        return;
      }
      i = (i + 1) & mask;
    }
  }
};

struct Solver {
  Rules R;
  Table T;
  long nodes = 0;
  std::unordered_set<uint64_t> stack;  // posizioni sul cammino: un ritorno vorrebbe dire un ciclo (non deve succedere)
  Solver(const Rules& r, int bits) : R(r), T(bits) {}

  // true se chi muove in `s` vince la partita con gioco perfetto
  bool win(const St& s) {
    uint64_t k = key(s);
    int c = T.get(k);
    if (c >= 0) return c;
    nodes++;
    if (!stack.insert(k).second) { fprintf(stderr, "CICLO: posizione ripetuta sul cammino\n"); exit(4); }
    struct Pop { std::unordered_set<uint64_t>& s; uint64_t k; ~Pop() { s.erase(k); } } pop{stack, k};
    Mv buf[160];
    int nm = moves(s, R, buf);
    St nx[160];
    for (int i = 0; i < nm; i++) {
      nx[i] = apply(s, buf[i], R);
      if (nx[i].over && nx[i].winner == s.cur) { T.put(k, 1); return true; }
    }
    bool res = false;
    for (int i = 0; i < nm && !res; i++) {
      if (nx[i].over) continue;  // sconfitta
      bool v = win(nx[i]);
      if ((nx[i].cur == s.cur) == v) res = true;
    }
    T.put(k, res);
    return res;
  }
  // valore della mossa per chi la gioca
  bool moveWins(const St& s, const Mv& m) {
    St t = apply(s, m, R);
    if (t.over) return t.winner == s.cur;
    bool v = win(t);
    return (t.cur == s.cur) == v;
  }
};

}  // namespace mk
