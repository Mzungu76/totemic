// Solutore esatto (induzione all'indietro con memoria) della partita intera di MAKOKA: Tre Lune o Scintilla,
// Magie comprese. Il grafo degli stati è aciclico (dimostrazione nel rapporto, § 5): basta una visita in profondità
// con memoria. Valori binari (vince / perde chi muove): il gioco non ammette patte.
// Restricted play: restr[p] è una maschera di restrizioni per il giocatore p (vedi RESTR_*); con restrizioni asimmetriche
// la chiave contiene anche chi muove.
#pragma once
#include <memory>
#include <stdexcept>

#include "makoka.hpp"

namespace mk {

enum : uint32_t {
  RESTR_NO_SLEEP = 1,       // non può usare il Sonno
  RESTR_NO_RAGE = 2,        // non può usare la Rabbia
  RESTR_ONE_STEP = 4,       // rotazioni di un solo scatto (dopo l'apertura)
  RESTR_MAX_STEP = 8,       // ogni rotazione è quella massima del gruppo (dopo l'apertura)
  RESTR_FRESH_ONLY = 16,    // in apertura muove solo teste ancora sul Fuoco (niente «mosse d'attesa»)
  RESTR_NO_FX_LAP1 = 32,    // nessuna Magia nella prima Luna della Tre Lune
  RESTR_NO_FX_BASE = 64,    // nessuna Magia sulla base
  RESTR_NO_FX_TOP = 128,    // nessuna Magia sulla cima (aquila)
  RESTR_OPEN_ONE = 256,     // in apertura solo rotazioni di uno scatto
  RESTR_NO_SINGLE = 512,    // dopo l'apertura non può muovere gruppi di una sola testa se ne esistono di più grandi... (non usato)
};

inline int filterMoves(const State& s, uint32_t r, Move* ms, int k) {
  if (!r) return k;
  Move keep[MAXMOVES];
  int j = 0;
  Group g[6];
  int ng = (r & RESTR_MAX_STEP) && !s.opening ? groups(s, g) : 0;
  for (int i = 0; i < k; i++) {
    const Move m = ms[i];
    bool fx = m.steps <= 0;
    if ((r & RESTR_NO_SLEEP) && m.steps == 0) continue;
    if ((r & RESTR_NO_RAGE) && m.steps == -1) continue;
    if ((r & RESTR_NO_FX_LAP1) && fx && s.pts[0] == 0 && s.pts[1] == 0) continue;
    if ((r & RESTR_NO_FX_BASE) && fx && m.pos == 0) continue;
    if ((r & RESTR_NO_FX_TOP) && fx && m.pos == s.n - 1) continue;
    if (!fx && s.opening) {
      if ((r & RESTR_FRESH_ONLY) && s.open[m.pos] != 0) continue;
      if ((r & RESTR_OPEN_ONE) && m.steps != 1) continue;
    }
    if (!fx && !s.opening) {
      if ((r & RESTR_ONE_STEP) && m.steps != 1) continue;
      if (r & RESTR_MAX_STEP) {
        int mx = 0;
        for (int q = 0; q < ng; q++)
          if (g[q].lo == m.pos) mx = g[q].max;
        // con la Rabbia il massimo legale può essere più basso: si tiene la mossa più lunga legale di quel gruppo
        int best = 0;
        for (int t = 0; t < k; t++)
          if (ms[t].steps > 0 && ms[t].pos == m.pos) best = std::max<int>(best, ms[t].steps);
        if (m.steps != std::min(mx, best)) continue;
      }
    }
    keep[j++] = m;
  }
  if (j == 0) return k;  // nessuna mossa permessa dalla restrizione: si gioca liberamente (le regole non cambiano)
  memcpy(ms, keep, sizeof(Move) * j);
  return j;
}

struct Solver {
  Rules R;
  int n;
  uint32_t restr[2] = {0, 0};
  bool asym = false;
  int T1;
  uint64_t nNormal, nOpen, size;
  std::unique_ptr<uint8_t[]> tab;  // 2 bit per stato: 0 ignoto, 1 perde, 2 vince
  uint64_t solvedCount = 0;

  Solver(const Rules& r, int n_, uint32_t r0 = 0, uint32_t r1 = 0) : R(r), n(n_) {
    restr[0] = r0;
    restr[1] = r1;
    asym = r0 != r1;
    T1 = R.cap() + 1;
    uint64_t p6 = 1;
    for (int i = 0; i < n; i++) p6 *= 6;
    uint64_t perTok = (uint64_t)T1 * T1 * 4 * (asym ? 2 : 1);
    nNormal = p6 * (2 * n + 1) * (1ULL << n) * perTok;
    nOpen = p6 * perTok;
    size = nNormal + nOpen;
    tab.reset(new uint8_t[(size + 3) / 4]());
  }
  uint64_t key(const State& s) const {
    int me = s.cur, ot = 1 - me;
    uint64_t c = 0;
    for (int i = n - 1; i >= 0; i--) c = c * 6 + (s.opening ? s.open[i] : s.o[i]);
    uint64_t tail = ((uint64_t)s.tok[me] * T1 + s.tok[ot]) * 4 + (R.target == 2 ? s.pts[me] * 2 + s.pts[ot] : 0);
    if (asym) tail = tail * 2 + me;
    uint64_t perTok = (uint64_t)T1 * T1 * 4 * (asym ? 2 : 1);
    if (s.opening) return nNormal + c * perTok + tail;
    int eff = s.sleeper >= 0 ? 1 + s.sleeper : s.angry >= 0 ? 1 + n + s.angry : 0;
    uint64_t mask = (s.tok[0] == 0 && s.tok[1] == 0) ? 0 : s.slept;
    return ((c * (2 * n + 1) + eff) * (1ULL << n) + mask) * perTok + tail;
  }
  int get(uint64_t k) const { return (tab[k >> 2] >> ((k & 3) * 2)) & 3; }
  void put(uint64_t k, int v) { tab[k >> 2] = (uint8_t)((tab[k >> 2] & ~(3 << ((k & 3) * 2))) | (v << ((k & 3) * 2))); }

  int moves(const State& s, Move* ms) const {
    int k = legal(R, s, ms);
    return filterMoves(s, restr[s.cur], ms, k);
  }
  // esito, per chi ha mosso in `s`, della mossa che porta a `t`
  bool moverWins(const State& s, const State& t) {
    if (t.over) return t.winner == s.cur;
    bool v = win(t);
    return t.cur == s.cur ? v : !v;
  }
  bool win(const State& s) {
    if (s.over) throw std::logic_error("win() su partita finita");
    uint64_t k = key(s);
    int h = get(k);
    if (h) return h == 2;
    Move ms[MAXMOVES];
    int c = moves(s, ms);
    bool w = false;
    for (int i = 0; i < c && !w; i++) w = moverWins(s, apply(R, s, ms[i]));
    put(k, w ? 2 : 1);
    solvedCount++;
    return w;
  }
  // per ogni mossa: vince chi la gioca?
  int moveValues(const State& s, Move* ms, bool* val) {
    int c = moves(s, ms);
    for (int i = 0; i < c; i++) val[i] = moverWins(s, apply(R, s, ms[i]));
    return c;
  }
};

}  // namespace mk
