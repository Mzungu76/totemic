#pragma once
#include "engine.hpp"
#include "table.hpp"
namespace mk {
// valore: bit 0 = chi muove vince; bit 1..15 = mezzi turni con gioco perfetto (chi vince accorcia, chi perde allunga)
struct Solver {
  Table T{22};
  bool full = false; // full = nessun taglio (serve per i mezzi turni esatti e le statistiche)
  // statistiche sugli stati raggiungibili (solo full)
  struct St { double states = 0, win = 0, moves = 0, winMoves = 0, winStates = 0, open = 0, rotMoves = 0, fxMoves = 0; long hist[512] = {0}; int minB = 999, maxB = 0; } st[2]; // [0]=apertura [1]=classico
  static uint32_t child(const Out& r, uint32_t (Solver::*f)(const S&), Solver* self) {
    if (r.over) return r.prevWins ? (1u << 1) | 1u : (1u << 1);
    uint32_t v = (self->*f)(r.s);
    bool w = v & 1; uint32_t p = (v >> 1) + 1;
    bool win = r.same ? w : !w;
    return (p << 1) | (win ? 1u : 0u);
  }
  uint32_t solve(const S& s) {
    uint64_t k = key(s);
    uint32_t v;
    if (T.get(k, v)) return v;
    std::vector<Move> mv; genMoves(s, mv);
    uint32_t bestWin = 1u << 30, worstLoss = 0; int nWin = 0;
    // ordinamento: prima le rotazioni che chiudono il giro
    for (auto& m : mv) {
      Out r = apply(s, m);
      uint32_t c = child(r, &Solver::solve, this);
      uint32_t p = c >> 1;
      if (c & 1) { nWin++; if (p < bestWin) bestWin = p; if (!full) break; }
      else if (p > worstLoss) worstLoss = p;
    }
    uint32_t res = bestWin < (1u << 30) ? ((bestWin << 1) | 1u) : (worstLoss << 1);
    if (full) {
      auto& a = st[s.op ? 0 : 1];
      a.states++; a.moves += mv.size(); if (res & 1) { a.winStates++; a.winMoves += nWin; }
      for (auto& m : mv) (m.type == 0 ? a.rotMoves : a.fxMoves)++;
      a.hist[std::min<size_t>(mv.size(), 511)]++;
      a.minB = std::min<int>(a.minB, mv.size()); a.maxB = std::max<int>(a.maxB, mv.size());
    }
    T.put(k, res);
    return res;
  }
};
// numero esatto di partite distinte (sequenze di mosse) dal nodo: DAG con memoria
struct PathCounter {
  Table T{22}; std::vector<long double> vals;
  long double count(const S& s) {
    uint64_t k = key(s); uint32_t idx;
    if (T.get(k, idx)) return vals[idx];
    std::vector<Move> mv; genMoves(s, mv);
    long double c = 0;
    for (auto& m : mv) { Out r = apply(s, m); c += r.over ? 1.0L : count(r.s); }
    T.put(k, (uint32_t)vals.size()); vals.push_back(c);
    return c;
  }
};
}
